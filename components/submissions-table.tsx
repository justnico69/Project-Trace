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
import { AlertTriangleIcon, CheckCircleIcon } from 'lucide-react'

interface Submission {
  id: string
  score: number
  focusLost: boolean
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
                Focus Lost
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                A "Focus Lost" flag means the student switched tabs or minimized the window during the exam, which is flagged as a potential academic integrity violation.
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
              <Badge variant={sub.score >= 75 ? 'secondary' : 'destructive'}>
                {Math.round(sub.score)}%
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground text-sm">
              {new Date(sub.createdAt).toLocaleDateString()}
            </TableCell>
            <TableCell>
              {sub.focusLost ? (
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant="destructive" className="gap-1">
                      <AlertTriangleIcon className="size-3" />
                      Flagged
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent>
                    This student left the exam window during the assessment.
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Badge variant="secondary" className="gap-1">
                  <CheckCircleIcon className="size-3" />
                  Clean
                </Badge>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
