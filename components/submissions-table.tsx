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
import { AlertTriangleIcon, CheckCircleIcon, ShieldAlertIcon } from 'lucide-react'

interface Submission {
  id: string
  score: number
  focusLost: boolean
  violationCount?: number
  totalMaxScore?: number
  pointsEarned?: number
  enableAntiCheatDeduction?: boolean
  violationThreshold?: number
  deductionPerViolation?: number
  maxAntiCheatDeduction?: number | null
  createdAt: Date | string
  user: { universityId: string; name: string }
  quizTitle: string
}

interface SubmissionsTableProps {
  submissions: Submission[]
}

export function SubmissionsTable({ submissions }: SubmissionsTableProps) {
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
              <TooltipContent side="top" className="max-w-xs">
                Tracks exact fulltab exits, grace warnings, and automatic anti-cheat point deductions.
              </TooltipContent>
            </Tooltip>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {submissions.map((sub) => (
          <TableRow key={sub.id}>
            <TableCell className="font-mono text-sm">{sub.user.universityId}</TableCell>
            <TableCell className="font-medium">{sub.user.name}</TableCell>
            <TableCell className="text-muted-foreground">{sub.quizTitle}</TableCell>
            <TableCell>
              <div className="flex items-baseline gap-1.5">
                <span className="font-bold text-sm text-foreground">
                  {sub.pointsEarned ?? Math.round((sub.score / 100) * (sub.totalMaxScore || 10))}/{sub.totalMaxScore || 10}
                </span>
                <span className="text-[11px] text-muted-foreground font-normal">
                  ({Math.round(sub.score)}%)
                </span>
              </div>
            </TableCell>
            <TableCell className="text-muted-foreground text-sm">
              {new Date(sub.createdAt).toLocaleDateString()}
            </TableCell>
            <TableCell>
              {(() => {
                const vCount = sub.violationCount || (sub.focusLost ? 1 : 0)
                const enabled = sub.enableAntiCheatDeduction
                const threshold = sub.violationThreshold ?? 3
                const perViolation = sub.deductionPerViolation ?? 1.0

                if (vCount === 0) {
                  return (
                    <Badge variant="secondary" className="gap-1 bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400 border-green-200">
                      <CheckCircleIcon className="size-3" />
                      Clean (0 Exits)
                    </Badge>
                  )
                }

                if (enabled && vCount >= threshold) {
                  const excess = vCount - (threshold - 1)
                  let penalty = excess * perViolation
                  if (sub.maxAntiCheatDeduction !== null && sub.maxAntiCheatDeduction !== undefined) {
                    penalty = Math.min(penalty, sub.maxAntiCheatDeduction)
                  }

                  return (
                    <Tooltip>
                      <TooltipTrigger>
                        <Badge variant="destructive" className="gap-1 font-semibold">
                          <ShieldAlertIcon className="size-3" />
                          {vCount} Exits (-{penalty} pts)
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs text-xs">
                        Student exceeded the threshold of {threshold - 1} grace exit(s). Exited {vCount} times, incurring a -{penalty} pt deduction.
                      </TooltipContent>
                    </Tooltip>
                  )
                }

                return (
                  <Tooltip>
                    <TooltipTrigger>
                      <Badge variant="outline" className="gap-1 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 font-semibold">
                        <AlertTriangleIcon className="size-3 text-amber-500" />
                        {vCount} Exit{vCount > 1 ? 's' : ''} (Warned)
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">
                      Student exited fulltab {vCount} time(s). This is within the grace warning threshold ({threshold - 1} free warning{threshold - 1 > 1 ? 's' : ''}).
                    </TooltipContent>
                  </Tooltip>
                )
              })()}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
