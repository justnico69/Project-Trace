import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Settings2Icon, PlusIcon, CalculatorIcon, AlertTriangleIcon } from 'lucide-react'

interface GradebookHeaderProps {
  isSettingsValid: boolean
  midtermSum: number
  finalSum: number
  overallSum: number
  onOpenSettings: () => void
  onOpenTutorial: () => void
  onOpenAddColumn: () => void
}

export function GradebookHeader({
  isSettingsValid,
  midtermSum,
  finalSum,
  overallSum,
  onOpenSettings,
  onOpenTutorial,
  onOpenAddColumn
}: GradebookHeaderProps) {
  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 bg-muted/20 p-4 rounded-xl border border-border/50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg">
            <CalculatorIcon className="size-5 text-emerald-600 dark:text-emerald-500" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Grade Calculation Active</h3>
            <p className="text-xs text-muted-foreground">Midterm Grade {overallSum - 50}% + Final Period {50}%</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onOpenTutorial}>
             Help & Policies
          </Button>
          <Button variant="outline" size="sm" onClick={onOpenSettings} className="gap-2 border-primary/20 hover:bg-primary/5">
            <Settings2Icon className="size-4" /> Default Settings
          </Button>
          <Button size="sm" onClick={onOpenAddColumn} className="gap-2">
            <PlusIcon className="size-4" /> Add Custom Column
          </Button>
        </div>
      </div>

      {!isSettingsValid && (
        <div className="mb-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/50 p-4 rounded-xl flex gap-3 text-yellow-800 dark:text-yellow-200 text-sm">
          <AlertTriangleIcon className="size-5 shrink-0" />
          <div>
            <strong>Grading weights are currently unbalanced</strong>
            <p className="mt-1 opacity-80 text-xs">
              Weights must equal exactly 100% per period. 
              Midterm weights total <strong>{midtermSum}%</strong>. 
              Final weights total <strong>{finalSum}%</strong>. 
              Please adjust column weights or default settings.
            </p>
          </div>
        </div>
      )}
    </>
  )
}
