'use client'

import React from 'react'
import { BugIcon, CheckIcon, CodeIcon } from 'lucide-react'

interface ReviewDebugViewerProps {
  studentAnswer: any
  correctedCode: string | null
  buggyCode: string | null
  isCorrect: boolean
}

export function ReviewDebugViewer({
  studentAnswer,
  correctedCode,
  buggyCode,
  isCorrect,
}: ReviewDebugViewerProps) {
  const studentText = typeof studentAnswer === 'string' ? studentAnswer : ''

  return (
    <div className="space-y-4 pt-2">
      {/* Optional Buggy Code Reference if exists */}
      {buggyCode && (
        <div className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
            <BugIcon className="size-3.5" /> Original Buggy Code
          </span>
          <div className="rounded-xl border border-amber-500/30 bg-zinc-950 text-zinc-300 p-4 font-mono text-xs sm:text-sm overflow-x-auto leading-relaxed shadow-inner">
            <pre className="whitespace-pre-wrap">{buggyCode}</pre>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Student Solution */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CodeIcon className="size-4" /> Your Submitted Fix
            </span>
            <span
              className={`text-xs font-bold ${
                isCorrect
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {isCorrect ? 'Correct Fix ✓' : 'Incorrect Fix ✗'}
            </span>
          </div>
          <div className="rounded-xl border border-border/80 bg-zinc-950 text-zinc-100 p-4 font-mono text-xs sm:text-sm overflow-x-auto min-h-[140px] leading-relaxed shadow-inner">
            {studentText.trim() ? (
              <pre className="whitespace-pre-wrap">{studentText}</pre>
            ) : (
              <div className="text-zinc-500 italic p-4 text-center">No code submitted.</div>
            )}
          </div>
        </div>

        {/* Expected Solution */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckIcon className="size-4" /> Expected Solution
            </span>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-zinc-950 text-emerald-300 p-4 font-mono text-xs sm:text-sm overflow-x-auto min-h-[140px] leading-relaxed shadow-inner">
            {correctedCode ? (
              <pre className="whitespace-pre-wrap">{correctedCode}</pre>
            ) : (
              <div className="text-zinc-500 italic p-4 text-center">No expected solution specified.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
