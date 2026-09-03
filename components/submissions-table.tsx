import React, { useMemo } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import { AlertTriangleIcon, CheckCircleIcon, EyeIcon, UsersIcon } from 'lucide-react'

interface Submission {
  id: string
  score: number
  focusLost: boolean
  violationCount?: number
  totalMaxScore?: number
  pointsEarned?: number
  templateError?: boolean
  createdAt: Date | string
  user: { universityId: string; name: string }
  quizTitle: string
  groupId?: string | null
  submissionGroup?: {
    submissions: {
      user: { universityId: string; name: string }
    }[]
  } | null
}

interface SubmissionsTableProps {
  submissions: Submission[]
  onSelectSubmission: (submissionId: string) => void
}

export function SubmissionsTable({ submissions, onSelectSubmission }: SubmissionsTableProps) {
  // Sort submissions alphabetically by student name (A-Z)
  const sortedSubmissions = useMemo(() => {
    return [...submissions].sort((a, b) => {
      const nameA = a.user?.name || ''
      const nameB = b.user?.name || ''
      return nameA.localeCompare(nameB, undefined, { sensitivity: 'base' })
    })
  }, [submissions])

  if (submissions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <CheckCircleIcon className="size-10 text-muted-foreground mb-3" />
        <p className="font-medium text-muted-foreground">No submissions yet</p>
        <p className="text-sm text-muted-foreground">Student submissions will appear here.</p>
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Student ID</TableHead>
          <TableHead>Student Name</TableHead>
          <TableHead>Quiz</TableHead>
          <TableHead>Score</TableHead>
          <TableHead>Submitted</TableHead>
          <TableHead>
            <Tooltip>
              <TooltipTrigger className="flex items-center gap-1 cursor-help">
                <AlertTriangleIcon className="size-3.5 text-amber-500" />
                Security & Focus Audit
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs bg-card text-card-foreground border shadow-md p-3">
                Tracks exact fulltab exits. Hover over flagged badges to view deduction recommendations.
              </TooltipContent>
            </Tooltip>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedSubmissions.map((sub) => {
          const vCount = sub.violationCount || (sub.focusLost ? 1 : 0)
          const suggestedDeduction = Math.floor(vCount / 3)
          const maxPts = sub.totalMaxScore || 10
          const earnedPts = sub.pointsEarned ?? Math.round((sub.score / 100) * maxPts)

          return (
            <TableRow
              key={sub.id}
              className="cursor-pointer hover:bg-muted/60 transition-colors group"
              onClick={() => onSelectSubmission(sub.id)}
            >
              <TableCell className="font-mono text-sm group-hover:text-primary font-medium transition-colors">
                {sub.user.universityId}
              </TableCell>
              <TableCell className="font-medium text-foreground">
                <div className="flex items-center gap-2">
                  <span>{sub.user.name}</span>
                  {sub.groupId && (
                    <Tooltip>
                      <TooltipTrigger>
                        <Badge variant="outline" className="text-[10px] h-5 px-1.5 gap-1 bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900/50">
                          <UsersIcon className="size-3" /> Group
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="text-xs font-semibold mb-1">Group Members:</div>
                        <ul className="text-xs space-y-0.5">
                          {sub.submissionGroup?.submissions.map((s: any) => (
                            <li key={s.user.universityId}>• {s.user.name}</li>
                          ))}
                        </ul>
                      </TooltipContent>
                    </Tooltip>
                  )}
                  <EyeIcon className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">{sub.quizTitle}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                {sub.templateError ? (
                  <Tooltip>
                    <TooltipTrigger className="inline-flex">
                      <Badge variant="outline" className="gap-1 text-destructive bg-destructive/10 border-destructive/20 font-medium cursor-help">
                        <AlertTriangleIcon className="size-3" />
                        Template Error
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs text-xs bg-card text-card-foreground border border-border shadow-xl p-3">
                      <p className="font-semibold text-destructive">Malformed Quiz Template</p>
                      <p className="text-muted-foreground mt-1 leading-relaxed">
                        The questions in this quiz template could not be parsed properly. Automatic point calculations are unavailable.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-sm text-foreground">
                      {earnedPts}/{maxPts}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-normal">
                      ({Math.round(sub.score)}%)
                    </span>
                  </div>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                {new Date(sub.createdAt).toLocaleDateString()}, {new Date(sub.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                {vCount === 0 ? (
                  <Badge variant="secondary" className="gap-1 bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400 border-green-200">
                    <CheckCircleIcon className="size-3" />
                    Clean (0 Exits)
                  </Badge>
                ) : (
                  <Tooltip>
                    <TooltipTrigger>
                      <Badge variant="outline" className="gap-1 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 font-semibold cursor-help">
                        <AlertTriangleIcon className="size-3 text-amber-500" />
                        {vCount} Exit{vCount > 1 ? 's' : ''} (Flagged)
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs text-xs space-y-1.5 bg-card text-card-foreground border border-border shadow-xl p-3">
                      <p className="font-semibold text-amber-600 dark:text-amber-400">
                        {vCount} Fulltab Exit{vCount > 1 ? 's' : ''} Recorded
                      </p>
                      <p className="text-card-foreground/80 leading-normal">
                        💡 <strong>Hint:</strong> Standard conduct recommendation is to deduct 1 pt per 3 exits (e.g. -{suggestedDeduction} pt{suggestedDeduction === 1 ? '' : 's'} suggested). Use the edit icon next to the score to finalize.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
