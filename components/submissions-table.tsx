import React, { useState } from 'react'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AlertTriangleIcon, CheckCircleIcon, Edit2Icon, ShieldAlertIcon } from 'lucide-react'
import { overrideSubmissionScoreAction } from '@/app/actions/gradebook'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface Submission {
  id: string
  score: number
  focusLost: boolean
  violationCount?: number
  totalMaxScore?: number
  pointsEarned?: number
  createdAt: Date | string
  user: { universityId: string; name: string }
  quizTitle: string
}

interface SubmissionsTableProps {
  submissions: Submission[]
}

export function SubmissionsTable({ submissions }: SubmissionsTableProps) {
  const router = useRouter()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editScore, setEditScore] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSaveScore(submissionId: string) {
    const numericScore = parseFloat(editScore)
    if (isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
      toast.error('Please enter a valid score percentage between 0 and 100.')
      return
    }

    setIsSubmitting(true)
    const res = await overrideSubmissionScoreAction({
      submissionId,
      score: numericScore,
    })
    setIsSubmitting(false)

    if (res.success) {
      toast.success('Score updated successfully')
      setEditingId(null)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to update score')
    }
  }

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
                Tracks exact fulltab exits. Hover over flagged badges to view deduction recommendations.
              </TooltipContent>
            </Tooltip>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {submissions.map((sub) => {
          const vCount = sub.violationCount || (sub.focusLost ? 1 : 0)
          const suggestedDeduction = Math.floor(vCount / 3)
          const maxPts = sub.totalMaxScore || 10
          const earnedPts = sub.pointsEarned ?? Math.round((sub.score / 100) * maxPts)

          return (
            <TableRow key={sub.id}>
              <TableCell className="font-mono text-sm">{sub.user.universityId}</TableCell>
              <TableCell className="font-medium">{sub.user.name}</TableCell>
              <TableCell className="text-muted-foreground">{sub.quizTitle}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-bold text-sm text-foreground">
                      {earnedPts}/{maxPts}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-normal">
                      ({Math.round(sub.score)}%)
                    </span>
                  </div>

                  <DropdownMenu open={editingId === sub.id} onOpenChange={(open: boolean) => {
                    if (open) {
                      setEditingId(sub.id)
                      setEditScore(Math.round(sub.score).toString())
                    } else {
                      setEditingId(null)
                    }
                  }}>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-6 text-muted-foreground hover:text-foreground" />}>
                      <Edit2Icon className="size-3" />
                      <span className="sr-only">Override score</span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-64 p-3 space-y-2 text-xs" side="top" align="start">
                      <div className="font-semibold text-foreground">Override Final Score</div>
                      <p className="text-muted-foreground text-[11px]">Enter new score percentage (0-100%):</p>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={editScore}
                          onChange={(e) => setEditScore(e.target.value)}
                          className="h-8 text-xs"
                        />
                        <Button 
                          size="sm" 
                          className="h-8 px-3 text-xs"
                          onClick={() => handleSaveScore(sub.id)}
                          disabled={isSubmitting}
                        >
                          Save
                        </Button>
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {new Date(sub.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell>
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
                    <TooltipContent className="max-w-xs text-xs space-y-1">
                      <p className="font-semibold text-amber-600 dark:text-amber-400">
                        {vCount} Fulltab Exit{vCount > 1 ? 's' : ''} Recorded
                      </p>
                      <p className="text-muted-foreground">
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
