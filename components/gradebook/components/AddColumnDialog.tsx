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

interface AddColumnDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  newColName: string
  setNewColName: (val: string) => void
  newColMaxScore: number
  setNewColMaxScore: (val: number) => void
  newColWeight: number
  setNewColWeight: (val: number) => void
  newColPeriod: 'MIDTERM' | 'FINAL'
  setNewColPeriod: (val: 'MIDTERM' | 'FINAL') => void
  onAdd: () => void
  isAdding: boolean
}

export function AddColumnDialog({
  open,
  onOpenChange,
  newColName,
  setNewColName,
  newColMaxScore,
  setNewColMaxScore,
  newColWeight,
  setNewColWeight,
  newColPeriod,
  setNewColPeriod,
  onAdd,
  isAdding
}: AddColumnDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Custom Column</DialogTitle>
          <DialogDescription>
            Create a custom grading column (e.g. Major Exam, Project) that counts toward the final grade.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Column Name</label>
            <Input 
              placeholder="e.g. Midterm Exam" 
              value={newColName} 
              onChange={e => setNewColName(e.target.value)} 
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Max Score</label>
              <Input 
                type="number" 
                value={newColMaxScore} 
                onChange={e => setNewColMaxScore(Number(e.target.value))} 
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Weight (%)</label>
              <Input 
                type="number" 
                value={newColWeight} 
                onChange={e => setNewColWeight(Number(e.target.value))} 
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Grading Period</label>
            <select 
              className="w-full border rounded-md p-2 text-sm"
              value={newColPeriod}
              onChange={e => setNewColPeriod(e.target.value as 'MIDTERM' | 'FINAL')}
            >
              <option value="MIDTERM">Midterm</option>
              <option value="FINAL">Final</option>
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onAdd} disabled={isAdding}>
            {isAdding ? 'Adding...' : 'Add Column'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
