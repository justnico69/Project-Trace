import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2Icon, ClipboardIcon, LockIcon, SendIcon } from 'lucide-react'
import type { GradePeriod } from '../hooks/useGradebookRecords'

interface GradebookHeaderProps {
  midtermPosted: boolean
  finalPosted: boolean
  hasPendingChanges: boolean
  isBulkSaving: boolean
  onRequestPost: (period: GradePeriod) => void
}

export function GradebookHeader({
  midtermPosted,
  finalPosted,
  hasPendingChanges,
  isBulkSaving,
  onRequestPost,
}: GradebookHeaderProps) {
  return (
    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-5 gap-3 bg-muted/20 p-4 rounded-xl border border-border/50">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-primary/10 rounded-lg shrink-0">
          <ClipboardIcon className="size-4 text-primary" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-sm">Excel Column Copy &amp; Paste Ready</h3>
            {hasPendingChanges && (
              <Badge variant="outline" className="text-[11px]">
                Unsaved changes
              </Badge>
            )}
            {isBulkSaving && (
              <Badge variant="secondary" className="text-[11px]">
                Saving and posting...
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Students are listed alphabetically. Click a grade cell and press <strong>Ctrl+V</strong> to fill down from Excel. Changes stay on this page until you post that period.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
        {midtermPosted ? (
          <Badge className="h-9 px-3 gap-1.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 shadow-none">
            <LockIcon className="size-3.5" />
            Midterm Posted
          </Badge>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRequestPost('MIDTERM')}
            disabled={isBulkSaving}
            className="gap-1.5 h-9 flex-1 sm:flex-none"
          >
            <SendIcon className="size-3.5" />
            Post Midterm Grades
          </Button>
        )}

        {finalPosted ? (
          <Badge className="h-9 px-3 gap-1.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 shadow-none">
            <CheckCircle2Icon className="size-3.5" />
            Final Posted
          </Badge>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => onRequestPost('FINAL')}
            disabled={isBulkSaving}
            className="gap-1.5 h-9 flex-1 sm:flex-none"
          >
            <SendIcon className="size-3.5" />
            Post Final Grades
          </Button>
        )}
      </div>
    </div>
  )
}
