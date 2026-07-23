import { useState, useMemo } from 'react'
import { startOfWeek, format } from 'date-fns'
import { toast } from 'sonner'
import { logHoursAction, updateWeeklyGoalAction } from '@/app/actions/instructor-calendar'

export function useWeeklyHourGoal(currentGoal: number, loggedHoursThisWeek: number, allLogs: any[] = []) {
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const [goalInput, setGoalInput] = useState(currentGoal.toString())
  
  const [isLogging, setIsLogging] = useState(false)
  const [logInput, setLogInput] = useState('')

  const [isUpdatingGoal, setIsUpdatingGoal] = useState(false)
  const [isLoggingHours, setIsLoggingHours] = useState(false)

  const groupedLogs = useMemo(() => {
    const groups: Record<string, number> = {}
    allLogs.forEach(log => {
      const weekStart = startOfWeek(new Date(log.date), { weekStartsOn: 1 })
      const key = format(weekStart, 'MMM d, yyyy')
      if (!groups[key]) groups[key] = 0
      groups[key] += log.hours
    })
    return Object.entries(groups)
      .sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime())
      .map(([week, hours]) => ({ week, hours }))
  }, [allLogs])

  const executeUpdateGoal = async (input: { goal: number }) => {
    setIsUpdatingGoal(true)
    const res = await updateWeeklyGoalAction(input)
    if (res.success) {
      toast.success('Weekly goal updated!')
      setIsEditingGoal(false)
    } else {
      toast.error(res.error || 'Failed to update goal')
    }
    setIsUpdatingGoal(false)
  }

  const executeLogHours = async (input: { date: string, hours: number }) => {
    setIsLoggingHours(true)
    const res = await logHoursAction(input)
    if (res.success) {
      toast.success('Hours logged successfully!')
      setIsLogging(false)
      setLogInput('')
    } else {
      toast.error(res.error || 'Failed to log hours')
    }
    setIsLoggingHours(false)
  }

  const progress = Math.min((loggedHoursThisWeek / currentGoal) * 100, 100)

  return {
    isEditingGoal,
    setIsEditingGoal,
    goalInput,
    setGoalInput,
    isLogging,
    setIsLogging,
    logInput,
    setLogInput,
    isUpdatingGoal,
    isLoggingHours,
    groupedLogs,
    progress,
    executeUpdateGoal,
    executeLogHours,
  }
}
