'use client'

import React, { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import {
  getSubmissionDetailAction,
  overrideSubmissionScoreAction,
  saveSubmissionFeedbackAction,
} from '@/app/actions/gradebook'
import { resetSubmissionAction } from '@/app/actions/instructor'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { 
  AlertTriangleIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon, 
  Edit3Icon, 
  HelpCircleIcon,
  ExternalLinkIcon,
  LinkIcon,
  RotateCcwIcon,
  UsersIcon,
  MessageSquareTextIcon,
} from 'lucide-react'
import { QuestionCodeSnippet } from '@/components/question-code-snippet'

interface SubmissionDetailModalProps {
  submissionId: string | null
  onClose: () => void
  onReset?: () => void
  onScoreUpdated?: (submissionId: string, earnedPoints: number, scorePercent: number) => void
}

function formatDuration(seconds?: number | null): string {
  if (seconds === undefined || seconds === null || seconds < 0) return '0s'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m}m ${s}s`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

function normalizeCodeLines(code: string): string {
  return code
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n')
}

function formatQuestionTypeBadge(type: string): string {
  switch (type) {
    case 'MCQ':
      return 'Multiple Choice'
    case 'PARSON':
      return "Parson's Problem"
    case 'DEBUG':
      return 'Debugging'
    case 'ESSAY':
      return 'Essay'
    case 'EXTERNAL_LINK':
      return 'Document / Link'
    default:
      return type
  }
}

function ParsonAnswerDisplay({ answer, correctCode }: { answer: any; correctCode?: string }) {
  const studentSeq = Array.isArray(answer)
    ? answer.join('\n')
    : typeof answer === 'string' && answer.trim()
    ? answer
    : ''
  const correctSeq = correctCode || ''
  const hasSubmitted = Boolean(studentSeq.trim())
  const isCorrect = hasSubmitted && normalizeCodeLines(studentSeq) === normalizeCodeLines(correctSeq)

  return (
    <div className="space-y-3 mt-2 min-w-0">
      <div className="flex items-center gap-2">
        {isCorrect ? (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 shadow-none text-xs font-semibold">
            ✓ Correct Solution
          </Badge>
        ) : (
          <Badge className="bg-red-500/15 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-300 dark:border-red-800 shadow-none text-xs font-semibold">
            ✕ Incorrect Solution
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        <div className="space-y-1.5 min-w-0">
          <span className="text-xs font-semibold text-muted-foreground block">
            Student Code Block Sequence:
          </span>
          <pre className={`p-3 bg-zinc-900 text-zinc-100 rounded-lg text-xs font-mono overflow-x-auto min-w-0 h-full min-h-[100px] whitespace-pre-wrap break-words border ${
            isCorrect ? 'border-emerald-500/40' : 'border-zinc-800'
          }`}>
            {studentSeq || <em className="text-zinc-500 font-sans">No response submitted.</em>}
          </pre>
        </div>
        <div className="space-y-1.5 min-w-0">
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block">
            Correct Sequence:
          </span>
          <pre className="p-3 bg-zinc-900 text-zinc-100 border border-emerald-500/50 rounded-lg text-xs font-mono overflow-x-auto min-w-0 h-full min-h-[100px] whitespace-pre-wrap break-words">
            {correctSeq || <em className="text-zinc-500 font-sans">No solution provided.</em>}
          </pre>
        </div>
      </div>
    </div>
  )
}

function DebugAnswerDisplay({ answer, correctedCode }: { answer: any; correctedCode?: string }) {
  const studentCode = typeof answer === 'string' ? answer.trim() : ''
  const expectedCode = (correctedCode || '').trim()
  const hasSubmitted = Boolean(studentCode)
  const isCorrect = hasSubmitted && normalizeCodeLines(studentCode) === normalizeCodeLines(expectedCode)

  return (
    <div className="space-y-3 mt-2 min-w-0">
      <div className="flex items-center gap-2">
        {isCorrect ? (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 shadow-none text-xs font-semibold">
            ✓ Correct Solution
          </Badge>
        ) : (
          <Badge className="bg-red-500/15 text-red-700 dark:bg-red-500/20 dark:text-red-400 border-red-300 dark:border-red-800 shadow-none text-xs font-semibold">
            ✕ Incorrect Solution
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
        <div className="space-y-1.5 min-w-0">
          <span className="text-xs font-semibold text-muted-foreground block">
            Student Code:
          </span>
          <pre className={`p-3 bg-zinc-900 text-zinc-100 rounded-lg text-xs font-mono overflow-x-auto min-w-0 h-full min-h-[100px] whitespace-pre-wrap break-words border ${
            isCorrect ? 'border-emerald-500/40' : 'border-zinc-800'
          }`}>
            {studentCode || <em className="text-zinc-500 font-sans">No code submitted.</em>}
          </pre>
        </div>
        <div className="space-y-1.5 min-w-0">
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block">
            Corrected Code:
          </span>
          <pre className="p-3 bg-zinc-900 text-zinc-100 border border-emerald-500/50 rounded-lg text-xs font-mono overflow-x-auto min-w-0 h-full min-h-[100px] whitespace-pre-wrap break-words">
            {expectedCode || <em className="text-zinc-500 font-sans">No solution provided.</em>}
          </pre>
        </div>
      </div>
    </div>
  )
}

function ExternalLinkAnswerDisplay({ answer }: { answer: any }) {
  const url = typeof answer === 'string' ? answer.trim() : ''
  const isUrl = url.startsWith('http://') || url.startsWith('https://')

  return (
    <div className="space-y-2 mt-2 min-w-0">
      <div className="flex items-center gap-2">
        <Badge className="bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border-amber-300 dark:border-amber-800 shadow-none text-xs font-semibold">
          Manual Review Required
        </Badge>
      </div>

      <div className="p-3.5 bg-muted/30 rounded-lg border space-y-2 min-w-0">
        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
          <LinkIcon className="size-3.5" /> Submitted Document / Output Link:
        </span>
        {url ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-background p-3 rounded-md border min-w-0">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-mono text-foreground break-all select-all leading-relaxed">{url}</p>
            </div>
            {isUrl && (
              <Button
                variant="default"
                size="sm"
                className="h-8 px-3 text-xs gap-1.5 shrink-0 font-medium w-full sm:w-auto"
                onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
              >
                <ExternalLinkIcon className="size-3.5" />
                Open Document
              </Button>
            )}
          </div>
        ) : (
          <em className="text-xs text-muted-foreground">No document link submitted.</em>
        )}
      </div>
    </div>
  )
}

export function SubmissionDetailModal({ submissionId, onClose, onReset, onScoreUpdated }: SubmissionDetailModalProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<any>(null)
  const [rawPoints, setRawPoints] = useState<string>('')
  const [feedbackScope, setFeedbackScope] = useState<'STUDENT' | 'GROUP'>('STUDENT')
  const [feedbackDrafts, setFeedbackDrafts] = useState({ STUDENT: '', GROUP: '' })
  const [isSaving, setIsSaving] = useState(false)
  const [isSavingFeedback, setIsSavingFeedback] = useState(false)
  const [isResetting, setIsResetting] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const questionsPerPage = 5

  useEffect(() => {
    if (!submissionId) {
      setDetail(null)
      setShowResetConfirm(false)
      return
    }

    setCurrentPage(0)
    setShowResetConfirm(false)

    async function loadData() {
      setLoading(true)
      const res = await getSubmissionDetailAction({ submissionId: submissionId! })
      setLoading(false)

      if (res.success) {
        setDetail(res.data)
        setRawPoints(res.data.earnedPoints.toString())
        setFeedbackScope(res.data.groupId ? 'GROUP' : 'STUDENT')
        setFeedbackDrafts({
          STUDENT: res.data.individualFeedback || '',
          GROUP: res.data.groupFeedback || '',
        })
      } else {
        toast.error(res.error)
        onClose()
      }
    }

    loadData()
  }, [submissionId])

  async function handleSaveScore() {
    if (!detail) return
    const pts = parseFloat(rawPoints)
    if (isNaN(pts) || pts < 0 || pts > detail.totalMaxScore) {
      toast.error(`Please enter a score between 0 and ${detail.totalMaxScore}`)
      return
    }

    const percentageScore = (pts / detail.totalMaxScore) * 100

    setIsSaving(true)
    const res = await overrideSubmissionScoreAction({
      submissionId: detail.submissionId,
      score: percentageScore,
    })
    setIsSaving(false)

    if (res.success) {
      toast.success('Final score updated')
      setDetail((prev: any) => prev ? {
        ...prev,
        score: percentageScore,
        earnedPoints: pts,
      } : null)
      onScoreUpdated?.(detail.submissionId, pts, percentageScore)
    } else {
      toast.error(res.error)
    }
  }

  async function handleSaveFeedback() {
    if (!detail) return

    setIsSavingFeedback(true)
    try {
      const result = await saveSubmissionFeedbackAction({
        ...(feedbackScope === 'GROUP'
          ? { submissionGroupId: detail.groupId }
          : { submissionId: detail.submissionId }),
        comment: feedbackDrafts[feedbackScope],
      })

      if (!result.success) {
        toast.error(result.error)
        return
      }

      const field = feedbackScope === 'GROUP' ? 'groupFeedback' : 'individualFeedback'
      setDetail((previous: any) => previous ? { ...previous, [field]: result.data.comment } : previous)
      setFeedbackDrafts((previous) => ({
        ...previous,
        [feedbackScope]: result.data.comment || '',
      }))
      toast.success(result.data.comment ? 'Submission feedback saved' : 'Submission feedback cleared')
    } catch {
      toast.error('Failed to save feedback. Please try again.')
    } finally {
      setIsSavingFeedback(false)
    }
  }

  async function handleResetSubmission() {
    if (!detail) return
    setIsResetting(true)
    const res = await resetSubmissionAction({ submissionId: detail.submissionId })
    setIsResetting(false)
    setShowResetConfirm(false)

    if (res.success) {
      toast.success(
        detail.groupId
          ? `Group submission has been reset. All group members can now retake this activity.`
          : `Submission for ${res.data.studentName} has been reset. The student can now retake this activity.`
      )
      onReset?.()
      onClose()
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to reset submission')
    }
  }

  const totalPages = detail ? Math.ceil((detail.questions?.length || 0) / questionsPerPage) : 0
  const currentQuestions = detail ? detail.questions?.slice(currentPage * questionsPerPage, (currentPage + 1) * questionsPerPage) : []

  function selectFeedbackScope(scope: 'STUDENT' | 'GROUP') {
    setFeedbackScope(scope)
  }

  if (!submissionId) return null

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground animate-pulse">
        Loading student submission answers...
      </div>
    )
  }

  if (!detail) return null

  return (
    <div className="space-y-6 min-w-0">
      {/* Top Summary Banner */}
      <div className="p-4 bg-muted/20 rounded-xl border border-border/40 space-y-3 min-w-0">
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div className="min-w-0">
                  <h3 className="font-bold text-base text-foreground truncate">{detail.studentName}</h3>
                  <p className="text-xs font-mono text-muted-foreground">ID: {detail.universityId}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Quiz: <strong>{detail.quizTitle}</strong></p>
                  {detail.timeTaken !== undefined && detail.timeTaken !== null && (
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5 font-medium">
                      <ClockIcon className="size-3 text-primary" /> Time Taken: <strong className="text-foreground">{formatDuration(detail.timeTaken)}</strong>
                    </p>
                  )}
                  {detail.groupId && (
                    <div className="mt-2 p-2 bg-blue-50/50 dark:bg-blue-950/20 rounded-md border border-blue-100 dark:border-blue-900/30">
                      <div className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400 mb-1 flex items-center gap-1.5">
                        <UsersIcon className="size-3" /> Group Submission
                      </div>
                      <div className="text-xs text-muted-foreground flex flex-wrap gap-1">
                        {detail.groupMembers.map((m: any) => (
                          <span key={m.universityId} className={m.universityId === detail.universityId ? "font-bold text-foreground" : ""}>
                            {m.name}
                            {m.universityId !== detail.groupMembers[detail.groupMembers.length - 1].universityId && ", "}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Score Override & Reset Card */}
                <div className="flex flex-col gap-2 min-w-[240px]">
                  <div className="bg-muted/40 p-3 rounded-lg space-y-1.5">
                    <div className="text-xs font-semibold text-foreground flex items-center justify-between">
                      <span>Final Raw Score</span>
                      <span className="text-[11px] text-muted-foreground">({Math.round(detail.score)}%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={detail.totalMaxScore}
                        step={0.5}
                        value={rawPoints}
                        onChange={(e) => setRawPoints(e.target.value)}
                        className="h-8 w-20 text-xs font-bold"
                      />
                      <span className="text-xs text-muted-foreground font-semibold">/ {detail.totalMaxScore} pts</span>
                      <Button
                        size="sm"
                        className="h-8 px-3 text-xs ml-auto"
                        onClick={handleSaveScore}
                        disabled={isSaving}
                      >
                        {isSaving ? 'Saving...' : 'Save'}
                      </Button>
                    </div>
                    {detail.groupId && (
                      <p className="text-[10px] text-blue-600 dark:text-blue-400 mt-1">
                        Saving this score will update all group members.
                      </p>
                    )}
                  </div>

                  {/* Reset Attempt Section */}
                  {showResetConfirm ? (
                    <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg space-y-2 text-xs">
                      <p className="font-semibold text-red-600 dark:text-red-400">
                        {detail.groupId
                          ? `Reset group submission (${detail.groupMembers?.length || 'all'} members)?`
                          : `Reset ${detail.studentName}'s submission?`}
                      </p>
                      <p className="text-[11px] text-muted-foreground leading-tight">
                        {detail.groupId
                          ? `This permanently removes the submission for all ${detail.groupMembers?.length || ''} members (${detail.groupMembers?.map((m: any) => m.name).join(', ')}) and allows them to re-take or re-submit.`
                          : 'This permanently removes this submission record and allows the student to re-take or re-submit their activity.'}
                      </p>
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2.5 text-xs"
                          onClick={() => setShowResetConfirm(false)}
                          disabled={isResetting}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-7 px-2.5 text-xs gap-1"
                          onClick={handleResetSubmission}
                          disabled={isResetting}
                        >
                          {isResetting ? (
                            'Resetting...'
                          ) : (
                            <>
                              <RotateCcwIcon className="size-3" />
                              Confirm Reset
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs text-red-600 dark:text-red-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 border-red-200 dark:border-red-900/50 gap-1.5 justify-center w-full"
                      onClick={() => setShowResetConfirm(true)}
                    >
                      <RotateCcwIcon className="size-3.5" />
                      {detail.groupId ? 'Reset Group Attempt' : 'Reset Student Attempt'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Security Audit Flag & Conduct Hint */}
              <div className="pt-2 border-t border-border/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground font-medium">Security Audit:</span>
                  {detail.violationCount === 0 ? (
                    <Badge variant="secondary" className="gap-1 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                      <CheckCircleIcon className="size-3" /> Clean (0 Exits)
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="gap-1 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200">
                      <AlertTriangleIcon className="size-3 text-amber-500" /> {detail.violationCount} Exits Recorded
                    </Badge>
                  )}
                </div>

                {detail.violationCount > 0 && (
                  <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                    💡 Suggested penalty: -{Math.floor(detail.violationCount / 3)} pt ({detail.violationCount} exits)
                  </span>
                )}
              </div>
            </div>

            <section className="rounded-xl border border-border/50 bg-card p-4 space-y-3">
              <div className="flex items-start gap-2">
                <MessageSquareTextIcon className="size-4 mt-0.5 text-primary shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold">Instructor Feedback</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Saved comments are visible to the selected recipient immediately.
                  </p>
                </div>
              </div>

              {detail.groupId && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Feedback recipient">
                  <Button
                    type="button"
                    size="sm"
                    variant={feedbackScope === 'GROUP' ? 'default' : 'outline'}
                    onClick={() => selectFeedbackScope('GROUP')}
                  >
                    Entire group
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={feedbackScope === 'STUDENT' ? 'default' : 'outline'}
                    onClick={() => selectFeedbackScope('STUDENT')}
                  >
                    Only {detail.studentName}
                  </Button>
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                {feedbackScope === 'GROUP' && detail.groupId
                  ? `This comment will be shared with all ${detail.groupMembers?.length || ''} members of this group.`
                  : `This comment is only for ${detail.studentName}.`}
              </p>

              <Textarea
                value={feedbackDrafts[feedbackScope]}
                onChange={(event) => setFeedbackDrafts((previous) => ({
                  ...previous,
                  [feedbackScope]: event.target.value,
                }))}
                maxLength={2000}
                rows={4}
                placeholder="Explain the score, strengths, or what the student/group should improve..."
                aria-label="Submission feedback comment"
                className="min-h-24 resize-y text-sm"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {feedbackDrafts[feedbackScope].length}/2000 characters
                </span>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveFeedback}
                  disabled={isSavingFeedback}
                >
                  {isSavingFeedback ? 'Saving feedback...' : 'Save feedback'}
                </Button>
              </div>
            </section>

            {/* Questions & Answers Breakdown */}
            <div className="space-y-4 min-w-0">
              <h4 className="font-semibold text-sm text-foreground flex items-center gap-2">
                <span>Submitted Answers</span>
                <span className="text-xs font-normal text-muted-foreground">({detail.questions.length} questions)</span>
              </h4>

              {currentQuestions.map((q: any, idx: number) => {
                const absoluteIdx = currentPage * questionsPerPage + idx
                const answer = detail.answers[q.id]
                const maxScore = q.maxScore || 1

                return (
                  <div key={q.id || absoluteIdx} className="p-4 space-y-3 bg-card rounded-xl border border-border/40 shadow-2xs min-w-0">
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-xs text-muted-foreground">Q{absoluteIdx + 1}.</span>
                          <Badge variant="secondary" className="text-[11px] font-medium bg-muted text-foreground">
                            {formatQuestionTypeBadge(q.type)}
                          </Badge>
                          <span className="text-xs text-muted-foreground">({maxScore} {maxScore === 1 ? 'pt' : 'pts'})</span>
                        </div>
                        <p className="font-medium text-sm text-foreground break-words">{q.prompt}</p>
                        <QuestionCodeSnippet 
                          codeSnippet={q.codeSnippet} 
                          codeLanguage={q.codeLanguage} 
                          className="mt-2.5" 
                        />
                      </div>
                    </div>

                    {/* MCQ Display */}
                    {q.type === 'MCQ' && (
                      <div className="space-y-1.5 pl-2 mt-2">
                        {q.options?.map((opt: string, optIdx: number) => {
                          const isSelected = answer === optIdx
                          const isCorrect = q.correctIndex === optIdx

                          let itemBg = 'bg-muted/30 text-muted-foreground'
                          if (isSelected && isCorrect) itemBg = 'bg-emerald-500/15 text-emerald-900 font-medium dark:bg-emerald-950/40 dark:text-emerald-300'
                          else if (isSelected && !isCorrect) itemBg = 'bg-red-500/15 text-red-900 font-medium dark:bg-red-950/40 dark:text-red-300'
                          else if (!isSelected && isCorrect) itemBg = 'bg-emerald-500/10 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400'

                          return (
                            <div key={optIdx} className={`p-2 rounded-md text-xs flex items-center justify-between ${itemBg}`}>
                              <span>{opt}</span>
                              {isSelected && isCorrect && <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">✓ Selected (Correct)</span>}
                              {isSelected && !isCorrect && <span className="text-[11px] font-semibold text-red-700 dark:text-red-400">✕ Selected (Incorrect)</span>}
                              {!isSelected && isCorrect && <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">Correct Answer</span>}
                            </div>
                          )}
                        )}
                      </div>
                    )}

                    {/* ESSAY Display */}
                    {q.type === 'ESSAY' && (
                      <div className="space-y-2 mt-2">
                        <span className="text-xs font-semibold text-muted-foreground block">Student Response:</span>
                        <div className="p-3 bg-muted/30 rounded-lg text-xs whitespace-pre-wrap text-foreground font-sans leading-relaxed min-h-[60px]">
                          {typeof answer === 'string' && answer.trim() ? answer : <em className="text-muted-foreground">No answer provided.</em>}
                        </div>
                      </div>
                    )}

                    {/* PARSON Display */}
                    {q.type === 'PARSON' && (
                      <ParsonAnswerDisplay answer={answer} correctCode={q.correctCode} />
                    )}

                    {/* DEBUG Display */}
                    {q.type === 'DEBUG' && (
                      <DebugAnswerDisplay answer={answer} correctedCode={q.correctedCode} />
                    )}

                    {/* EXTERNAL_LINK Display */}
                    {q.type === 'EXTERNAL_LINK' && (
                      <ExternalLinkAnswerDisplay answer={answer} />
                    )}
                  </div>
                )
              })}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t">
                  <p className="text-xs text-muted-foreground">
                    Showing {currentPage * questionsPerPage + 1} - {Math.min((currentPage + 1) * questionsPerPage, detail.questions.length)} of {detail.questions.length} questions
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                      disabled={currentPage === 0}
                    >
                      Previous
                    </Button>
                    <span className="text-sm font-medium mx-2">
                      {currentPage + 1} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={currentPage === totalPages - 1}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
    </div>
  )
}
