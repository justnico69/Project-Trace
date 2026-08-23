'use client'

import React from 'react'
import { CheckIcon, XIcon } from 'lucide-react'

interface ReviewMcqViewerProps {
  options: string[]
  studentAnswer: any
  correctIndex: number | null
}

export function ReviewMcqViewer({
  options,
  studentAnswer,
  correctIndex,
}: ReviewMcqViewerProps) {
  if (!Array.isArray(options) || options.length === 0) {
    return <div className="text-xs text-muted-foreground italic">No options available.</div>
  }

  return (
    <div className="space-y-2 pt-1">
      {options.map((opt, optIdx) => {
        const isStudentSelected = Number(studentAnswer) === optIdx
        const isCorrectChoice = Number(correctIndex) === optIdx

        let containerClass =
          'border-border/50 bg-muted/15 text-muted-foreground hover:bg-muted/25'
        let letterBubbleClass = 'bg-muted text-muted-foreground'
        let badge = null

        if (isStudentSelected && isCorrectChoice) {
          containerClass =
            'border-emerald-500/70 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100 font-semibold ring-1 ring-emerald-500/30'
          letterBubbleClass = 'bg-emerald-600 text-white font-bold'
          badge = (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white shadow-xs">
              <CheckIcon className="size-3.5 shrink-0" /> Your Answer (Correct)
            </span>
          )
        } else if (isStudentSelected && !isCorrectChoice) {
          containerClass =
            'border-red-500/70 bg-red-500/10 text-red-950 dark:text-red-100 font-semibold ring-1 ring-red-500/30'
          letterBubbleClass = 'bg-red-600 text-white font-bold'
          badge = (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-600 text-white shadow-xs">
              <XIcon className="size-3.5 shrink-0" /> Your Answer (Incorrect)
            </span>
          )
        } else if (!isStudentSelected && isCorrectChoice) {
          containerClass =
            'border-emerald-500/60 bg-emerald-500/5 text-emerald-950 dark:text-emerald-200'
          letterBubbleClass = 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/40'
          badge = (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              <CheckIcon className="size-3.5 shrink-0" /> Correct Solution
            </span>
          )
        }

        return (
          <div
            key={optIdx}
            className={`py-2.5 px-3.5 sm:py-3 sm:px-4 rounded-xl border flex flex-col sm:flex-row justify-between sm:items-center gap-2 transition-all ${containerClass}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`size-6 sm:size-7 rounded-md flex items-center justify-center text-xs uppercase tracking-wider shrink-0 ${letterBubbleClass}`}
              >
                {String.fromCharCode(65 + optIdx)}
              </div>
              <div className="text-xs sm:text-sm leading-relaxed break-words">{opt}</div>
            </div>
            {badge && <div className="shrink-0 pl-9 sm:pl-0 self-start sm:self-center">{badge}</div>}
          </div>
        )
      })}
    </div>
  )
}
