import React from 'react'
import { ClockIcon, LockIcon } from 'lucide-react'
import { Question } from '../../activity-viewer'

const PART_LABELS: Record<string, string> = {
  MCQ: 'Multiple Choice',
  PARSON: "Parson's Problem",
  DEBUG: 'Debugging',
  ESSAY: 'Essay',
  CODING_MANUAL: 'Coding Output',
}

interface ActivityHeaderProps {
  title: string
  description: string | null
  currentQuestionIndex: number
  totalQuestions: number
  currentQuestion: Question
  questions: Question[]
  isQuestionAnswered: (q: Question) => boolean
  onSelectQuestion: (index: number) => void
  timingMode: 'none' | 'per_type' | 'per_question' | 'entire_quiz'
  timeFormatted: string
  questionTimeRemaining: Record<string, number>
  typeTimeRemaining?: Record<string, number>
}

export function ActivityHeader({
  title,
  description,
  currentQuestionIndex,
  totalQuestions,
  currentQuestion,
  questions,
  isQuestionAnswered,
  onSelectQuestion,
  timingMode,
  timeFormatted,
  questionTimeRemaining,
  typeTimeRemaining
}: ActivityHeaderProps) {
  return (
    <>
      <div className="border-b pb-4 md:pb-6">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight mb-1 sm:mb-2">{title}</h1>
        {description && <p className="text-xs sm:text-sm text-muted-foreground">{description}</p>}
      </div>

      <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 bg-card p-3 sm:p-4 rounded-xl shadow-sm border">
        <div className="space-y-2 w-full sm:w-auto">
          <div className="flex items-center gap-2 sm:gap-3">
            <h2 className="text-base sm:text-lg font-semibold">Question {currentQuestionIndex + 1} of {totalQuestions}</h2>
            <span className="text-[10px] sm:text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{PART_LABELS[currentQuestion.type]}</span>
          </div>

          {/* Question Navigator Pills */}
          <div className="flex flex-wrap gap-1 sm:gap-1.5 pt-0.5">
            {questions.map((q, idx) => {
              const answered = isQuestionAnswered(q)
              const isCurrent = idx === currentQuestionIndex
              const isTimedOut = 
                (timingMode === 'per_question' && questionTimeRemaining[q.id] === 0) ||
                (timingMode === 'per_type' && typeTimeRemaining?.[q.type] === 0)
              
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(idx)}
                  disabled={isTimedOut && !isCurrent} // Don't let them navigate to it
                  className={`size-6 sm:size-7 rounded-md text-[11px] sm:text-xs font-semibold transition-all flex items-center justify-center relative overflow-hidden ${
                    isCurrent
                      ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2'
                      : isTimedOut
                      ? 'bg-red-500/10 text-red-700/50 dark:text-red-400/50 border border-red-500/20 cursor-not-allowed'
                      : answered
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
                      : 'bg-muted/60 text-muted-foreground border hover:bg-muted'
                  }`}
                  title={`Question ${idx + 1} · ${q.maxScore || 1} pt${(q.maxScore || 1) !== 1 ? 's' : ''} ${
                    isTimedOut ? '(Timed Out)' : answered ? '(Answered)' : '(Unanswered)'
                  }`}
                >
                  {isTimedOut ? <LockIcon className="size-3 opacity-60" /> : (idx + 1)}
                </button>
              )
            })}
          </div>
        </div>
        
        {timingMode !== 'none' && (
          <div className="flex items-center gap-2 bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg font-mono font-bold text-sm sm:text-base md:text-lg border border-red-100 dark:border-red-900/30 shrink-0 self-end sm:self-auto shadow-xs whitespace-nowrap">
            <ClockIcon className="size-4 sm:size-5 shrink-0" />
            <span>{timeFormatted}</span>
          </div>
        )}
      </div>
    </>
  )
}
