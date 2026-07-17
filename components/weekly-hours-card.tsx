'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { TrendingUpIcon, PencilIcon, AwardIcon } from 'lucide-react'
import { getWeeklyHoursAction, updateWeeklyGoalAction } from '@/app/actions/instructor'

export function WeeklyHoursCard() {
  const [weeklyData, setWeeklyData] = React.useState<{ totalHours: number; goal: number; weekStart: string; weekEnd: string } | null>(null)
  const [editingGoal, setEditingGoal] = React.useState(false)
  const [goalInput, setGoalInput] = React.useState('')
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    async function loadWeeklyHours() {
      setLoading(true)
      const res = await getWeeklyHoursAction({})
      if (res.success && res.data) {
        setWeeklyData(res.data)
      } else if (!res.success) {
        toast.error(res.error || 'Failed to load weekly hours')
        console.error('Failed to load weekly hours:', res.error)
      }
      setLoading(false)
    }
    loadWeeklyHours()
  }, [])

  async function handleUpdateGoal() {
    const val = parseFloat(goalInput)
    if (!val || val < 1 || val > 168) {
      toast.error('Goal must be between 1 and 168 hours')
      return
    }
    const res = await updateWeeklyGoalAction({ goal: val })
    if (res.success) {
      setWeeklyData(prev => prev ? { ...prev, goal: val } : null)
      toast.success('Weekly goal updated!')
      setEditingGoal(false)
    } else {
      toast.error('Failed to update goal')
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-indigo-100/50 bg-gradient-to-br from-indigo-50/10 to-purple-50/10 p-6 animate-pulse dark:border-indigo-900/20">
        <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
        <div className="h-10 w-32 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded" />
      </div>
    )
  }

  if (!weeklyData) return null

  const completionPercent = Math.round((weeklyData.totalHours / weeklyData.goal) * 100)
  const isGoalMet = weeklyData.totalHours >= weeklyData.goal

  return (
    <div className="relative overflow-hidden rounded-2xl border border-indigo-100/85 bg-gradient-to-br from-indigo-50/40 via-white to-purple-50/40 p-6 shadow-xs transition-all duration-300 hover:shadow-md dark:border-indigo-900/50 dark:from-indigo-950/20 dark:via-slate-900/60 dark:to-purple-950/20">
      {/* Dynamic Glowing accents */}
      <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -left-20 -bottom-20 h-40 w-40 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
      
      <div className="relative flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-2 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400">
            <TrendingUpIcon className="size-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg tracking-tight text-slate-900 dark:text-slate-100">Weekly Teaching Hours</h3>
            <p className="text-xs text-muted-foreground">Accumulated across all class sessions this week</p>
          </div>
        </div>
        
        {isGoalMet ? (
          <Badge className="bg-emerald-600 hover:bg-emerald-600 border border-emerald-500/20 flex gap-1 items-center">
            <AwardIcon className="size-3.5" /> Target Met!
          </Badge>
        ) : (
          <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 border border-indigo-100/50 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900/50">
            Contract Progress
          </Badge>
        )}
      </div>

      <div className="relative space-y-4">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="text-5xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-purple-400">
              {weeklyData.totalHours}
            </span>
            <span className="text-xl text-muted-foreground font-semibold">/ {weeklyData.goal} hrs</span>
          </div>
          
          <div>
            {!editingGoal ? (
              <button 
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center gap-1 transition-colors"
                onClick={() => { setEditingGoal(true); setGoalInput(String(weeklyData.goal)) }}
              >
                <PencilIcon className="size-3.5" /> Edit target goal
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 p-1.5 rounded-lg border">
                <input 
                  type="number" 
                  className="h-8 w-16 rounded border bg-background px-2 text-sm text-right font-medium"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  min={1} max={168}
                  autoFocus
                />
                <span className="text-xs text-muted-foreground font-medium">hrs</span>
                <Button size="sm" className="h-8 px-3 bg-indigo-600 hover:bg-indigo-700 text-white" onClick={handleUpdateGoal}>Save</Button>
                <Button size="sm" variant="ghost" className="h-8 px-2 text-xs" onClick={() => setEditingGoal(false)}>✕</Button>
              </div>
            )}
          </div>
        </div>

        {/* Rich Progress Bar */}
        <div className="relative w-full h-4 rounded-full bg-slate-100 dark:bg-slate-800 shadow-inner overflow-hidden">
          <div 
            className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r transition-all duration-700 ease-out shadow-xs ${
              isGoalMet 
                ? 'from-emerald-500 via-teal-500 to-indigo-500'
                : completionPercent >= 60
                  ? 'from-indigo-500 via-purple-500 to-pink-500'
                  : completionPercent >= 30
                    ? 'from-amber-500 to-orange-500'
                    : 'from-red-500 to-rose-500'
            }`}
            style={{ width: `${Math.min(100, completionPercent)}%` }}
          />
        </div>

        <div className="flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span className={`flex items-center gap-1 ${
            isGoalMet 
              ? 'text-emerald-600 dark:text-emerald-400' 
              : completionPercent >= 60 
                ? 'text-indigo-600 dark:text-indigo-400' 
                : completionPercent >= 30 
                  ? 'text-amber-600 dark:text-amber-500' 
                  : 'text-red-600 dark:text-red-400'
          }`}>
            {completionPercent}% completed
          </span>
          <span>
            Current Week: {new Date(weeklyData.weekStart).toLocaleDateString([], { month: 'short', day: 'numeric' })} – {new Date(weeklyData.weekEnd).toLocaleDateString([], { month: 'short', day: 'numeric' })}
          </span>
        </div>
      </div>
    </div>
  )
}
