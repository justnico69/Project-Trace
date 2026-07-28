'use server';

import { createSafeAction, ActionError } from '@/lib/safe-action';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const agendaBlockSchema = z.object({
  id: z.string(),
  title: z.string(),
  duration: z.number().min(1),
  notes: z.string().optional().default(''),
});

const getAgendaTemplatesSchema = z.object({});

async function getAgendaTemplates(_input: z.infer<typeof getAgendaTemplatesSchema>, user: any) {
  const templates = await prisma.agendaTemplate.findMany({
    where: { instructorId: user.userId },
    orderBy: { createdAt: 'desc' },
  });
  return templates;
}

export const getAgendaTemplatesAction = createSafeAction(
  getAgendaTemplatesSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  getAgendaTemplates
);

const saveAgendaTemplateSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional().nullable(),
  agenda: z.array(agendaBlockSchema),
});

async function saveAgendaTemplate(input: z.infer<typeof saveAgendaTemplateSchema>, user: any) {
  if (input.id) {
    const existing = await prisma.agendaTemplate.findUnique({ where: { id: input.id } });
    if (!existing || existing.instructorId !== user.userId) {
      throw new ActionError('Template not found or unauthorized.');
    }
    const updated = await prisma.agendaTemplate.update({
      where: { id: input.id },
      data: {
        title: input.title,
        description: input.description,
        agenda: input.agenda,
      },
    });
    return updated;
  }

  const created = await prisma.agendaTemplate.create({
    data: {
      title: input.title,
      description: input.description,
      agenda: input.agenda,
      instructorId: user.userId,
    },
  });
  return created;
}

export const saveAgendaTemplateAction = createSafeAction(
  saveAgendaTemplateSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  saveAgendaTemplate
);

const deleteAgendaTemplateSchema = z.object({
  id: z.string().uuid(),
});

async function deleteAgendaTemplate(input: z.infer<typeof deleteAgendaTemplateSchema>, user: any) {
  const existing = await prisma.agendaTemplate.findUnique({ where: { id: input.id } });
  if (!existing || existing.instructorId !== user.userId) {
    throw new ActionError('Template not found or unauthorized.');
  }

  await prisma.agendaTemplate.delete({
    where: { id: input.id },
  });

  return { success: true };
}

export const deleteAgendaTemplateAction = createSafeAction(
  deleteAgendaTemplateSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  deleteAgendaTemplate
);
