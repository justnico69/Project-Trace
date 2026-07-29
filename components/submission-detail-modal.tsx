'use client'

import React, { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { getSubmissionDetailAction, overrideSubmissionScoreAction } from '@/app/actions/gradebook'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { AlertTriangleIcon, CheckCircleIcon, XCircleIcon, ClockIcon, Edit3Icon, HelpCircleIcon } from 'lucide-react'

interface SubmissionDetailModalProps {
  submissionId: string | null
  onClose: () => void
}

export function SubmissionDetailModal({ submissionId, onClose }: SubmissionDetailModalProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<any>(null)
  const [rawPoints, setRawPoints] = useState<string>('')
  const [isSaving, setIsSaving] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const questionsPerPage = 5

  useEffect(() => {
    if (!submissionId) {
      setDetail(null)
      return
    }

    setCurrentPage(0)

    async function loadData() {
      setLoading(true)
      const res = await getSubmissionDetailAction({ submissionId: submissionId! })
      setLoading(false)

      if (res.success) {
        setDetail(res.data)
        setRawPoints(res.data.earnedPoints.toString())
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
      router.refresh()
    } else {
      toast.error(res.error)
    }
  }

  const totalPages = detail ? Math.ceil((detail.questions?.length || 0) / questionsPerPage) : 0
  const currentQuestions = detail ? detail.questions?.slice(currentPage * questionsPerPage, (currentPage + 1) * questionsPerPage) : []

  return (
    <Dialog open={!!submissionId} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="w-[95vw] max-w-5xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center justify-between">
            <span>Student Submission Review</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Review detailed student answers, essay responses, and override scores.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground animate-pulse">
            Loading student submission answers...
          </div>
        ) : detail ? (
          <div className="space-y-6 mt-2">
            {/* Top Summary Banner */}
            <div className="p-4 border rounded-xl bg-card space-y-3">
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <h3 className="font-bold text-lg text-foreground">{detail.studentName}</h3>
                  <p className="text-xs font-mono text-muted-foreground">ID: {detail.universityId}</p>
                  <p className="text-xs text-muted-foreground mt-1">Quiz: <strong>{detail.quizTitle}</strong></p>
                </div>

                {/* Score Override Card */}
                <div className="bg-muted/50 p-3 rounded-lg border space-y-1.5 min-w-[220px]">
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
                </div>
              </div>

              {/* Security Audit Flag & Conduct Hint */}
              <div className="pt-2 border-t flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground font-medium">Security Audit:</span>
                  {detail.violationCount === 0 ? (
                    <Badge variant="secondary" className="gap-1 bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400">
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

            {/* Questions & Answers Breakdown */}
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                <span>Submitted Answers</span>
                <span className="text-xs font-normal text-muted-foreground">({detail.questions.length} questions)</span>
              </h4>

              {currentQuestions.map((q: any, idx: number) => {
                const absoluteIdx = currentPage * questionsPerPage + idx
                const answer = detail.answers[q.id]
                const maxScore = q.maxScore || 1

                return (
                  <Card key={q.id || absoluteIdx} className="p-4 space-y-3 border shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-muted-foreground">Q{absoluteIdx + 1}.</span>
                          <Badge variant="outline" className="text-[10px] uppercase font-mono">
                            {q.type}
                          </Badge>
                          <span className="text-xs text-muted-foreground">({maxScore} {maxScore === 1 ? 'pt' : 'pts'})</span>
                        </div>
                        <p className="font-medium text-sm text-foreground">{q.prompt}</p>
                      </div>
                    </div>

                    {/* MCQ Display */}
                    {q.type === 'MCQ' && (
                      <div className="space-y-1.5 pl-2 border-l-2 border-primary/20 mt-2">
                        {q.options?.map((opt: string, optIdx: number) => {
                          const isSelected = answer === optIdx
                          const isCorrect = q.correctIndex === optIdx

                          let itemBg = 'bg-muted/30 border-transparent text-muted-foreground'
                          if (isSelected && isCorrect) itemBg = 'bg-green-100 border-green-300 text-green-900 font-medium dark:bg-green-950/40 dark:text-green-300'
                          else if (isSelected && !isCorrect) itemBg = 'bg-red-100 border-red-300 text-red-900 font-medium dark:bg-red-950/40 dark:text-red-300'
                          else if (!isSelected && isCorrect) itemBg = 'bg-green-50 border-green-200 text-green-800 dark:bg-green-950/20 dark:text-green-400'

                          return (
                            <div key={optIdx} className={`p-2 rounded-md border text-xs flex items-center justify-between ${itemBg}`}>
                              <span>{opt}</span>
                              {isSelected && isCorrect && <span className="text-[11px] font-semibold text-green-700 dark:text-green-400">✓ Selected (Correct)</span>}
                              {isSelected && !isCorrect && <span className="text-[11px] font-semibold text-red-700 dark:text-red-400">✕ Selected (Incorrect)</span>}
                              {!isSelected && isCorrect && <span className="text-[11px] font-semibold text-green-700 dark:text-green-400">Correct Answer</span>}
                            </div>
                          )}
                        )}
                      </div>
                    )}

                    {/* ESSAY Display */}
                    {q.type === 'ESSAY' && (
                      <div className="space-y-2 mt-2">
                        <span className="text-xs font-semibold text-muted-foreground block">Student Response:</span>
                        <div className="p-3 bg-muted/40 border rounded-lg text-xs whitespace-pre-wrap text-foreground font-sans leading-relaxed min-h-[60px]">
                          {typeof answer === 'string' && answer.trim() ? answer : <em className="text-muted-foreground">No answer provided.</em>}
                        </div>
                      </div>
                    )}

                    {/* PARSON Display */}
                    {q.type === 'PARSON' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                        <div className="space-y-2">
                          <span className="text-xs font-semibold text-muted-foreground block">Student Code Block Sequence:</span>
                          <pre className="p-3 bg-zinc-900 text-zinc-100 border border-zinc-800 rounded-lg text-xs font-mono overflow-x-auto h-full min-h-[100px] whitespace-pre-wrap">
                            {Array.isArray(answer)
                              ? answer.join('\n')
                              : typeof answer === 'string' && answer.trim()
                              ? answer
                              : 'No response submitted.'}
                          </pre>
                        </div>
                        <div className="space-y-2">
                          <span className="text-xs font-semibold text-green-700 dark:text-green-500 block">Correct Sequence:</span>
                          <pre className="p-3 bg-green-50/50 dark:bg-green-950/20 text-green-800 dark:text-green-400 border border-green-200 dark:border-green-900/50 rounded-lg text-xs font-mono overflow-x-auto h-full min-h-[100px] whitespace-pre-wrap">
                            {q.correctCode || 'No solution provided.'}
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* DEBUG Display */}
                    {q.type === 'DEBUG' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                        <div className="space-y-2">
                          <span className="text-xs font-semibold text-muted-foreground block">Student Code:</span>
                          <pre className="p-3 bg-zinc-900 text-zinc-100 border border-zinc-800 rounded-lg text-xs font-mono overflow-x-auto h-full min-h-[100px] whitespace-pre-wrap">
                            {typeof answer === 'string' && answer.trim() ? answer : 'No code submitted.'}
                          </pre>
                        </div>
                        <div className="space-y-2">
                          <span className="text-xs font-semibold text-green-700 dark:text-green-500 block">Corrected Code:</span>
                          <pre className="p-3 bg-green-50/50 dark:bg-green-950/20 text-green-800 dark:text-green-400 border border-green-200 dark:border-green-900/50 rounded-lg text-xs font-mono overflow-x-auto h-full min-h-[100px] whitespace-pre-wrap">
                            {q.correctedCode || 'No solution provided.'}
                          </pre>
                        </div>
                      </div>
                    )}
                  </Card>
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
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
