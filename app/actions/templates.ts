'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createQuizTemplateSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  flashcard: z.string().optional(),
  week: z.number().int().optional().nullable(),
  questions: z.array(z.any()), // Array of question JSON objects
  timingMode: z.string().optional(),
  typeTimers: z.any().optional(),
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

const getQuizTemplatesSchema = z.object({});

async function getQuizTemplates(
  _input: z.infer<typeof getQuizTemplatesSchema>,
  user: any,
) {
  const templates = await prisma.quizTemplate.findMany({
    where: { instructorId: user.userId },
    orderBy: { createdAt: 'desc' },
  });

  return templates;
}

export const getQuizTemplatesAction = createSafeAction(
  getQuizTemplatesSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getQuizTemplates,
);

const deleteQuizTemplateSchema = z.object({
  templateId: z.string().uuid()
});

async function deleteQuizTemplate(
  input: z.infer<typeof deleteQuizTemplateSchema>,
  user: any,
) {
  await prisma.quizTemplate.deleteMany({
    where: { 
      id: input.templateId,
      instructorId: user.userId 
    },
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
});

async function deployTemplate(
  input: z.infer<typeof deployTemplateSchema>,
  _user: any,
) {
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
    },
  });

  return activity;
}

export const deployTemplateAction = createSafeAction(
  deployTemplateSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  deployTemplate,
);

const removeDeployedTemplateSchema = z.object({
  activityId: z.string().uuid(),
});

async function removeDeployedTemplate(
  input: z.infer<typeof removeDeployedTemplateSchema>,
  _user: any,
) {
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
  questions: z.array(z.any()), // Array of question JSON objects
});

async function updateQuizTemplate(
  input: z.infer<typeof updateQuizTemplateSchema>,
  user: any,
) {
  const template = await prisma.quizTemplate.update({
    where: { 
      id: input.templateId,
      instructorId: user.userId 
    },
    data: {
      title: input.title,
      description: input.description,
      flashcard: input.flashcard,
      week: input.week,
      timingMode: input.timingMode || 'none',
      typeTimers: input.typeTimers || null,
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
});

async function updateSectionActivitySchedule(
  input: z.infer<typeof updateSectionActivityScheduleSchema>,
  _user: any,
) {
  const activity = await prisma.sectionActivity.update({
    where: { id: input.activityId },
    data: {
      isActive: input.isActive,
      openMode: input.openMode,
      scheduledOpenAt: input.scheduledOpenAt ? new Date(input.scheduledOpenAt) : null,
      scheduledCloseAt: input.scheduledCloseAt ? new Date(input.scheduledCloseAt) : null,
      latePenalty: input.latePenalty || 0,
    },
  });
  return activity;
}

export const updateSectionActivityScheduleAction = createSafeAction(
  updateSectionActivityScheduleSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateSectionActivitySchedule,
);
