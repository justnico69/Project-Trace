import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { PlusIcon, UploadIcon } from 'lucide-react'
import { QuestionType, Question } from '../../template-manager'
import { QuestionListEditor } from './QuestionListEditor'
import { GroupSubmissionSettings } from './GroupSubmissionSettings'

const PART_LABELS: Record<QuestionType, string> = {
  MCQ: 'Multiple Choice',
  PARSON: "Parson's Problem",
  DEBUG: 'Debugging',
  ESSAY: 'Essay',
  EXTERNAL_LINK: 'Document / Link',
}

interface TemplateEditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editId: string | null
  title: string
  setTitle: (t: string) => void
  week: number | ''
  setWeek: (w: number | '') => void
  category: string
  setCategory: (c: string) => void
  isSecure: boolean
  setIsSecure: (s: boolean) => void
  allowGroupSubmission: boolean
  setAllowGroupSubmission: (v: boolean) => void
  maxGroupSize: number
  setMaxGroupSize: (v: number) => void
  description: string
  setDescription: (d: string) => void
  flashcard: string
  setFlashcard: (f: string) => void
  enabledParts: QuestionType[]
  enablePart: (type: QuestionType) => void
  disablePart: (type: QuestionType) => void
  activeTab: QuestionType
  setActiveTab: (tab: QuestionType) => void
  questions: Question[]
  addQuestion: (type: QuestionType) => void
  removeQuestion: (id: string) => void
  updateQuestion: (id: string, field: string, value: any) => void
  updateOption: (id: string, optIndex: number, value: string) => void
  importOpen: boolean
  setImportOpen: (open: boolean) => void
  jsonString: string
  setJsonString: (str: string) => void
  onImportJson: () => void
  timingMode: 'none' | 'per_type' | 'per_question' | 'entire_quiz'
  setTimingMode: (mode: 'none' | 'per_type' | 'per_question' | 'entire_quiz') => void
  typeTimers: Record<string, number>
  setTypeTimers: React.Dispatch<React.SetStateAction<Record<string, number>>>
  onSave: () => void
  isSaving: boolean
}

