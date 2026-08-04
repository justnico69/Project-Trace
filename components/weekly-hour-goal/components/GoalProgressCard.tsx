import React from 'react'
import { CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { CheckCircle2Icon } from 'lucide-react'

interface GoalProgressCardProps {
  progress: number
}

export function GoalProgressCard({ progress }: GoalProgressCardProps) {
  return (
    <CardContent className="flex-1 flex flex-col justify-end gap-5">
      <div>
        <div className="flex justify-between text-sm text-muted-foreground mb-2">
          <span>Progress</span>
          <span className="font-medium text-foreground">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-3 bg-muted" />
      </div>

      <div className="text-xs text-muted-foreground flex items-start gap-2 bg-muted/30 p-3 rounded-lg">
        <CheckCircle2Icon className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <p>Hours are now logged <strong>automatically</strong> based on the time spent in your live class sessions.</p>
      </div>
    </CardContent>
  )
}
