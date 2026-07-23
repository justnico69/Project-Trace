import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Settings2Icon, SaveIcon } from 'lucide-react'

interface GradebookSettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: any
  onSettingsChange: (field: string, value: string) => void
  onSave: () => void
  isSaving: boolean
  isSettingsValid: boolean
  midtermSum: number
  finalSum: number
  overallSum: number
}

export function GradebookSettingsDialog({
  open,
  onOpenChange,
  settings,
  onSettingsChange,
  onSave,
  isSaving,
  isSettingsValid,
  midtermSum,
  finalSum,
  overallSum
}: GradebookSettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Settings2Icon className="size-6 text-primary" />
            Gradebook Settings
          </DialogTitle>
          <DialogDescription>
            Configure weight percentages for this section&apos;s grade calculation. Weights must total 100% per period and overall.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-8 py-4">
          <div className="space-y-4">
            <h4 className="font-semibold text-sm border-b pb-2 uppercase tracking-wider text-muted-foreground flex justify-between">
              <span>Midterm Period</span>
              <span className={Math.abs(midtermSum - 100) < 0.1 ? 'text-emerald-500' : 'text-rose-500'}>
                {midtermSum}%
              </span>
            </h4>
            <div className="space-y-2">
              <label className="text-sm font-medium">Quizzes Weight (%)</label>
              <Input
                type="number"
                value={settings.midtermQuizzesWeight}
                onChange={(e) => onSettingsChange('midtermQuizzesWeight', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Attendance Weight (%)</label>
              <Input
                type="number"
                value={settings.midtermAttendanceWeight}
                onChange={(e) => onSettingsChange('midtermAttendanceWeight', e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground italic">
              Note: Custom midterm columns will automatically add to this total based on their individual weights.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold text-sm border-b pb-2 uppercase tracking-wider text-muted-foreground flex justify-between">
              <span>Final Period</span>
              <span className={Math.abs(finalSum - 100) < 0.1 ? 'text-emerald-500' : 'text-rose-500'}>
                {finalSum}%
              </span>
            </h4>
            <div className="space-y-2">
              <label className="text-sm font-medium">Quizzes Weight (%)</label>
              <Input
                type="number"
                value={settings.finalQuizzesWeight}
                onChange={(e) => onSettingsChange('finalQuizzesWeight', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Attendance Weight (%)</label>
              <Input
                type="number"
                value={settings.finalAttendanceWeight}
                onChange={(e) => onSettingsChange('finalAttendanceWeight', e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground italic">
              Note: Custom final columns will automatically add to this total based on their individual weights.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t space-y-4">
          <h4 className="font-semibold text-sm border-b pb-2 uppercase tracking-wider text-muted-foreground flex justify-between">
            <span>Overall Final Grade</span>
            <span className={Math.abs(overallSum - 100) < 0.1 ? 'text-emerald-500' : 'text-rose-500'}>
              {overallSum}%
            </span>
          </h4>
          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-sm font-medium">Midterm Contribution (%)</label>
              <Input
                type="number"
                value={settings.midtermContributionWeight}
                onChange={(e) => onSettingsChange('midtermContributionWeight', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Final Contribution (%)</label>
              <Input
                type="number"
                value={settings.finalContributionWeight}
                onChange={(e) => onSettingsChange('finalContributionWeight', e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="mt-6 border-t pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={isSaving || !isSettingsValid} className="gap-2">
            <SaveIcon className="size-4" />
            {isSaving ? 'Saving...' : 'Save Settings'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
