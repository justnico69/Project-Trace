import React from 'react'
import { ClockIcon } from 'lucide-react'
import { Question } from '../../activity-viewer'

const PART_LABELS: Record<string, string> = {
  MCQ: 'Multiple Choice',
  PARSON: "Parson's Problem",
  DEBUG: 'Debugging',
  ESSAY: 'Essay',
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
  timingMode: 'none' | 'per_type' | 'per_question'
  timeFormatted: string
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
  timeFormatted
}: ActivityHeaderProps) {
  return (
    <>
      <div className="border-b pb-6">
        <h1 className="text-3xl font-bold tracking-tight mb-2">{title}</h1>
        <p className="text-muted-foreground">{description}</p>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card p-4 rounded-xl shadow-sm border">
        <div className="space-y-2.5 w-full sm:w-auto">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold">Question {currentQuestionIndex + 1} of {totalQuestions}</h2>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">{PART_LABELS[currentQuestion.type]}</span>
          </div>

          {/* Question Navigator Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {questions.map((q, idx) => {
              const answered = isQuestionAnswered(q)
              const isCurrent = idx === currentQuestionIndex
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(idx)}
                  className={`size-7 rounded-md text-xs font-semibold transition-all flex items-center justify-center ${
                    isCurrent
                      ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2'
                      : answered
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
                      : 'bg-muted/60 text-muted-foreground border hover:bg-muted'
                  }`}
                  title={`Question ${idx + 1} (${answered ? 'Answered' : 'Unanswered'})`}
                >
                  {idx + 1}
                </button>
              )
            })}
          </div>
        </div>
        
        {timingMode !== 'none' && (
          <div className="flex items-center gap-2 bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 px-4 py-2 rounded-lg font-mono font-bold text-xl border border-red-100 dark:border-red-900/30 shrink-0">
            <ClockIcon className="size-5" />
            {timeFormatted}
          </div>
        )}
      </div>
    </>
  )
}
