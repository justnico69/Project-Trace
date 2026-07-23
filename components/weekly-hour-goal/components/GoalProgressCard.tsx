import React from 'react'
import { CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { PlusIcon } from 'lucide-react'

interface GoalProgressCardProps {
  progress: number
  isLogging: boolean
  setIsLogging: (val: boolean) => void
  logInput: string
  setLogInput: (val: string) => void
  onLogHours: () => void
  isLoggingHours: boolean
}

export function GoalProgressCard({
  progress,
  isLogging,
  setIsLogging,
  logInput,
  setLogInput,
  onLogHours,
  isLoggingHours,
}: GoalProgressCardProps) {
  return (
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
            onClick={onLogHours}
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
  )
}
