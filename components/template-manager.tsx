'use client'

import * as React from 'react'
import { toast } from 'sonner'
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
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { TrashIcon, PlusIcon, FileCodeIcon, UploadIcon, XIcon, Edit2Icon } from 'lucide-react'
import { createQuizTemplateAction, deleteQuizTemplateAction, updateQuizTemplateAction, getQuizTemplateByIdAction } from '@/app/actions/templates'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

export type QuestionType = 'MCQ' | 'PARSON' | 'DEBUG' | 'ESSAY'

export interface Question {
  id: string
  type: QuestionType
  prompt: string
  duration?: number
  options?: string[]
  correctIndex?: number
  correctCode?: string
  buggyCode?: string
  correctedCode?: string
  errorOutput?: string
  errorLine?: number
  maxScore?: number
}

export interface Template {
  id: string
  title: string
  description?: string
  flashcard?: string
  week?: number | null
  timingMode?: 'none' | 'per_type' | 'per_question'
  typeTimers?: Record<string, number>
  questions?: Question[]
}

const PART_LABELS: Record<QuestionType, string> = {
  MCQ: 'Multiple Choice',
  PARSON: "Parson's Problem",
  DEBUG: 'Debugging',
  ESSAY: 'Essay',
}

interface TemplateManagerProps {
  templates: Template[]
  currentPage?: number
  totalPages?: number
}

