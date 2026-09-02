'use client'

import React from 'react'
import { Badge } from '@/components/ui/badge'
import { CheckIcon, XIcon, ExternalLinkIcon, HelpCircleIcon } from 'lucide-react'
import { ReviewMcqViewer } from './ReviewMcqViewer'
import { ReviewParsonsViewer } from './ReviewParsonsViewer'
import { ReviewDebugViewer } from './ReviewDebugViewer'
import { QuestionCodeSnippet } from '@/components/question-code-snippet'

interface QuestionReviewItem {
  id: string
  index: number
  type: string
  prompt: string
  maxScore: number
  earnedScore: number
  isCorrect: boolean
  options?: string[]
  correctIndex?: number | null
  correctCode?: string | null
  correctedCode?: string | null
  buggyCode?: string | null
  studentAnswer: any
  explanation?: string | null
  codeSnippet?: string | null
  codeLanguage?: string | null
}

interface ReviewQuestionCardProps {
  question: QuestionReviewItem
}

export function ReviewQuestionCard({ question: q }: ReviewQuestionCardProps) {
  const isMcq = q.type === 'MCQ'
  const isParson = q.type === 'PARSON'
  const isDebug = q.type === 'DEBUG'
  const isEssay = q.type === 'ESSAY'
  const isLink = q.type === 'EXTERNAL_LINK'

  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 space-y-3.5 bg-card transition-all shadow-xs ${
        q.isCorrect
          ? 'border-emerald-500/30 dark:border-emerald-500/20'
          : 'border-red-500/30 dark:border-red-500/20'
      }`}
    >
      {/* 1. Question Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/50 pb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-sm sm:text-base text-foreground tracking-tight">
            Question {q.index}
          </span>
          <Badge
            variant="outline"
            className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-muted/40"
          >
            {isMcq && 'Multiple Choice'}
            {isParson && "Parson's Problem"}
            {isDebug && 'Code Debugging'}
            {isEssay && 'Essay Response'}
            {isLink && 'External Document Link'}
          </Badge>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {q.isCorrect ? (
            <Badge className="bg-emerald-600 dark:bg-emerald-500 text-white font-bold text-xs px-2.5 py-0.5 shadow-none border-0">
              <CheckIcon className="size-3.5 mr-1 shrink-0" />
              {q.earnedScore} / {q.maxScore} Point{q.maxScore > 1 ? 's' : ''}
            </Badge>
          ) : (
            <Badge className="bg-red-600 dark:bg-red-500 text-white font-bold text-xs px-2.5 py-0.5 shadow-none border-0">
              <XIcon className="size-3.5 mr-1 shrink-0" />
              {q.earnedScore} / {q.maxScore} Point{q.maxScore > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      </div>

      {/* 2. Prompt Text */}
      <div className="text-sm sm:text-base text-foreground font-medium whitespace-pre-wrap leading-relaxed">
        {q.prompt}
      </div>

      {q.codeSnippet && (
        <QuestionCodeSnippet
          codeSnippet={q.codeSnippet}
          codeLanguage={q.codeLanguage}
          className="my-2"
        />
      )}

      {/* 3. Specialized Type Viewer */}
      {isMcq && (
        <ReviewMcqViewer
          options={q.options || []}
          studentAnswer={q.studentAnswer}
          correctIndex={q.correctIndex ?? null}
        />
      )}

      {isParson && (
        <ReviewParsonsViewer
          studentAnswer={q.studentAnswer}
          correctCode={q.correctCode ?? null}
          isCorrect={q.isCorrect}
        />
      )}

      {isDebug && (
        <ReviewDebugViewer
          studentAnswer={q.studentAnswer}
          correctedCode={q.correctedCode ?? null}
          buggyCode={q.buggyCode ?? null}
          isCorrect={q.isCorrect}
        />
      )}

      {isLink && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
            Your Submitted Document Link
          </span>
          {q.studentAnswer ? (
            <div className="p-3 rounded-lg border bg-muted/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span className="font-mono text-xs text-blue-600 dark:text-blue-400 break-all">
                {String(q.studentAnswer)}
              </span>
              <a
                href={String(q.studentAnswer)}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline px-2.5 py-1 rounded-md bg-primary/10 w-fit"
              >
                Open Document <ExternalLinkIcon className="size-3.5" />
              </a>
            </div>
          ) : (
            <div className="p-3 rounded-lg border bg-muted/20 text-xs text-muted-foreground italic">
              No link submitted.
            </div>
          )}
        </div>
      )}

      {isEssay && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
            Your Submitted Response
          </span>
          <div className="p-3 rounded-lg border bg-muted/20 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
            {q.studentAnswer || (
              <span className="text-muted-foreground italic">No response submitted.</span>
            )}
          </div>
        </div>
      )}

      {/* 4. Instructor Explanation Banner (if available) */}
      {q.explanation && (
        <div className="rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 p-3 text-xs sm:text-sm text-blue-950 dark:text-blue-200 flex items-start gap-2.5 mt-2.5">
          <HelpCircleIcon className="size-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold block">Instructor Explanation</span>
            <p className="leading-relaxed">{q.explanation}</p>
          </div>
        </div>
      )}
    </div>
  )
}
