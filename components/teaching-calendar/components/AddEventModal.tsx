import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'

interface AddEventModalProps {
  sections: any[]
  newEventTitle: string
  setNewEventTitle: (val: string) => void
  newEventSection: string
  setNewEventSection: (val: string) => void
  newEventStartTime: string
  setNewEventStartTime: (val: string) => void
  newEventEndTime: string
  setNewEventEndTime: (val: string) => void
  newEventDate: string
  setNewEventDate: (val: string) => void
  isRepeatWeekly: boolean
  setIsRepeatWeekly: (val: boolean) => void
  repeatUntilDate: string
  setRepeatUntilDate: (val: string) => void
  onSave: () => void
  onCancel: () => void
  isCreating: boolean
}

export function AddEventModal({
  sections,
  newEventTitle,
  setNewEventTitle,
  newEventSection,
  setNewEventSection,
  newEventStartTime,
  setNewEventStartTime,
  newEventEndTime,
  setNewEventEndTime,
  newEventDate,
  setNewEventDate,
  isRepeatWeekly,
  setIsRepeatWeekly,
  repeatUntilDate,
  setRepeatUntilDate,
  onSave,
  onCancel,
  isCreating
}: AddEventModalProps) {
  return (
    <div className="p-4 rounded-xl bg-card border shadow-sm flex flex-col gap-3">
      <Input 
        placeholder="SCHEDULE CLASS FOR SECTION" 
        value={newEventTitle} 
        onChange={e => setNewEventTitle(e.target.value)}
        autoFocus
      />
      <Select value={newEventSection} onValueChange={(val) => setNewEventSection(val || 'none')}>
        <SelectTrigger className="w-full">
          <span className="truncate">
            {newEventSection === 'none'
              ? 'Sections Available'
              : (sections.find(s => s.id === newEventSection)
                  ? `${sections.find(s => s.id === newEventSection)?.course?.title} - ${sections.find(s => s.id === newEventSection)?.name}`
                  : 'Select a section...')}
          </span>
        </SelectTrigger>
        <SelectContent 
          alignItemWithTrigger={false} 
          side="bottom" 
          align="end" 
          className="w-auto min-w-[var(--anchor-width)] max-w-md"
        >
          <SelectItem value="none">Sections Available</SelectItem>
          {sections.map(s => (
            <SelectItem key={s.id} value={s.id}>{s.course.title} - {s.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      <div className="flex gap-2">
        <div className="flex-1 flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">Start Time</Label>
          <Input 
            type="time" 
            value={newEventStartTime} 
            onChange={e => setNewEventStartTime(e.target.value)}
          />
        </div>
        <div className="flex-1 flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">End Time</Label>
          <Input 
            type="time" 
            value={newEventEndTime} 
            onChange={e => setNewEventEndTime(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5 mt-1">
        <Label className="text-xs text-muted-foreground">Date (Start)</Label>
        <Input 
          type="date"
          value={newEventDate}
          onChange={e => setNewEventDate(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-2 mt-1">
        <Checkbox 
          id="repeatWeekly" 
          checked={isRepeatWeekly} 
          onCheckedChange={(c) => setIsRepeatWeekly(c === true)} 
        />
        <Label htmlFor="repeatWeekly" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
          Repeat Weekly
        </Label>
      </div>

      {isRepeatWeekly && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-muted-foreground">Repeat Until</Label>
          <Input 
            type="date"
            value={repeatUntilDate}
            onChange={e => setRepeatUntilDate(e.target.value)}
          />
        </div>
      )}

      <div className="flex gap-2 pt-1 w-full">
        <Button 
          size="sm" 
          className="flex-1"
          onClick={onSave}
          disabled={!newEventTitle || isCreating || (isRepeatWeekly && !repeatUntilDate)}
        >
          Save
        </Button>
        <Button 
          size="sm" 
          variant="ghost" 
          className="flex-1"
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </div>
  )
}