export function TemplateEditorDialog({
  open,
  onOpenChange,
  editId,
  title,
  setTitle,
  week,
  setWeek,
  category,
  setCategory,
  isSecure,
  setIsSecure,
  allowGroupSubmission,
  setAllowGroupSubmission,
  maxGroupSize,
  setMaxGroupSize,
  description,
  setDescription,
  flashcard,
  setFlashcard,
  enabledParts,
  enablePart,
  disablePart,
  activeTab,
  setActiveTab,
  questions,
  addQuestion,
  removeQuestion,
  updateQuestion,
  updateOption,
  importOpen,
  setImportOpen,
  jsonString,
  setJsonString,
  onImportJson,
  timingMode,
  setTimingMode,
  typeTimers,
  setTypeTimers,
  onSave,
  isSaving
}: TemplateEditorDialogProps) {
  const availablePartsToAdd = (['PARSON', 'DEBUG', 'ESSAY', 'EXTERNAL_LINK'] as QuestionType[]).filter(p => !enabledParts.includes(p))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[98vw] lg:max-w-[1600px] w-full h-[95vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <div className="p-6 pb-4 border-b shrink-0">
          <DialogTitle className="text-2xl">{editId ? 'Edit Class Work Template' : 'Create Class Work Template'}</DialogTitle>
          <DialogDescription>Build a reusable classwork that can be deployed to any section.</DialogDescription>
        </div>
        
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row bg-muted/10">
          {/* Left Sidebar: Title, Description, Add Parts, Import JSON */}
          <div className="w-full lg:w-80 p-4 sm:p-6 border-b lg:border-b-0 lg:border-r bg-card flex flex-col gap-6 shrink-0 max-h-[45vh] lg:max-h-none overflow-y-auto">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Template Title</label>
                <Input placeholder="e.g., Week 1 Quiz" value={title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Week Grouping (Optional)</label>
                <Input 
                  type="number" 
                  placeholder="e.g. 1" 
                  value={week} 
                  onChange={e => setWeek(e.target.value ? parseInt(e.target.value) : '')} 
                />
                <p className="text-xs text-muted-foreground mt-1">Helps group templates on the dashboard</p>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Gradebook Category (Optional)</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="">Choose category...</option>
                  <option value="QUIZ">Normal Quiz</option>
                  <option value="PRELIM">Prelim Exam</option>
                  <option value="MIDTERM">Midterm Exam</option>
                  <option value="FINAL">Final Exam</option>
                  <option value="PERFORMANCE">Performance Task</option>
                  <option value="PIT">Performance Improvement Task (PIT)</option>
                </select>
                <p className="text-xs text-muted-foreground mt-1">Helps map quiz results to the correct gradebook column</p>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Description (Optional)</label>
                <Textarea placeholder="Instructions..." value={description} onChange={e => setDescription(e.target.value)} rows={3} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Preparation Flashcard (Optional)</label>
                <Textarea placeholder="Study notes/instructions shown to students before starting..." value={flashcard} onChange={e => setFlashcard(e.target.value)} rows={4} />
              </div>
            </div>

            {/* Add Optional Parts */}
            {availablePartsToAdd.length > 0 && (
              <div className="border-t pt-6 space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Add Parts</h3>
                {availablePartsToAdd.map(type => (
                  <Button key={type} variant="outline" className="w-full justify-start" onClick={() => enablePart(type)}>
                    <PlusIcon className="size-4 mr-2" /> {PART_LABELS[type]}
                  </Button>
                ))}
              </div>
            )}

            {/* Import JSON */}
            <div className="border-t pt-6">
              <Dialog open={importOpen} onOpenChange={setImportOpen}>
                <DialogTrigger render={<Button variant="secondary" className="w-full justify-start" />}>
                  <UploadIcon className="size-4 mr-2" /> Import JSON
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Import JSON</DialogTitle>
                    <DialogDescription>Paste a valid JSON array of questions. You can include <code>codeSnippet</code> and <code>codeLanguage</code> for MCQ questions.</DialogDescription>
                  </DialogHeader>
                  <Textarea 
                    className="font-mono text-xs h-64" 
                    placeholder={`[
  {
    "type": "MCQ",
    "prompt": "What does this code output?",
    "codeSnippet": "System.out.println(\\"Hello World\\");",
    "codeLanguage": "java",
    "options": ["Hello", "Hello World", "Error", "None"],
    "correctIndex": 1
  }
]`}
                    value={jsonString}
                    onChange={e => setJsonString(e.target.value)}
                  />
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
                    <Button onClick={onImportJson}>Import</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Center Content Area */}
          <QuestionListEditor 
            questions={questions}
            enabledParts={enabledParts}
            activeTab={activeTab}
            timingMode={timingMode}
            setActiveTab={setActiveTab}
            disablePart={disablePart}
            addQuestion={addQuestion}
            removeQuestion={removeQuestion}
            updateQuestion={updateQuestion}
            updateOption={updateOption}
          />

          {/* Right Sidebar: Timer Settings */}
          <div className="w-full lg:w-80 p-6 bg-card flex flex-col gap-6 shrink-0 overflow-y-auto border-l">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Timer Settings</h3>
              <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="timingModeGroup"
                    className="size-4 text-primary"
                    checked={timingMode === 'none'}
                    onChange={() => setTimingMode('none')}
                  />
                  <span className="font-medium">No Timer</span>
                </label>
                <p className="text-xs text-muted-foreground ml-6">Students can take as much time as they need.</p>
              </div>
              
              <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="timingModeGroup"
                    className="size-4 text-primary"
                    checked={timingMode === 'entire_quiz'}
                    onChange={() => {
                      setTimingMode('entire_quiz')
                      setTypeTimers(prev => ({ ...prev, entire_quiz: prev['entire_quiz'] || 5400 }))
                    }}
                  />
                  <span className="font-medium">Entire Quiz / Exam Timer</span>
                </label>
                <p className="text-xs text-muted-foreground ml-6">Set a total continuous time limit for the entire exam from start to finish.</p>
              </div>

              {timingMode === 'entire_quiz' && (
                <div className="space-y-3 pt-3 p-3.5 bg-muted/20 rounded-xl border">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Exam Duration</h4>
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      {Math.floor((typeTimers['entire_quiz'] || 5400) / 3600)}h {Math.floor(((typeTimers['entire_quiz'] || 5400) % 3600) / 60)}m ({Math.floor((typeTimers['entire_quiz'] || 5400) / 60)} mins)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Hours</label>
                      <div className="flex items-center gap-1.5">
                        <Input 
                          type="number" 
                          min={0}
                          max={12}
                          className="h-8 bg-background" 
                          value={Math.floor((typeTimers['entire_quiz'] || 5400) / 3600)} 
                          onChange={e => {
                            const h = Math.max(0, parseInt(e.target.value) || 0)
                            const m = Math.floor(((typeTimers['entire_quiz'] || 5400) % 3600) / 60)
                            const totalSec = Math.max(60, (h * 3600) + (m * 60))
                            setTypeTimers(prev => ({ ...prev, entire_quiz: totalSec }))
                          }}
                        />
                        <span className="text-xs text-muted-foreground font-medium">hr</span>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Minutes</label>
                      <div className="flex items-center gap-1.5">
                        <Input 
                          type="number" 
                          min={0}
                          max={59}
                          className="h-8 bg-background" 
                          value={Math.floor(((typeTimers['entire_quiz'] || 5400) % 3600) / 60)} 
                          onChange={e => {
                            const m = Math.max(0, Math.min(59, parseInt(e.target.value) || 0))
                            const h = Math.floor((typeTimers['entire_quiz'] || 5400) / 3600)
                            const totalSec = Math.max(60, (h * 3600) + (m * 60))
                            setTypeTimers(prev => ({ ...prev, entire_quiz: totalSec }))
                          }}
                        />
                        <span className="text-xs text-muted-foreground font-medium">min</span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      { label: '30m', sec: 1800 },
                      { label: '1 Hour', sec: 3600 },
                      { label: '1h 30m (90m)', sec: 5400 },
                      { label: '2 Hours', sec: 7200 },
                      { label: '3 Hours', sec: 10800 },
                    ].map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setTypeTimers(prev => ({ ...prev, entire_quiz: preset.sec }))}
                        className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                          (typeTimers['entire_quiz'] || 5400) === preset.sec
                            ? 'bg-primary text-primary-foreground border-primary font-medium'
                            : 'bg-background hover:bg-muted text-muted-foreground'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="timingModeGroup"
                    className="size-4 text-primary"
                    checked={timingMode === 'per_type'}
                    onChange={() => setTimingMode('per_type')}
                  />
                  <span className="font-medium">Per Question Type</span>
                </label>
                <p className="text-xs text-muted-foreground ml-6">Set a shared timer for all questions of a specific type.</p>
              </div>

              <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="timingModeGroup"
                    className="size-4 text-primary"
                    checked={timingMode === 'per_question'}
                    onChange={() => setTimingMode('per_question')}
                  />
                  <span className="font-medium">Custom Per Question</span>
                </label>
                <p className="text-xs text-muted-foreground ml-6">Set individual timers on each question directly.</p>
              </div>
              
              {timingMode === 'per_type' && (
                <div className="space-y-3 pt-4 border-t">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase">Type Timers</h4>
                  {enabledParts.map(type => (
                    <div key={type} className="flex justify-between items-center text-sm gap-2">
                      <span className="font-medium">{PART_LABELS[type]}</span>
                      <div className="flex items-center gap-1 w-24">
                        <Input 
                          type="number" 
                          className="h-8 bg-background" 
                          value={Math.floor((typeTimers[type] || 0) / 60)} 
                          onChange={e => {
                            const val = parseInt(e.target.value) || 0
                            const remainder = (typeTimers[type] || 0) % 60
                            setTypeTimers(prev => ({ ...prev, [type]: val * 60 + remainder }))
                          }}
                        />
                        <span className="text-xs text-muted-foreground font-medium">min</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Security Settings */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Security & Environment</h3>
              <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
                <label className="flex items-start gap-2.5 text-sm cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    className="size-4 mt-0.5 rounded border-gray-300 text-primary focus:ring-primary" 
                    checked={isSecure} 
                    onChange={e => setIsSecure(e.target.checked)} 
                  />
                  <div className="space-y-0.5">
                    <span className="font-medium text-foreground block">Enforce Secure Exam Protocols</span>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Monitors tab-swapping, fullscreen mode, and disables copy/paste. 
                      <strong className="block text-amber-600 dark:text-amber-400 mt-1">Uncheck this if students need to leave the browser to use external IDEs or submit Google Doc links.</strong>
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Group Submission Settings */}
            <GroupSubmissionSettings
              allowGroupSubmission={allowGroupSubmission}
              setAllowGroupSubmission={setAllowGroupSubmission}
              maxGroupSize={maxGroupSize}
              setMaxGroupSize={setMaxGroupSize}
              questions={questions}
            />
          </div>
        </div>

        <DialogFooter className="p-6 bg-card border-t shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onSave} disabled={isSaving || !title || questions.length === 0}>
            {isSaving ? 'Saving...' : (editId ? 'Update Template' : 'Save Template')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
