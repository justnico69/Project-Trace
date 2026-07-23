'use client'

import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ClockIcon, Edit2Icon } from 'lucide-react'
import { useWeeklyHourGoal } from './weekly-hour-goal/hooks/useWeeklyHourGoal'
import { GoalProgressCard } from './weekly-hour-goal/components/GoalProgressCard'
import { UpdateGoalDialog } from './weekly-hour-goal/components/UpdateGoalDialog'

export function WeeklyHourGoal({
  currentGoal,
  loggedHoursThisWeek,
  allLogs = [],
}: {
  currentGoal: number
  loggedHoursThisWeek: number
  allLogs?: any[]
}) {
  const {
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
  } = useWeeklyHourGoal(currentGoal, loggedHoursThisWeek, allLogs)

  return (
    <Card className="flex flex-col h-full bg-gradient-to-br from-card to-card/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardDescription className="flex items-center gap-2">
            <ClockIcon className="size-5 text-primary" />
            <span className="font-semibold text-foreground">Weekly Hours Goal</span>
          </CardDescription>
          <div className="flex items-center gap-1">
            <UpdateGoalDialog groupedLogs={groupedLogs} currentGoal={currentGoal} />
            {!isEditingGoal && (
              <Button variant="ghost" size="icon-sm" onClick={() => setIsEditingGoal(true)} title="Edit Goal">
                <Edit2Icon className="size-4" />
              </Button>
            )}
          </div>
        </div>
        
        {isEditingGoal ? (
          <div className="flex items-center gap-2 mt-2">
            <Input 
              type="number" 
              value={goalInput} 
              onChange={e => setGoalInput(e.target.value)} 
              className="w-20"
            />
            <Button 
              size="sm" 
              onClick={() => executeUpdateGoal({ goal: parseFloat(goalInput) })}
              disabled={isUpdatingGoal}
            >
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setIsEditingGoal(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <CardTitle className="text-4xl font-bold tabular-nums mt-2">
            {loggedHoursThisWeek.toFixed(1)} <span className="text-xl text-muted-foreground font-normal">/ {currentGoal} hrs</span>
          </CardTitle>
        )}
      </CardHeader>

      <GoalProgressCard 
        progress={progress}
        isLogging={isLogging}
        setIsLogging={setIsLogging}
        logInput={logInput}
        setLogInput={setLogInput}
        onLogHours={() => executeLogHours({ date: new Date().toISOString(), hours: parseFloat(logInput) })}
        isLoggingHours={isLoggingHours}
      />
    </Card>
  )
}
