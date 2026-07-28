import { prisma } from '@/lib/prisma'
import { startOfWeek, endOfWeek } from 'date-fns'

export interface FormattedHourLog {
  date: Date
  hours: number
}

export async function getInstructorHourLogs(instructorId: string) {
  const allSessions = await prisma.classSession.findMany({
    where: { section: { instructorId } },
    orderBy: { createdAt: 'desc' },
  })

  // Map ClassSessions to the hour log format
  const allLogs: FormattedHourLog[] = allSessions.map(session => {
    let hours = 0
    if (session.duration) {
      hours = session.duration / 60
    } else if (session.endedAt) {
      hours = (session.endedAt.getTime() - session.createdAt.getTime()) / 3600000
    }
    return { date: session.createdAt, hours }
  }).filter(log => log.hours > 0)

  const now = new Date()
  const weekStart = startOfWeek(now, { weekStartsOn: 1 }) // Monday
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 })

  const loggedHoursThisWeek = allLogs
    .filter(log => log.date >= weekStart && log.date <= weekEnd)
    .reduce((acc, log) => acc + log.hours, 0)

  return {
    allLogs,
    loggedHoursThisWeek,
  }
}
