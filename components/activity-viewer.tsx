'use client'

import * as React from 'react'
import { submitActivityAction } from '@/app/actions/student'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import Editor, { loader } from '@monaco-editor/react'

// Use locally hosted Monaco editor files for offline capability and Vercel edge delivery
loader.config({
  paths: {
    vs: '/monaco/vs',
  },
})
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { SortableLine } from './sortable-line'

export interface Question {
  id: string
  type: 'MCQ' | 'PARSON' | 'DEBUG' | 'ESSAY'
  prompt: string
  options?: string[]
  correctIndex?: number
  correctCode?: string
  buggyCode?: string
  errorLine?: number
  errorOutput?: string
  maxScore?: number
}

export interface ActivityTemplate {
  title: string
  description: string | null
  questions: Question[]
}

export interface Section {
  name: string
}

export interface SectionActivity {
  id: string
  sectionId: string
  template: ActivityTemplate
  section: Section
}

interface ActivityViewerProps {
  activity: SectionActivity
}

// Helper to shuffle array initially
function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array]
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]]
  }
  return newArr
}

export function ActivityViewer({ activity }: ActivityViewerProps) {
  const router = useRouter()
  
  const template = activity.template
  const questions = template.questions
  
  // Lazy initial state for answers (fills buggy code for debug questions)
  const [answers, setAnswers] = React.useState<Record<string, string | number | string[]>>(() => {
    const initialAnswers: Record<string, string | number | string[]> = {}
    questions.forEach(q => {
      if (q.type === 'DEBUG') {
        initialAnswers[q.id] = q.buggyCode || ''
      }
    })
    return initialAnswers
  })
  
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  
  // Lazy initial state for Parson's lines (shuffled objects)
  const [parsonLines, setParsonLines] = React.useState<Record<string, { id: string, content: string }[]>>(() => {
    const pLines: Record<string, { id: string, content: string }[]> = {}
    questions.forEach(q => {
      if (q.type === 'PARSON' && q.correctCode) {
        const lines = q.correctCode.split('\n').filter((l: string) => l.trim().length > 0)
        const lineObjs = lines.map((l: string, i: number) => ({ id: `line-${i}-${Math.random()}`, content: l }))
        pLines[q.id] = shuffleArray(lineObjs)
      }
    })
    return pLines
  })

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  function handleMCQChange(qId: string, optIndex: number) {
    setAnswers(prev => ({ ...prev, [qId]: optIndex }))
  }

  function handleTextChange(qId: string, value: string) {
    setAnswers(prev => ({ ...prev, [qId]: value }))
  }

  function handleParsonDragEnd(qId: string, event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setParsonLines(prev => {
        const lines = [...(prev[qId] || [])]
        const oldIndex = lines.findIndex(l => l.id === active.id)
        const newIndex = lines.findIndex(l => l.id === over.id)
        
        const newLines = arrayMove(lines, oldIndex, newIndex)
        // Also update answers state with the new string array
        setAnswers(ans => ({ ...ans, [qId]: newLines.map(l => l.content) }))
        
        return { ...prev, [qId]: newLines }
      })
    }
  }

  function handleEditorMount(
    editor: Parameters<NonNullable<React.ComponentProps<typeof Editor>['onMount']>>[0],
    monacoInstance: Parameters<NonNullable<React.ComponentProps<typeof Editor>['onMount']>>[1],
    q: Question
  ) {
    const model = editor.getModel()
    if (monacoInstance && model && q.errorLine && q.errorOutput) {
      monacoInstance.editor.setModelMarkers(model, 'owner', [
        {
          startLineNumber: q.errorLine,
          startColumn: 1,
          endLineNumber: q.errorLine,
          endColumn: 1000,
          message: q.errorOutput,
          severity: monacoInstance.MarkerSeverity.Error,
        }
      ])
    }
  }

  async function handleSubmit() {
    // Validate all questions answered
    const unanswered = questions.filter(q => {
      const val = answers[q.id]
      if (q.type === 'PARSON') {
        return !val || (Array.isArray(val) && val.length === 0) || (typeof val === 'string' && val.length === 0)
      }
      return val === undefined || val === ''
    })
    
    if (unanswered.length > 0) {
      toast.error(`Please answer all questions before submitting. (${unanswered.length} left)`)
      return
    }

    setIsSubmitting(true)
    const res = await submitActivityAction({
      activityId: activity.id,
      answers
    })

    if (res.success) {
      toast.success(res.data.score !== null ? `Activity submitted! Your auto-graded score: ${res.data.score}%` : 'Activity submitted successfully!')
      router.push('/student')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to submit')
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="border-b pb-6">
        <h1 className="text-3xl font-bold tracking-tight mb-2">{template.title}</h1>
        <p className="text-muted-foreground">{template.description}</p>
      </div>

      <div className="space-y-12">
        {questions.map((q, index) => (
          <div key={q.id} className="space-y-4 border rounded-xl p-6 bg-card shadow-sm">
            <div className="flex justify-between items-start mb-4 border-b pb-4">
              <h3 className="font-medium text-lg">
                <span className="text-muted-foreground mr-2">{index + 1}.</span> 
                {q.prompt}
              </h3>
              <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-primary/10 text-primary uppercase shrink-0 ml-4">
                {q.type}
              </span>
            </div>
            
            {q.type === 'MCQ' && q.options && (
              <div className="space-y-3">
                {q.options.map((opt: string, optIndex: number) => (
                  <label 
                    key={optIndex} 
                    className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                      answers[q.id] === optIndex ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'
                    }`}
                  >
                    <input 
                      type="radio" 
                      name={`q-${q.id}`}
                      checked={answers[q.id] === optIndex}
                      onChange={() => handleMCQChange(q.id, optIndex)}
                      className="size-4 text-primary"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.type === 'PARSON' && parsonLines[q.id] && (
              <div className="bg-muted/30 p-4 rounded-xl border">
                <p className="text-sm text-muted-foreground mb-4">Drag and drop the lines of code to form the correct sequence.</p>
                <DndContext 
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(e) => handleParsonDragEnd(q.id, e)}
                >
                  <SortableContext 
                    items={parsonLines[q.id].map(l => l.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {parsonLines[q.id].map(line => (
                      <SortableLine key={line.id} id={line.id} content={line.content} />
                    ))}
                  </SortableContext>
                </DndContext>
              </div>
            )}

            {q.type === 'DEBUG' && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Fix the buggy code below to resolve the terminal error.</p>
                <div className="border rounded-lg overflow-hidden h-[300px]">
                  <Editor
                    height="100%"
                    defaultLanguage="java"
                    theme="vs-dark"
                    value={typeof answers[q.id] === 'string' ? (answers[q.id] as string) : q.buggyCode}
                    onChange={(val) => handleTextChange(q.id, val || '')}
                    onMount={(editor, monacoInstance) => handleEditorMount(editor, monacoInstance, q)}
                    options={{ minimap: { enabled: false }, fontSize: 14 }}
                  />
                </div>
                <div className="bg-black text-red-500 font-mono text-sm p-4 rounded-lg border border-black/20 overflow-auto">
                  <span className="text-gray-400 select-none">$ javac Main.java</span><br/>
                  {q.errorOutput || 'No output trace provided.'}
                </div>
              </div>
            )}

            {q.type === 'ESSAY' && (
              <div className="space-y-2">
                <Textarea 
                  placeholder="Type your essay answer here..."
                  className="min-h-[200px]"
                  value={answers[q.id] || ''}
                  onChange={e => handleTextChange(q.id, e.target.value)}
                />
                <p className="text-xs text-muted-foreground text-right">Max Score: {q.maxScore} pts (Manually graded)</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="pt-8 flex justify-end">
        <Button onClick={handleSubmit} disabled={isSubmitting} size="lg">
          {isSubmitting ? 'Submitting...' : 'Submit Answers'}
        </Button>
      </div>
    </div>
  )
}
