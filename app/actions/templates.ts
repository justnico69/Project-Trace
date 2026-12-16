'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireActivityOwnership, requireSectionOwnership, requireTemplateOwnership } from '@/lib/auth/ownership';
import type { TokenPayload } from '@/lib/auth/jwt';

const createQuizTemplateSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  flashcard: z.string().optional(),
  week: z.number().int().optional().nullable(),
  questions: z.array(z.any()), // Array of question JSON objects
  timingMode: z.string().optional(),
  typeTimers: z.any().optional(),
  category: z.string().optional().nullable(),
  isSecure: z.boolean().optional().default(true),
  allowGroupSubmission: z.boolean().optional().default(false),
  maxGroupSize: z.number().int().min(2).max(10).optional().default(4),
});

async function createQuizTemplate(
  input: z.infer<typeof createQuizTemplateSchema>,
  user: any,
) {
  const template = await prisma.quizTemplate.create({
    data: {
      title: input.title,
      description: input.description,
      flashcard: input.flashcard,
      week: input.week,
      timingMode: input.timingMode || 'none',
      typeTimers: input.typeTimers || null,
      questions: input.questions,
      category: input.category || null,
      isSecure: input.isSecure ?? true,
      allowGroupSubmission: input.allowGroupSubmission ?? false,
      maxGroupSize: input.maxGroupSize ?? 4,
      instructorId: user.userId,
    },
  });

  return template;
}

export const createQuizTemplateAction = createSafeAction(
  createQuizTemplateSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  createQuizTemplate,
);

const getQuizTemplatesListSchema = z.object({
  page: z.number().int().min(1).optional().default(1),
  pageSize: z.number().int().min(1).max(100).optional().default(25),
});