export function TemplateManager({ templates, currentPage = 1, totalPages = 1 }: TemplateManagerProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [createOpen, setCreateOpen] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)

  // JSON Import State
  const [importOpen, setImportOpen] = React.useState(false)
  const [jsonString, setJsonString] = React.useState('')

  // Builder State
  const [editId, setEditId] = React.useState<string | null>(null)
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [flashcard, setFlashcard] = React.useState('')
  const [week, setWeek] = React.useState<number | ''>('')
  const [timingMode, setTimingMode] = React.useState<'none' | 'per_type' | 'per_question'>('none')
  const [typeTimers, setTypeTimers] = React.useState<Record<string, number>>({
    MCQ: 180,
    PARSON: 300,
    DEBUG: 600,
    ESSAY: 600,
  })
  const [category, setCategory] = React.useState('')
  const [questions, setQuestions] = React.useState<Question[]>([])

  // Enabled parts — MCQ is always enabled by default
  const [enabledParts, setEnabledParts] = React.useState<QuestionType[]>(['MCQ'])
  const [activeTab, setActiveTab] = React.useState<QuestionType>('MCQ')

  const availablePartsToAdd = (['PARSON', 'DEBUG', 'ESSAY'] as QuestionType[]).filter(p => !enabledParts.includes(p))

  function enablePart(type: QuestionType) {
    setEnabledParts(prev => [...prev, type])
    setActiveTab(type)
  }

  function disablePart(type: QuestionType) {
    if (type === 'MCQ') return // MCQ always stays
    // Remove questions of this type
    setQuestions(prev => prev.filter(q => q.type !== type))
    setEnabledParts(prev => prev.filter(p => p !== type))
    setActiveTab(enabledParts[0] || 'MCQ')
  }

  function handleImportJson() {
    try {
      const parsed = JSON.parse(jsonString)
      if (!Array.isArray(parsed)) throw new Error('Root must be an array of questions')
      
      // Auto-enable parts for imported question types
      const importedTypes = new Set(parsed.map((q: Question) => q.type))
      importedTypes.forEach(t => {
        if (!enabledParts.includes(t as QuestionType)) {
          setEnabledParts(prev => [...prev, t as QuestionType])
        }
      })

      const mapped = parsed.map((q: Question) => {
        const item = { ...q, id: q.id || crypto.randomUUID(), duration: q.duration || 60 }
        if (q.type === 'DEBUG') {
          if (q.correctCode !== undefined && q.correctedCode === undefined) {
            item.correctedCode = q.correctCode
          }
          if (q.correctedCode !== undefined && q.correctCode === undefined) {
            item.correctCode = q.correctedCode
          }
        }
        return item
      })

      setQuestions(prev => [...prev, ...mapped])
      toast.success('Successfully imported questions!')
      setImportOpen(false)
      setJsonString('')
    } catch (e: unknown) {
      toast.error('Invalid JSON format: ' + (e instanceof Error ? e.message : String(e)))
    }
  }

  function addQuestion(type: QuestionType) {
    const baseQ = { id: crypto.randomUUID(), type, prompt: '', duration: 60 }
    
    let specificFields: Partial<Question> = {}
    if (type === 'MCQ') {
      specificFields = { options: ['', '', '', ''], correctIndex: 0 }
    } else if (type === 'PARSON') {
      specificFields = { correctCode: '' }
    } else if (type === 'DEBUG') {
      specificFields = { buggyCode: '', correctedCode: '', errorOutput: '', errorLine: 1 }
    } else if (type === 'ESSAY') {
      specificFields = { maxScore: 10 }
    }

    setQuestions([...questions, { ...baseQ, ...specificFields } as Question])
  }

  function updateQuestion<K extends keyof Question>(id: string, field: K, value: Question[K]) {
    setQuestions(questions.map(q => q.id === id ? { ...q, [field]: value } : q))
  }

  function updateOption(id: string, optIndex: number, value: string) {
    setQuestions(questions.map(q => {
      if (q.id === id) {
        const newOpts = [...(q.options || [])]
        newOpts[optIndex] = value
        return { ...q, options: newOpts }
      }
      return q
    }))
  }

  function removeQuestion(id: string) {
    setQuestions(questions.filter(q => q.id !== id))
  }

  function resetBuilder() {
    setEditId(null)
    setTitle('')
    setDescription('')
    setFlashcard('')
    setWeek('')
    setTimingMode('none')
    setTypeTimers({ MCQ: 180, PARSON: 300, DEBUG: 600, ESSAY: 600 })
    setCategory('')
    setQuestions([])
    setEnabledParts(['MCQ'])
    setActiveTab('MCQ')
  }

  const [isFetchingTemplate, setIsFetchingTemplate] = React.useState(false)

  async function openEdit(t: Template) {
    try {
      setIsFetchingTemplate(true)
      const res = await getQuizTemplateByIdAction({ templateId: t.id })

      if (!res.success) {
        toast.error(res.error || 'Failed to load template')
        return
      }

      const fullTemplate = res.data
      
      setEditId(fullTemplate.id)
      setTitle(fullTemplate.title)
      setDescription(fullTemplate.description || '')
      setFlashcard(fullTemplate.flashcard || '')
      setWeek(fullTemplate.week ?? '')
      setTimingMode((fullTemplate.timingMode || 'none') as any)
      setTypeTimers((fullTemplate.typeTimers || { MCQ: 180, PARSON: 300, DEBUG: 600, ESSAY: 600 }) as any)
      setCategory((fullTemplate as any).category || '')
      setQuestions((fullTemplate.questions as any) || [])

      // Figure out which parts to enable
      const types = new Set<QuestionType>(((fullTemplate.questions as any) || []).map((q: Question) => q.type))
      types.add('MCQ') // always include MCQ
      const enabled = Array.from(types)
      setEnabledParts(enabled)
      setActiveTab(enabled[0])
      
      setCreateOpen(true)
    } catch (e: any) {
      toast.error('Failed to load template details')
    } finally {
      setIsFetchingTemplate(false)
    }
  }

  async function handleSave() {
    if (!title || questions.length === 0) {
      toast.error('Title and at least one question are required.')
      return
    }

    for (const q of questions) {
      if (!q.prompt && q.type !== 'DEBUG') {
        toast.error('Questions must have a prompt.')
        return
      }
      if (q.type === 'MCQ' && (!q.options || q.options.some((opt: string) => !opt))) {
        toast.error('All multiple choice options must be filled.')
        return
      }
      if (q.type === 'PARSON' && !q.correctCode) {
        toast.error("Parson's problem requires correct code.")
        return
      }
      if (q.type === 'DEBUG' && (!q.buggyCode || !q.correctedCode)) {
        toast.error('Debugging problem requires buggy and corrected code.')
        return
      }
    }

    setIsSaving(true)
    let res;
    const weekValue = week === '' ? null : week
    if (editId) {
      res = await updateQuizTemplateAction({ templateId: editId, title, description, flashcard, week: weekValue, timingMode, typeTimers, category: category || null, questions })
    } else {
      res = await createQuizTemplateAction({ title, description, flashcard, week: weekValue, timingMode, typeTimers, category: category || null, questions })
    }

    if (res.success) {
      toast.success(editId ? 'Template updated successfully!' : 'Template created successfully!')
      setCreateOpen(false)
      resetBuilder()
      setIsSaving(false)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to save template')
      setIsSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Are you sure you want to delete this template?')) return
    const res = await deleteQuizTemplateAction({ templateId: id })
    if (res.success) {
      toast.success('Template deleted')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete template')
    }
  }

  const questionsForActiveTab = questions.filter(q => q.type === activeTab)

  const groupedTemplates = React.useMemo(() => {
    const groups: Record<string, Template[]> = {}
    const others: Template[] = []
    
    templates.forEach(t => {
      // First check the explicit week field, fallback to parsing title if not set (for old data)
      let weekNum: number | null | undefined = t.week
      if (weekNum == null) {
        const match = t.title.match(/Week\s*(\d+)/i)
        if (match) weekNum = parseInt(match[1])
      }

      if (weekNum != null) {
        const key = `Week ${weekNum}`
        if (!groups[key]) groups[key] = []
        groups[key].push(t)
      } else {
        others.push(t)
      }
    })
    
    const sortedKeys = Object.keys(groups).sort((a, b) => {
      const numA = parseInt(a.replace('Week ', ''))
      const numB = parseInt(b.replace('Week ', ''))
      return numA - numB
    })
    
    sortedKeys.forEach(k => {
      groups[k].sort((a, b) => a.title.localeCompare(b.title))
    })
    others.sort((a, b) => a.title.localeCompare(b.title))
    
    return { groups, sortedKeys, others }
  }, [templates])

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      {/* Bleeding Header Banner */}
      <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-green-50/50 via-white to-transparent px-4 py-6 lg:px-6 dark:from-green-950/10 dark:via-zinc-900/50 dark:to-transparent -mx-4 lg:-mx-6 mb-2">
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">Content</span>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Quiz Templates</h1>
            <p className="text-sm text-muted-foreground">Build reusable quizzes and activities for your sections.</p>
          </div>
          
          {/* Decorative blur inside banner */}
          <div className="absolute top-0 right-0 -mt-6 size-32 rounded-full bg-green-200/20 blur-2xl dark:bg-green-800/10 -z-10 pointer-events-none" />
          
          <Dialog open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) resetBuilder(); }}>
            <DialogTrigger render={<Button />}>
              <PlusIcon className="size-4 mr-2" />
              New Template
            </DialogTrigger>
          <DialogContent className="sm:max-w-[98vw] lg:max-w-[1600px] w-full h-[95vh] flex flex-col p-0 gap-0 overflow-hidden">
            {/* Header */}
            <div className="p-6 pb-4 border-b shrink-0">
              <DialogTitle className="text-2xl">{editId ? 'Edit Quiz Template' : 'Create Quiz Template'}</DialogTitle>
              <DialogDescription>Build a master quiz that can be deployed to any section.</DialogDescription>
            </div>
            
            <div className="flex-1 overflow-hidden flex flex-col lg:flex-row bg-muted/10">
              {/* Left Sidebar: Title, Description, Add Parts, Import JSON */}
              <div className="w-full lg:w-80 p-6 border-r bg-card flex flex-col gap-6 shrink-0 overflow-y-auto">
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
                        <DialogDescription>Paste a valid JSON array of questions.</DialogDescription>
                      </DialogHeader>
                      <Textarea 
                        className="font-mono text-xs h-64" 
                        placeholder={'[\n  { "type": "MCQ", "prompt": "..." }\n]'}
                        value={jsonString}
                        onChange={e => setJsonString(e.target.value)}
                      />
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
                        <Button onClick={handleImportJson}>Import</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

              </div>

              {/* Center Content Area */}
              <div className="flex-1 flex flex-col min-w-0 border-r bg-muted/5">
                {/* Tabs for enabled parts */}
                <div className="px-6 pt-4 border-b bg-card flex items-center gap-1 overflow-x-auto shrink-0">
                  {enabledParts.map(tab => (
                    <div key={tab} className="flex items-center">
                      <button
                        onClick={() => setActiveTab(tab)}
                        className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                          activeTab === tab 
                            ? 'border-primary text-foreground' 
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {PART_LABELS[tab]}
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({questions.filter(q => q.type === tab).length})
                        </span>
                      </button>
                      {/* Allow removing optional parts (not MCQ) */}
                      {tab !== 'MCQ' && (
                        <button
                          onClick={() => disablePart(tab)}
                          className="pb-3 text-muted-foreground hover:text-red-500 transition-colors"
                          title={`Remove ${PART_LABELS[tab]} part`}
                        >
                          <XIcon className="size-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                
                {/* Questions for active tab */}
                <div className="flex-1 overflow-auto p-6 space-y-6">
                  {questionsForActiveTab.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground border-2 border-dashed rounded-xl p-12">
                      <p className="font-medium">No {PART_LABELS[activeTab]} questions yet.</p>
                      <p className="text-sm mt-1 mb-4">Click the button below to add your first question.</p>
                      <Button variant="outline" onClick={() => addQuestion(activeTab)}>
                        <PlusIcon className="size-4 mr-2" /> Add {PART_LABELS[activeTab]} Question
                      </Button>
                    </div>
                  ) : (
                    <>
                      {questionsForActiveTab.map((q, index) => (
                        <div key={q.id} className="p-5 border rounded-xl bg-card relative shadow-sm">
                          <div className="flex justify-between items-start mb-4">
                            <span className="text-sm font-semibold text-muted-foreground">
                              Question {index + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              {timingMode === 'per_question' && (
                                <div className="flex items-center gap-2 bg-muted/50 px-2 py-1 rounded-md border">
                                  <label className="text-xs font-medium text-muted-foreground">Time (sec):</label>
                                  <Input 
                                    type="number" 
                                    className="w-16 h-7 text-xs px-2" 
                                    value={q.duration || 60} 
                                    onChange={e => updateQuestion(q.id, 'duration', parseInt(e.target.value) || 60)}
                                  />
                                </div>
                              )}
                              <Button variant="ghost" size="sm" className="text-red-500 h-8 px-2" onClick={() => removeQuestion(q.id)}>
                                <TrashIcon className="size-4" />
                              </Button>
                            </div>
                          </div>

                          {/* Common Prompt */}
                          <div className="mb-4">
                            <label className="text-sm font-medium mb-1.5 block">Prompt / Instructions</label>
                            <Textarea 
                              placeholder="Type the question prompt here..." 
                              value={q.prompt}
                              onChange={e => updateQuestion(q.id, 'prompt', e.target.value)}
                              rows={2}
                            />
                          </div>

                          {/* MCQ */}
                          {q.type === 'MCQ' && (
                            <div className="space-y-3 p-4 bg-muted/30 rounded-lg border">
                              <label className="text-sm font-medium block">Options (Select the correct one)</label>
                              {(q.options || []).map((opt: string, optIndex: number) => (
                                <div key={optIndex} className="flex items-center gap-3">
                                  <input 
                                    type="radio" 
                                    name={`correct-${q.id}`} 
                                    checked={q.correctIndex === optIndex}
                                    onChange={() => updateQuestion(q.id, 'correctIndex', optIndex)}
                                    className="size-4"
                                  />
                                  <Input 
                                    placeholder={`Option ${optIndex + 1}`} 
                                    value={opt}
                                    onChange={e => updateOption(q.id, optIndex, e.target.value)}
                                    className={q.correctIndex === optIndex ? 'border-green-500' : ''}
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          {/* PARSON */}
                          {q.type === 'PARSON' && (
                            <div className="space-y-3 p-4 bg-muted/30 rounded-lg border">
                              <label className="text-sm font-medium block">Correct Code (Will be scrambled for students)</label>
                              <Textarea 
                                className="font-mono text-sm"
                                rows={6}
                                placeholder={"public class Main {\n  public static void main(String[] args) {\n    System.out.println(1);\n  }\n}"}
                                value={q.correctCode}
                                onChange={e => updateQuestion(q.id, 'correctCode', e.target.value)}
                              />
                            </div>
                          )}

                          {/* DEBUG */}
                          {q.type === 'DEBUG' && (
                            <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
                              <div>
                                <label className="text-sm font-medium block mb-1">Buggy Code</label>
                                <Textarea 
                                  className="font-mono text-sm"
                                  rows={4}
                                  placeholder="System.out.printl('Missing n');"
                                  value={q.buggyCode}
                                  onChange={e => updateQuestion(q.id, 'buggyCode', e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="text-sm font-medium block mb-1">Corrected Code (For Auto-grading)</label>
                                <Textarea 
                                  className="font-mono text-sm"
                                  rows={3}
                                  placeholder="System.out.println('Fixed');"
                                  value={q.correctedCode}
                                  onChange={e => updateQuestion(q.id, 'correctedCode', e.target.value)}
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="text-sm font-medium block mb-1">Error Line #</label>
                                  <Input 
                                    type="number" 
                                    value={q.errorLine} 
                                    onChange={e => updateQuestion(q.id, 'errorLine', parseInt(e.target.value) || 1)} 
                                  />
                                </div>
                                <div>
                                  <label className="text-sm font-medium block mb-1">Error Trace Output</label>
                                  <Input 
                                    className="font-mono text-xs text-red-500"
                                    placeholder="Exception in thread main..." 
                                    value={q.errorOutput}
                                    onChange={e => updateQuestion(q.id, 'errorOutput', e.target.value)}
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* ESSAY */}
                          {q.type === 'ESSAY' && (
                            <div className="space-y-3 p-4 bg-muted/30 rounded-lg border">
                              <label className="text-sm font-medium block">Max Score</label>
                              <Input 
                                type="number" 
                                className="w-32"
                                value={q.maxScore}
                                onChange={e => updateQuestion(q.id, 'maxScore', parseInt(e.target.value) || 10)}
                              />
                              <p className="text-xs text-muted-foreground">This question will be flagged for manual grading.</p>
                            </div>
                          )}
                        </div>
                      ))}

                      {/* Add Question button at the bottom of the list */}
                      <div className="flex justify-center pt-2">
                        <Button variant="outline" onClick={() => addQuestion(activeTab)}>
                          <PlusIcon className="size-4 mr-2" /> Add {PART_LABELS[activeTab]} Question
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Right Sidebar: Timer Settings */}
              <div className="w-full lg:w-80 p-6 bg-card flex flex-col gap-6 shrink-0 overflow-y-auto border-l">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Timer Settings</h3>
                  <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="radio" className="size-4" checked={timingMode === 'none'} onChange={() => setTimingMode('none')} />
                      <span className="font-medium">No Timer</span>
                    </label>
                    <p className="text-xs text-muted-foreground ml-6">Students can take as much time as they need.</p>
                  </div>
                  
                  <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="radio" className="size-4" checked={timingMode === 'per_type'} onChange={() => setTimingMode('per_type')} />
                      <span className="font-medium">Per Question Type</span>
                    </label>
                    <p className="text-xs text-muted-foreground ml-6">Set a shared timer for all questions of a specific type.</p>
                  </div>

                  <div className="space-y-3 bg-muted/30 p-4 rounded-xl border">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="radio" className="size-4" checked={timingMode === 'per_question'} onChange={() => setTimingMode('per_question')} />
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
              </div>
            </div>

            <DialogFooter className="p-6 bg-card border-t shrink-0">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={isSaving || !title || questions.length === 0}>
                {isSaving ? 'Saving...' : (editId ? 'Update Template' : 'Save Template')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg bg-card">
          <FileCodeIcon className="size-10 text-muted-foreground mb-3" />
          <p className="font-medium text-lg">No templates yet</p>
          <p className="text-sm text-muted-foreground mt-1">Create your first quiz template to deploy to your sections.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedTemplates.sortedKeys.map(weekKey => (
            <div key={weekKey} className="space-y-4">
              <h2 className="text-xl font-bold border-b pb-2 flex items-center gap-2">
                <div className="w-1.5 h-6 bg-primary rounded-full"></div>
                {weekKey}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {groupedTemplates.groups[weekKey].map(renderTemplateCard)}
              </div>
            </div>
          ))}

          {groupedTemplates.others.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold border-b pb-2 flex items-center gap-2">
                <div className="w-1.5 h-6 bg-muted-foreground rounded-full"></div>
                Other Templates
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {groupedTemplates.others.map(renderTemplateCard)}
              </div>
            </div>
          )}

          {totalPages > 1 && (
            <div className="pt-8 pb-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => {
                        if (currentPage > 1) {
                          const params = new URLSearchParams(searchParams.toString())
                          params.set('page', (currentPage - 1).toString())
                          router.push(pathname + '?' + params.toString())
                        }
                      }}
                      className={currentPage <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <span className="text-sm font-medium px-4">Page {currentPage} of {totalPages}</span>
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => {
                        if (currentPage < totalPages) {
                          const params = new URLSearchParams(searchParams.toString())
                          params.set('page', (currentPage + 1).toString())
                          router.push(pathname + '?' + params.toString())
                        }
                      }}
                      className={currentPage >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      )}
    </div>
  )

  function renderTemplateCard(t: Template) {
    return (
      <div key={t.id} className="group rounded-xl border bg-card text-card-foreground shadow-sm flex flex-col hover:shadow-md transition-all">
        <div className="p-5 flex-1">
          <h3 className="font-semibold text-lg mb-1">{t.title}</h3>
          <p className="text-sm text-muted-foreground line-clamp-2">{t.description || 'No description provided.'}</p>
          <div className="mt-4 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-muted/30">
            {t.questions?.length ?? 0} Questions
          </div>
        </div>
        <div className="p-4 border-t bg-muted/10 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => openEdit(t)}>
            <Edit2Icon className="size-4 mr-2" /> Edit
          </Button>
          <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleDelete(t.id)}>
            <TrashIcon className="size-4 mr-2" /> Delete
          </Button>
        </div>
      </div>
    )
  }
}
