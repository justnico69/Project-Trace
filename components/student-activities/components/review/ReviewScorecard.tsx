'use client'

import React from 'react'
import { AwardIcon, ClockIcon, CheckCircle2Icon, AlertTriangleIcon } from 'lucide-react'
import { format } from 'date-fns'

function formatDuration(seconds?: number | null): string {
  if (seconds === undefined || seconds === null || seconds < 0) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m}m ${s}s`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

interface ReviewScorecardProps {
  score: number | null
  rawScore: number
  totalMaxScore: number
  submittedAt: string | null
  timeTaken?: number | null
  violationCount: number
  latePenalty?: number
  unpenalizedScore?: number
  penaltyPoints?: number
}

export function ReviewScorecard({
  score,
  rawScore,
  totalMaxScore,
  submittedAt,
  timeTaken,
  violationCount,
  latePenalty,
  unpenalizedScore,
  penaltyPoints,
}: ReviewScorecardProps) {
  const percentage = Math.round(score ?? 0)
  const isPassing = percentage >= 60
  const hasPenalty = (penaltyPoints ?? 0) > 0

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-muted/20 border border-border/60 rounded-xl p-3.5 sm:p-4">
      {/* 1. Final Score Card */}
      <div className="flex items-center gap-3 sm:border-r border-border/50 sm:pr-3">
        <div
          className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
            isPassing
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
          }`}
        >
          <AwardIcon className="size-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
            Final Score
          </span>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
              {rawScore}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              / {totalMaxScore} pts
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                isPassing
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
              }`}
            >
              {percentage}%
            </span>
          </div>
          {hasPenalty && (
            <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400 block mt-0.5">
              -{latePenalty}% Late Penalty: -{penaltyPoints} pts (Raw: {unpenalizedScore}/{totalMaxScore})
            </span>
          )}
        </div>
      </div>

      {/* 2. Submission Date & Time */}
      <div className="flex items-center gap-3 sm:border-r border-border/50 sm:px-3">
        <div className="size-10 rounded-xl bg-muted/60 text-muted-foreground flex items-center justify-center shrink-0">
          <ClockIcon className="size-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
            Date & Duration
          </span>
          <div className="text-xs sm:text-sm font-bold text-foreground truncate">
            {submittedAt ? format(new Date(submittedAt), 'MMM d, yyyy') : '—'}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium flex items-center gap-1.5 flex-wrap">
            <span>{submittedAt ? format(new Date(submittedAt), 'h:mm a') : ''}</span>
            {timeTaken !== undefined && timeTaken !== null && formatDuration(timeTaken) && (
              <>
                <span>•</span>
                <span className="font-semibold text-foreground bg-muted/80 px-1 rounded text-[10px]">
                  {formatDuration(timeTaken)} taken
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Security / Focus Status */}
      <div className="flex items-center gap-3 sm:pl-3">
        <div
          className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
            violationCount >= 3
              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              : violationCount > 0
              ? 'bg-amber-500/10 text-amber-600'
              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {violationCount >= 3 ? (
            <AlertTriangleIcon className="size-5" />
          ) : (
            <CheckCircle2Icon className="size-5" />
          )}
        </div>
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
            Security Status
          </span>
          <div className="text-xs sm:text-sm font-bold text-foreground">
            {violationCount === 0
              ? 'Verified Clean'
              : violationCount >= 3
              ? 'Under Review'
              : 'Recorded with Warnings'}
          </div>
          <div className="text-[11px] text-muted-foreground font-medium">
            {violationCount === 0
              ? '0 Focus Exits'
              : `${violationCount} Focus Exit${violationCount > 1 ? 's' : ''}`}
          </div>
        </div>
      </div>
    </div>
  )
}
