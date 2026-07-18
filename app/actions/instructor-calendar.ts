'use server'

import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { createSafeAction } from '@/lib/safe-action'
import { ActionError } from '@/lib/safe-action'
import { revalidatePath } from 'next/cache'

// ---------------------------------------------------------------------------
// 1. Calendar Events
// ---------------------------------------------------------------------------
const createEventSchema = z.object({
  date: z.string(), // ISO string date
  title: z.string().min(1),
  sectionId: z.string().optional().nullable(),
  startTime: z.string().optional().nullable(),
  endTime: z.string().optional().nullable(),
  repeatWeekly: z.boolean().optional(),
  repeatUntil: z.string().optional().nullable(),
})

async function createCalendarEvent(input: z.infer<typeof createEventSchema>, user: any) {
  const eventsToCreate = []
  let currentDate = new Date(input.date)
  const untilDate = input.repeatWeekly && input.repeatUntil ? new Date(input.repeatUntil) : new Date(input.date)

  // Ensure end limit is at the end of the day for inclusive comparison
  const endLimit = new Date(untilDate)
  endLimit.setHours(23, 59, 59, 999)

  if (input.repeatWeekly) {
    while (currentDate <= endLimit) {
      eventsToCreate.push({
        date: new Date(currentDate),
        title: input.title,
        sectionId: input.sectionId,
        startTime: input.startTime || null,
        endTime: input.endTime || null,
        instructorId: user.userId,
      })
      // Add 7 days
      currentDate.setDate(currentDate.getDate() + 7)
    }
  } else {
    eventsToCreate.push({
      date: new Date(input.date),
      title: input.title,
      sectionId: input.sectionId,
      startTime: input.startTime || null,
      endTime: input.endTime || null,
      instructorId: user.userId,
    })
  }

  await prisma.calendarEvent.createMany({
    data: eventsToCreate
  })
  
  revalidatePath('/instructor')
  return { success: true, count: eventsToCreate.length }
}

export const createCalendarEventAction = createSafeAction(
  createEventSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  createCalendarEvent
)

const deleteEventSchema = z.object({
  id: z.string().uuid(),
})

async function deleteCalendarEvent(input: z.infer<typeof deleteEventSchema>, user: any) {
  const event = await prisma.calendarEvent.findUnique({ where: { id: input.id } })
  if (!event || event.instructorId !== user.userId) {
    throw new ActionError('Event not found or unauthorized')
  }
  await prisma.calendarEvent.delete({ where: { id: input.id } })
  revalidatePath('/instructor')
  return { success: true }
}

export const deleteCalendarEventAction = createSafeAction(
  deleteEventSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  deleteCalendarEvent
)

// ---------------------------------------------------------------------------
// 2. Hour Logging
// ---------------------------------------------------------------------------
const logHoursSchema = z.object({
  date: z.string(), // ISO string date
  hours: z.number().min(0.5).max(24),
})

async function logHours(input: z.infer<typeof logHoursSchema>, user: any) {
  // Try to find an existing log for today to update it, or create a new one
  const startOfDay = new Date(input.date)
  startOfDay.setUTCHours(0, 0, 0, 0)
  
  const endOfDay = new Date(startOfDay)
  endOfDay.setUTCDate(startOfDay.getUTCDate() + 1)

  const existingLog = await prisma.hourLog.findFirst({
    where: {
      instructorId: user.userId,
      date: {
        gte: startOfDay,
        lt: endOfDay
      }
    }
  })

  if (existingLog) {
    await prisma.hourLog.update({
      where: { id: existingLog.id },
      data: { hours: existingLog.hours + input.hours }
    })
  } else {
    await prisma.hourLog.create({
      data: {
        date: startOfDay,
        hours: input.hours,
        instructorId: user.userId
      }
    })
  }

  revalidatePath('/instructor')
  return { success: true }
}

export const logHoursAction = createSafeAction(
  logHoursSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  logHours
)

// ---------------------------------------------------------------------------
// 3. Update Weekly Goal
// ---------------------------------------------------------------------------
const updateGoalSchema = z.object({
  goal: z.number().min(1).max(168),
})

async function updateWeeklyGoal(input: z.infer<typeof updateGoalSchema>, user: any) {
  await prisma.user.update({
    where: { id: user.userId },
    data: { weeklyHoursGoal: input.goal }
  })
  revalidatePath('/instructor')
  return { success: true }
}

export const updateWeeklyGoalAction = createSafeAction(
  updateGoalSchema,
  ['INSTRUCTOR', 'SUPER_ADMIN'],
  updateWeeklyGoal
)
