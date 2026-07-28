import React, { useState, useMemo } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { HistoryIcon, CheckCircle2Icon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { formatDecimalHours } from '@/lib/utils'

interface UpdateGoalDialogProps {
  groupedLogs: Array<{ week: string; hours: number }>
  currentGoal: number
}

const PAGE_SIZE = 5

export function UpdateGoalDialog({
  groupedLogs,
  currentGoal,
}: UpdateGoalDialogProps) {
  const [page, setPage] = useState(1)
  const totalPages = Math.ceil(groupedLogs.length / PAGE_SIZE)
  
  const currentLogs = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return groupedLogs.slice(start, start + PAGE_SIZE)
  }, [groupedLogs, page])

  return (
    <Dialog onOpenChange={(open) => { if (!open) setPage(1) }}>
      <DialogTrigger render={
        <Button variant="ghost" size="icon-sm" title="View History">
          <HistoryIcon className="size-4" />
        </Button>
      } />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hours History</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3 min-h-[300px] py-2 px-1">
          {groupedLogs.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm my-auto">No historical logs found.</p>
          ) : (
            currentLogs.map(log => (
              <div key={log.week} className="flex items-center justify-between p-3 rounded-lg border bg-card shadow-sm">
                <div>
                  <p className="text-sm font-medium">Week of {log.week}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{formatDecimalHours(log.hours)} / {currentGoal} hrs logged</p>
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

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-2 pt-4 border-t">
            <Button 
              variant="outline" 
              size="sm" 
              disabled={page === 1} 
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              <ChevronLeftIcon className="size-4 mr-1" /> Prev
            </Button>
            <span className="text-xs text-muted-foreground font-medium">
              Page {page} of {totalPages}
            </span>
            <Button 
              variant="outline" 
              size="sm" 
              disabled={page === totalPages} 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            >
              Next <ChevronRightIcon className="size-4 ml-1" />
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
