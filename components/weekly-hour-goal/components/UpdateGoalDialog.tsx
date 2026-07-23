import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { HistoryIcon, CheckCircle2Icon } from 'lucide-react'

interface UpdateGoalDialogProps {
  groupedLogs: Array<{ week: string; hours: number }>
  currentGoal: number
}

export function UpdateGoalDialog({
  groupedLogs,
  currentGoal,
}: UpdateGoalDialogProps) {
  return (
    <Dialog>
      <DialogTrigger render={
        <Button variant="ghost" size="icon-sm" title="View History">
          <HistoryIcon className="size-4" />
        </Button>
      } />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hours History</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3 max-h-[60vh] overflow-y-auto py-4 px-1">
          {groupedLogs.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm">No historical logs found.</p>
          ) : (
            groupedLogs.map(log => (
              <div key={log.week} className="flex items-center justify-between p-3 rounded-lg border bg-card shadow-sm">
                <div>
                  <p className="text-sm font-medium">Week of {log.week}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{log.hours} / {currentGoal} hrs logged</p>
                </div>
                {log.hours >= currentGoal ? (
                  <div className="flex items-center gap-1.5 text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-950/50 px-2.5 py-1 rounded-full text-xs font-semibold">
                    <CheckCircle2Icon className="size-3.5" />
                    Goal Met
                  </div>
                ) : (
                  <div className="text-xs font-semibold text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                    {Math.round((log.hours / currentGoal) * 100)}%
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
