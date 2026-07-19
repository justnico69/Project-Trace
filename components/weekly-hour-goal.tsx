'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ClockIcon, Edit2Icon, PlusIcon } from 'lucide-react'
import { logHoursAction, updateWeeklyGoalAction } from '@/app/actions/instructor-calendar'
import { toast } from 'sonner'
import { Progress } from '@/components/ui/progress'

export function WeeklyHourGoal({
  currentGoal,
  loggedHoursThisWeek,
}: {
  currentGoal: number
  loggedHoursThisWeek: number
}) {
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const [goalInput, setGoalInput] = useState(currentGoal.toString())
  
  const [isLogging, setIsLogging] = useState(false)
  const [logInput, setLogInput] = useState('')

  const [isUpdatingGoal, setIsUpdatingGoal] = useState(false)
  const [isLoggingHours, setIsLoggingHours] = useState(false)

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

  return (
    <Card className="flex flex-col h-full bg-gradient-to-br from-card to-card/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardDescription className="flex items-center gap-2">
            <ClockIcon className="size-5 text-primary" />
            <span className="font-semibold text-foreground">Weekly Hours Goal</span>
          </CardDescription>
          {!isEditingGoal && (
            <Button variant="ghost" size="icon-sm" onClick={() => setIsEditingGoal(true)}>
              <Edit2Icon className="size-4" />
            </Button>
          )}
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
      <CardContent className="flex-1 flex flex-col justify-end gap-5">
        <div>
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Progress</span>
            <span className="font-medium text-foreground">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-3 bg-muted" />
        </div>

        {isLogging ? (
          <div className="flex items-center gap-2">
            <Input 
              type="number" 
              placeholder="Hours (e.g. 1.5)"
              value={logInput} 
              onChange={e => setLogInput(e.target.value)} 
            />
            <Button 
              size="sm" 
              onClick={() => executeLogHours({ date: new Date().toISOString(), hours: parseFloat(logInput) })}
              disabled={isLoggingHours || !logInput}
            >
              Log
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setIsLogging(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button className="w-fit px-8 gap-2 rounded-full" onClick={() => setIsLogging(true)}>
            <PlusIcon className="size-4" />
            Log Hours Today
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