async function getQuizTemplates(
  _input: z.infer<typeof getQuizTemplatesListSchema>,
  user: any,
) {
  const { page, pageSize } = getQuizTemplatesListSchema.parse(_input);
  const skip = (page - 1) * pageSize;
  const templates = await prisma.quizTemplate.findMany({
    where: { instructorId: user.userId },
    orderBy: { createdAt: 'desc' },
    skip,
    take: pageSize,
    select: {
      id: true,
      title: true,
      description: true,
      flashcard: true,
      week: true,
      timingMode: true,
      typeTimers: true,
      questions: true,
      isSecure: true,
      allowGroupSubmission: true,
      maxGroupSize: true,
      createdAt: true,
      updatedAt: true,
    }
  });

  const total = await prisma.quizTemplate.count({
    where: { instructorId: user.userId },
  });

  return {
    data: templates,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export const getQuizTemplatesAction = createSafeAction(
  getQuizTemplatesListSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getQuizTemplates,
);

const getQuizTemplateByIdSchema = z.object({
  templateId: z.string().uuid()
});

async function getQuizTemplateById(
  input: z.infer<typeof getQuizTemplateByIdSchema>,
  user: any,
) {
  const template = await prisma.quizTemplate.findUnique({
    where: { id: input.templateId, instructorId: user.userId },
  });

  if (!template) {
    throw new ActionError('Template not found or access denied.');
  }

  return template;
}

export const getQuizTemplateByIdAction = createSafeAction(
  getQuizTemplateByIdSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getQuizTemplateById,
);

const deleteQuizTemplateSchema = z.object({
  templateId: z.string().uuid()
});

async function deleteQuizTemplate(
  input: z.infer<typeof deleteQuizTemplateSchema>,
  user: any,
) {
  await requireTemplateOwnership(input.templateId, user);

  await prisma.quizTemplate.delete({
    where: { id: input.templateId },
  });

  return { success: true };
}

export const deleteQuizTemplateAction = createSafeAction(
  deleteQuizTemplateSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  deleteQuizTemplate,
);

const deployTemplateSchema = z.object({
  sectionId: z.string().uuid(),
  templateId: z.string().uuid(),
  gradebookColumnId: z.string().uuid().optional().nullable(),
  period: z.enum(['MIDTERM', 'FINAL']).default('MIDTERM'),
});

async function deployTemplate(
  input: z.infer<typeof deployTemplateSchema>,
  user: any,
) {
  await requireSectionOwnership(input.sectionId, user);
  await requireTemplateOwnership(input.templateId, user);

  if (input.gradebookColumnId) {
    const column = await prisma.gradebookColumn.findFirst({
      where: {
        id: input.gradebookColumnId,
        sectionId: input.sectionId,
      },
      select: { id: true, period: true },
    });

    if (!column) {
      throw new ActionError('Gradebook column not found in this section.');
    }
    if (column.period.toUpperCase() !== input.period) {
      throw new ActionError('Choose a Gradebook column from the selected period.');
    }
  }

  const existing = await prisma.sectionActivity.findFirst({
    where: {
      sectionId: input.sectionId,
      templateId: input.templateId,
    },
  });

  if (existing) {
    throw new ActionError('This Template has already been deployed!');
  }

  const activity = await prisma.sectionActivity.create({
    data: {
      sectionId: input.sectionId,
      templateId: input.templateId,
      isActive: true, // Default to active when deployed
      gradebookColumnId: input.gradebookColumnId || null,
      period: input.period,
    },
  });

  return activity;
}

export const deployTemplateAction = createSafeAction(
  deployTemplateSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  deployTemplate,
);

const updateSectionActivityPeriodSchema = z.object({
  activityId: z.string().uuid(),
  period: z.enum(['MIDTERM', 'FINAL']),
  gradebookColumnId: z.string().uuid().nullable(),
});

async function updateSectionActivityPeriod(
  input: z.infer<typeof updateSectionActivityPeriodSchema>,
  user: TokenPayload,
) {
  const activity = await requireActivityOwnership(input.activityId, user);

  if (input.gradebookColumnId) {
    const column = await prisma.gradebookColumn.findFirst({
      where: {
        id: input.gradebookColumnId,
        sectionId: activity.sectionId,
      },
      select: { id: true, period: true },
    });

    if (!column) {
      throw new ActionError('Gradebook column not found in this section.');
    }
    if (column.period.toUpperCase() !== input.period) {
      throw new ActionError('Choose a Gradebook column from the selected period.');
    }
  }

  const updatedActivity = await prisma.sectionActivity.update({
    where: { id: activity.id },
    data: {
      period: input.period,
      gradebookColumnId: input.gradebookColumnId,
    },
  });

  revalidatePath(`/instructor/sections/${activity.sectionId}`);
  revalidatePath('/student');
  return updatedActivity;
}

export const updateSectionActivityPeriodAction = createSafeAction(
  updateSectionActivityPeriodSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateSectionActivityPeriod,
);

const removeDeployedTemplateSchema = z.object({
  activityId: z.string().uuid(),
});

async function removeDeployedTemplate(
  input: z.infer<typeof removeDeployedTemplateSchema>,
  user: any,
) {
  await requireActivityOwnership(input.activityId, user);

  await prisma.sectionActivity.delete({
    where: { id: input.activityId },
  });
  return { success: true };
}

export const removeDeployedTemplateAction = createSafeAction(
  removeDeployedTemplateSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  removeDeployedTemplate,
);

const updateQuizTemplateSchema = z.object({
  templateId: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional(),
  flashcard: z.string().optional(),
  week: z.number().int().optional().nullable(),
  timingMode: z.string().optional(),
  typeTimers: z.any().optional(),
  category: z.string().optional().nullable(),
  isSecure: z.boolean().optional().default(true),
  allowGroupSubmission: z.boolean().optional().default(false),
  maxGroupSize: z.number().int().min(2).max(10).optional().default(4),
  questions: z.array(z.any()), // Array of question JSON objects
});

async function updateQuizTemplate(
  input: z.infer<typeof updateQuizTemplateSchema>,
  user: any,
) {
  await requireTemplateOwnership(input.templateId, user);

  const template = await prisma.quizTemplate.update({
    where: { id: input.templateId },
    data: {
      title: input.title,
      description: input.description,
      flashcard: input.flashcard,
      week: input.week,
      timingMode: input.timingMode || 'none',
      typeTimers: input.typeTimers || null,
      category: input.category || null,
      isSecure: input.isSecure ?? true,
      allowGroupSubmission: input.allowGroupSubmission ?? false,
      maxGroupSize: input.maxGroupSize ?? 4,
      questions: input.questions,
    },
  });

  return template;
}

export const updateQuizTemplateAction = createSafeAction(
  updateQuizTemplateSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateQuizTemplate,
);

const updateSectionActivityScheduleSchema = z.object({
  activityId: z.string().uuid(),
  isActive: z.boolean(),
  openMode: z.string(),
  scheduledOpenAt: z.string().nullable().optional(),
  scheduledCloseAt: z.string().nullable().optional(),
  latePenalty: z.number().min(0).max(100).optional(),
  isFeedbackPublished: z.boolean().optional(),
});

async function updateSectionActivitySchedule(
  input: z.infer<typeof updateSectionActivityScheduleSchema>,
  user: any,
) {
  await requireActivityOwnership(input.activityId, user);

  const activity = await prisma.sectionActivity.update({
    where: { id: input.activityId },
    data: {
      isActive: input.isActive,
      openMode: input.openMode,
      scheduledOpenAt: input.scheduledOpenAt ? new Date(input.scheduledOpenAt) : null,
      scheduledCloseAt: input.scheduledCloseAt ? new Date(input.scheduledCloseAt) : null,
      latePenalty: input.latePenalty || 0,
      ...(input.isFeedbackPublished !== undefined ? { isFeedbackPublished: input.isFeedbackPublished } : {}),
    },
  });
  return activity;
}

export const updateSectionActivityScheduleAction = createSafeAction(
  updateSectionActivityScheduleSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateSectionActivitySchedule,
);
