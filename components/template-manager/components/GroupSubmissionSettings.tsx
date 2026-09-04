import React, { useMemo } from 'react'
import { Question } from '../../template-manager'
import { Input } from '@/components/ui/input'
import { AlertTriangleIcon, UsersIcon } from 'lucide-react'

interface GroupSubmissionSettingsProps {
  allowGroupSubmission: boolean
  setAllowGroupSubmission: (v: boolean) => void
  maxGroupSize: number
  setMaxGroupSize: (v: number) => void
  questions: Question[]
}

export function GroupSubmissionSettings({
  allowGroupSubmission,
  setAllowGroupSubmission,
  maxGroupSize,
  setMaxGroupSize,
  questions,
}: GroupSubmissionSettingsProps) {
  // Optimization: Memoize check so it only re-evaluates when questions change
  const autoGradedCount = useMemo(() => {
    return questions.filter(q => ['MCQ', 'PARSON', 'DEBUG'].includes(q.type)).length
  }, [questions])

  const hasAutoGraded = autoGradedCount > 0

  return (
    <div className="space-y-4 pt-4 border-t">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
        <UsersIcon className="size-4" /> Group Submission
      </h3>
      <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
        <label className="flex items-start gap-2.5 text-sm cursor-pointer select-none">
          <input
            type="checkbox"
            className="size-4 mt-0.5 rounded border-gray-300 text-primary focus:ring-primary"
            checked={allowGroupSubmission}
            onChange={(e) => setAllowGroupSubmission(e.target.checked)}
          />
          <div className="space-y-0.5">
            <span className="font-medium text-foreground block">Allow Group / Partner Submission</span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Students can submit on behalf of their team. All selected members automatically share this submission and its score.
            </p>
          </div>
        </label>

        {/* Warning if auto-graded questions (like MCQ) are detected */}
        {allowGroupSubmission && hasAutoGraded && (
          <div className="mt-2.5 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2.5">
            <AlertTriangleIcon className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold block">Notice: Auto-graded questions detected ({autoGradedCount})</span>
              <p className="leading-relaxed">
                This template contains questions that are automatically graded (MCQ, Parson&apos;s, or Debugging). 
                In a group submission, all teammates will share the identical score. 
                Group submissions are typically best suited for Document / Link Submissions or open-ended projects.
              </p>
            </div>
          </div>
        )}

        {/* Max Group Size Configuration */}
        {allowGroupSubmission && (
          <div className="pt-2 border-t mt-2 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-foreground block">Maximum Team Size</span>
              <span className="text-[11px] text-muted-foreground">Between 2 and 10 students</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Input
                type="number"
                min={2}
                max={10}
                className="w-16 h-8 text-xs bg-background text-center"
                value={maxGroupSize}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 2
                  setMaxGroupSize(Math.min(10, Math.max(2, val)))
                }}
              />
              <span className="text-xs text-muted-foreground">students</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
