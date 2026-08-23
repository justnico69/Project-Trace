'use client'

import React from 'react'
import { CodeIcon, CheckIcon, XIcon } from 'lucide-react'

interface ReviewParsonsViewerProps {
  studentAnswer: any
  correctCode: string | null
  isCorrect: boolean
}

export function ReviewParsonsViewer({
  studentAnswer,
  correctCode,
  isCorrect,
}: ReviewParsonsViewerProps) {
  const studentLines: string[] = Array.isArray(studentAnswer)
    ? studentAnswer
    : typeof studentAnswer === 'string' && studentAnswer.trim()
    ? studentAnswer.split('\n')
    : []

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
      {/* Student Arranged Code */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CodeIcon className="size-4" /> Your Code Arrangement
          </span>
          {isCorrect ? (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckIcon className="size-3.5" /> Exact Match
            </span>
          ) : (
            <span className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-1">
              <XIcon className="size-3.5" /> Order/Indentation Mismatch
            </span>
          )}
        </div>
        <div className="rounded-xl border border-border/80 bg-zinc-950 text-zinc-100 p-4 font-mono text-xs sm:text-sm overflow-x-auto min-h-[140px] leading-relaxed shadow-inner">
          {studentLines.length > 0 ? (
            studentLines.map((line, idx) => (
              <div key={idx} className="flex gap-3 hover:bg-zinc-900/60 px-1 py-0.5 rounded">
                <span className="text-zinc-500 select-none text-[11px] w-6 text-right font-mono">
                  {idx + 1}
                </span>
                <span className="whitespace-pre flex-1 text-zinc-200">{line}</span>
              </div>
            ))
          ) : (
            <div className="text-zinc-500 italic p-4 text-center">No code submitted.</div>
          )}
        </div>
      </div>

      {/* Correct Solution */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckIcon className="size-4" /> Expected Solution
          </span>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-zinc-950 text-emerald-300 p-4 font-mono text-xs sm:text-sm overflow-x-auto min-h-[140px] leading-relaxed shadow-inner">
          {correctCode ? (
            correctCode.split('\n').map((line, idx) => (
              <div key={idx} className="flex gap-3 hover:bg-emerald-950/20 px-1 py-0.5 rounded">
                <span className="text-emerald-700 dark:text-emerald-600 select-none text-[11px] w-6 text-right font-mono">
                  {idx + 1}
                </span>
                <span className="whitespace-pre flex-1 text-emerald-200">{line}</span>
              </div>
            ))
          ) : (
            <div className="text-zinc-500 italic p-4 text-center">No solution provided.</div>
          )}
        </div>
      </div>
    </div>
  )
}
