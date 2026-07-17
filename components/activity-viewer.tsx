'use client'

import * as React from 'react'
import { submitActivityAction } from '@/app/actions/student'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import Editor, { loader } from '@monaco-editor/react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertTriangleIcon, ShieldCheckIcon, ShieldAlertIcon } from 'lucide-react'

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
  const [startConfirmed, setStartConfirmed] = React.useState(false)
  const [focusLost, setFocusLost] = React.useState(false)
  const [focusLostReported, setFocusLostReported] = React.useState(false)
  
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

  // Fullscreen and window focus change listeners
  React.useEffect(() => {
    if (!startConfirmed) return

    const handleBlur = () => {
      setFocusLost(true)
      setFocusLostReported(true)
    }

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFocusLost(true)
        setFocusLostReported(true)
      }
    }

    window.addEventListener('blur', handleBlur)
    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [startConfirmed])

  function handleMCQChange(qId: string, optIndex: number) {
    setAnswers(prev => ({ ...prev, [qId]: optIndex }))
  }

  // Intercept paste in standard textareas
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

    // Intercept and disable Copy/Paste inside Monaco
    if (editor && monacoInstance) {
      editor.addAction({
        id: 'disable-paste',
        label: 'Disable Paste',
        keybindings: [
          monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyV
        ],
        run: () => {
          toast.error("Pasting code is disabled in this editor.");
        }
      });

      editor.addAction({
        id: 'disable-copy',
        label: 'Disable Copy',
        keybindings: [
          monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyC
        ],
        run: () => {
          toast.error("Copying code is disabled in this editor.");
        }
      });

      editor.onKeyDown((e) => {
        // Intercept standard Ctrl+C / Ctrl+V / Ctrl+X (Copy, Paste, Cut)
        // 33: C, 52: V, 43: X
        const isClipboardAction = (e.ctrlKey || e.metaKey) && (e.keyCode === 33 || e.keyCode === 52 || e.keyCode === 43);
        if (isClipboardAction) {
          e.preventDefault();
          e.stopPropagation();
          toast.error("Clipboard actions are disabled inside the code editor.");
        }
      });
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
      answers,
      focusLost: focusLostReported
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

  if (!startConfirmed) {
    return (
      <div className="max-w-xl mx-auto my-12 border rounded-2xl bg-card shadow-lg overflow-hidden select-none">
        <div className="bg-indigo-600 p-8 text-center text-white space-y-3">
          <ShieldAlertIcon className="size-16 mx-auto animate-pulse" />
          <h2 className="text-2xl font-bold tracking-tight">Secure Exam Protocol</h2>
          <p className="text-indigo-100 text-sm">
            This quiz is monitored under automated security settings.
          </p>
        </div>
        
        <div className="p-8 space-y-6">
          <div className="space-y-4">
            <h3 className="font-semibold text-lg border-b pb-2">Active Controls:</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <span className="text-indigo-600 font-bold shrink-0 mt-0.5">•</span>
                <span><strong>Fullscreen Mode</strong>: The browser will lock to fullscreen. Exiting locks the quiz and logs a violation.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-indigo-600 font-bold shrink-0 mt-0.5">•</span>
                <span><strong>Tab & Focus Lock</strong>: Navigating away, opening new tabs, or swapping applications is prohibited.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-indigo-600 font-bold shrink-0 mt-0.5">•</span>
                <span><strong>Clipboard Protections</strong>: Text copy, cut, paste, and right-click menu options are disabled.</span>
              </li>
            </ul>
          </div>

          <div className="pt-2 border-t flex justify-end gap-3">
            <Button 
              variant="outline"
              onClick={() => router.push('/student')}
            >
              Cancel
            </Button>
            <Button 
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-1.5"
              onClick={() => {
                document.documentElement.requestFullscreen().then(() => {
                  setStartConfirmed(true)
                }).catch(() => {
                  toast.error("Could not enter fullscreen mode. Please enable fullscreen permission in your browser.")
                })
              }}
            >
              <ShieldCheckIcon className="size-4" /> Enter Secure Fullscreen & Begin
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div 
      className="max-w-4xl mx-auto space-y-8 select-none"
      onCopy={(e) => {
        e.preventDefault()
        toast.error("Copying quiz content is disabled.")
      }}
      onCut={(e) => {
        e.preventDefault()
        toast.error("Cutting content is disabled.")
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        toast.error("Right-click is disabled during the quiz.")
      }}
    >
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

      <Dialog open={focusLost}>
        <DialogContent className="sm:max-w-[480px] animate-in fade-in zoom-in duration-200" showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2 font-bold text-xl">
              <AlertTriangleIcon className="size-6 text-red-600 animate-pulse" />
              Suspicious Activity Detected
            </DialogTitle>
            <DialogDescription className="text-red-900/80 dark:text-red-400">
              You have exited Fullscreen mode or navigated away from the quiz page. This violation has been logged.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 text-sm leading-relaxed text-muted-foreground">
            To continue working on the quiz, you must re-enter fullscreen immediately. Navigating away repeatedly will flag your test for review.
          </div>
          <DialogFooter className="pt-2">
            <Button 
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold flex items-center justify-center gap-1.5"
              onClick={() => {
                document.documentElement.requestFullscreen().then(() => {
                  setFocusLost(false)
                }).catch(() => {
                  toast.error("Could not enter fullscreen. Please try again.")
                })
              }}
            >
              <ShieldCheckIcon className="size-4" /> Re-enter Fullscreen & Resume
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
