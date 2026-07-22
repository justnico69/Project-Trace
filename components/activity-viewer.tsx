'use client'

import * as React from 'react'
import { submitActivityAction } from '@/app/actions/student'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import Editor, { loader } from '@monaco-editor/react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertTriangleIcon, ShieldCheckIcon, ShieldAlertIcon, ClockIcon, CheckIcon } from 'lucide-react'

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

const PART_LABELS: Record<string, string> = {
  MCQ: 'Multiple Choice',
  PARSON: "Parson's Problem",
  DEBUG: 'Debugging',
  ESSAY: 'Essay',
}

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
  duration?: number
}

export interface ActivityTemplate {
  title: string
  description: string | null
  timingMode?: 'none' | 'per_type' | 'per_question'
  typeTimers?: Record<string, number>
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
  const isSubmittingRef = React.useRef(false)
  const [startConfirmed, setStartConfirmed] = React.useState(false)
  const [focusLost, setFocusLost] = React.useState(false)
  const [focusLostReported, setFocusLostReported] = React.useState(false)

  // Stepper & Timer State
  const [currentQuestionIndex, setCurrentQuestionIndex] = React.useState(0)
  const timingMode = template.timingMode || 'none'
  const [typeTimeRemaining, setTypeTimeRemaining] = React.useState<Record<string, number>>(template.typeTimers || {})
  const [questionTimeRemaining, setQuestionTimeRemaining] = React.useState<Record<string, number>>(() => {
    const qMap: Record<string, number> = {}
    questions.forEach(q => {
      qMap[q.id] = q.duration || 60
    })
    return qMap
  })
  
  const typeTimeRemainingRef = React.useRef(typeTimeRemaining)
  const questionTimeRemainingRef = React.useRef(questionTimeRemaining)
  React.useEffect(() => {
    typeTimeRemainingRef.current = typeTimeRemaining
    questionTimeRemainingRef.current = questionTimeRemaining
  }, [typeTimeRemaining, questionTimeRemaining])

  const currentQuestion = questions[currentQuestionIndex]

  // Result Modal State
  const [resultScore, setResultScore] = React.useState<number | null>(null)
  const [showResultModal, setShowResultModal] = React.useState(false)
  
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
      if (isSubmittingRef.current) return
      setFocusLost(true)
      setFocusLostReported(true)
    }

    const handleFullscreenChange = () => {
      if (isSubmittingRef.current) return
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

  // Timer Countdown Effect
  const handleNextOrSubmitRef = React.useRef<() => void>(() => {})
  React.useEffect(() => {
    handleNextOrSubmitRef.current = handleNextOrSubmit
  })

  React.useEffect(() => {
    if (!startConfirmed || timingMode === 'none' || !currentQuestion || showResultModal) return

    const timer = setInterval(() => {
      if (timingMode === 'per_type') {
        const currentLeft = typeTimeRemainingRef.current[currentQuestion.type] || 0
        if (currentLeft <= 1) {
          handleNextOrSubmitRef.current()
          setTypeTimeRemaining(prev => ({ ...prev, [currentQuestion.type]: 0 }))
        } else {
          setTypeTimeRemaining(prev => ({ ...prev, [currentQuestion.type]: currentLeft - 1 }))
        }
      } else if (timingMode === 'per_question') {
        const currentLeft = questionTimeRemainingRef.current[currentQuestion.id] ?? (currentQuestion.duration || 60)
        if (currentLeft <= 1) {
          handleNextOrSubmitRef.current()
          setQuestionTimeRemaining(prev => ({ ...prev, [currentQuestion.id]: 0 }))
        } else {
          setQuestionTimeRemaining(prev => ({ ...prev, [currentQuestion.id]: currentLeft - 1 }))
        }
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [startConfirmed, timingMode, currentQuestionIndex, currentQuestion, showResultModal])

  function formatTime(sec: number) {
    if (sec < 0) sec = 0
    const m = Math.floor(sec / 60).toString().padStart(2, '0')
    const s = (sec % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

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
    if (isSubmittingRef.current) return
    isSubmittingRef.current = true
    setIsSubmitting(true)
    
    // Exit fullscreen
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(e => console.error("Could not exit fullscreen", e))
    }

    const res = await submitActivityAction({
      activityId: activity.id,
      answers,
      focusLost: focusLostReported
    })

    if (res.success) {
      setResultScore(res.data.score)
      setShowResultModal(true)
    } else {
      toast.error(res.error || 'Failed to submit')
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
  }

  async function handleNextOrSubmit() {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => {
        if (prev < questions.length - 1) return prev + 1
        return prev
      })
    } else {
      await handleSubmit()
    }
  }

  function handlePreviousQuestion() {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1)
    }
  }

  function isQuestionAnswered(q: Question): boolean {
    const ans = answers[q.id]
    if (ans === undefined || ans === null || ans === '') return false
    if (q.type === 'MCQ') return typeof ans === 'number'
    if (q.type === 'ESSAY') return typeof ans === 'string' && ans.trim().length > 0
    if (q.type === 'DEBUG') return typeof ans === 'string' && ans !== q.buggyCode
    if (q.type === 'PARSON') return Array.isArray(ans) && ans.length > 0
    return true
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

  if (!currentQuestion) return null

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

      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card p-4 rounded-xl shadow-sm border">
        <div className="space-y-2.5 w-full sm:w-auto">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold">Question {currentQuestionIndex + 1} of {questions.length}</h2>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">{PART_LABELS[currentQuestion.type]}</span>
          </div>

          {/* Question Navigator Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {questions.map((q, idx) => {
              const answered = isQuestionAnswered(q)
              const isCurrent = idx === currentQuestionIndex
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentQuestionIndex(idx)}
                  className={`size-7 rounded-md text-xs font-semibold transition-all flex items-center justify-center ${
                    isCurrent
                      ? 'bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2'
                      : answered
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
                      : 'bg-muted/60 text-muted-foreground border hover:bg-muted'
                  }`}
                  title={`Question ${idx + 1} (${answered ? 'Answered' : 'Unanswered'})`}
                >
                  {idx + 1}
                </button>
              )
            })}
          </div>
        </div>
        
        {timingMode !== 'none' && (
          <div className="flex items-center gap-2 bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 px-4 py-2 rounded-lg font-mono font-bold text-xl border border-red-100 dark:border-red-900/30 shrink-0">
            <ClockIcon className="size-5" />
            {timingMode === 'per_type' ? formatTime(typeTimeRemaining[currentQuestion.type] || 0) : formatTime(questionTimeRemaining[currentQuestion.id] ?? (currentQuestion.duration || 60))}
          </div>
        )}
      </div>

      <div className="space-y-12">
        <div key={currentQuestion.id} className="space-y-4 border rounded-xl p-6 bg-card shadow-sm animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="flex justify-between items-start mb-4 border-b pb-4">
            <h3 className="font-medium text-lg leading-relaxed">
              {currentQuestion.prompt}
            </h3>
          </div>
          
          {currentQuestion.type === 'MCQ' && currentQuestion.options && (
            <div className="space-y-3">
              {currentQuestion.options.map((opt: string, optIndex: number) => (
                <label 
                  key={optIndex} 
                  className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                    answers[currentQuestion.id] === optIndex ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'
                  }`}
                >
                  <input 
                    type="radio" 
                    name={`q-${currentQuestion.id}`}
                    checked={answers[currentQuestion.id] === optIndex}
                    onChange={() => handleMCQChange(currentQuestion.id, optIndex)}
                    className="size-4 text-primary"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          )}

          {currentQuestion.type === 'PARSON' && parsonLines[currentQuestion.id] && (
            <div className="bg-muted/30 p-4 rounded-xl border">
              <p className="text-sm text-muted-foreground mb-4">Drag and drop the lines of code to form the correct sequence.</p>
              <DndContext 
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={(e) => handleParsonDragEnd(currentQuestion.id, e)}
              >
                <SortableContext 
                  items={parsonLines[currentQuestion.id].map(l => l.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {parsonLines[currentQuestion.id].map(line => (
                    <SortableLine key={line.id} id={line.id} content={line.content} />
                  ))}
                </SortableContext>
              </DndContext>
            </div>
          )}

          {currentQuestion.type === 'DEBUG' && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Fix the buggy code below to resolve the terminal error.</p>
              <div className="border rounded-lg overflow-hidden h-[300px]">
                <Editor
                  height="100%"
                  defaultLanguage="java"
                  theme="vs-dark"
                  value={typeof answers[currentQuestion.id] === 'string' ? (answers[currentQuestion.id] as string) : currentQuestion.buggyCode}
                  onChange={(val) => handleTextChange(currentQuestion.id, val || '')}
                  onMount={(editor, monacoInstance) => handleEditorMount(editor, monacoInstance, currentQuestion)}
                  options={{ minimap: { enabled: false }, fontSize: 14 }}
                />
              </div>
              <div className="bg-black text-red-500 font-mono text-sm p-4 rounded-lg border border-black/20 overflow-auto">
                <span className="text-gray-400 select-none">$ javac Main.java</span><br/>
                {currentQuestion.errorOutput || 'No output trace provided.'}
              </div>
            </div>
          )}

          {currentQuestion.type === 'ESSAY' && (
            <div className="space-y-2">
              <Textarea 
                placeholder="Type your essay answer here..."
                className="min-h-[200px]"
                value={answers[currentQuestion.id] || ''}
                onChange={e => handleTextChange(currentQuestion.id, e.target.value)}
              />
              <p className="text-xs text-muted-foreground text-right">Max Score: {currentQuestion.maxScore} pts (Manually graded)</p>
            </div>
          )}
        </div>
      </div>

      <div className="pt-4 flex justify-between items-center sticky bottom-8">
        <Button 
          variant="outline" 
          onClick={handlePreviousQuestion} 
          disabled={currentQuestionIndex === 0 || isSubmitting} 
          size="lg"
          className="shadow-md bg-background"
        >
          Previous Question
        </Button>

        <div className="flex items-center gap-2">
          {currentQuestionIndex < questions.length - 1 && questions.every(isQuestionAnswered) && (
            <Button
              variant="outline"
              onClick={handleSubmit}
              disabled={isSubmitting}
              size="lg"
              className="shadow-md text-muted-foreground hover:text-foreground bg-background"
            >
              Finish & Submit
            </Button>
          )}
          <Button onClick={handleNextOrSubmit} disabled={isSubmitting} size="lg" className="shadow-lg min-w-32">
            {currentQuestionIndex < questions.length - 1 ? 'Next Question' : (isSubmitting ? 'Submitting...' : 'Submit Quiz')}
          </Button>
        </div>
      </div>

      <Dialog open={focusLost && !showResultModal}>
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

      <Dialog open={showResultModal}>
        <DialogContent className="sm:max-w-md text-center" showCloseButton={false}>
          <div className="flex justify-center mb-4 mt-6">
            <div className="size-20 bg-green-100 rounded-full flex items-center justify-center">
              <CheckIcon className="size-10 text-green-600" />
            </div>
          </div>
          <DialogTitle className="text-2xl font-bold">Quiz Submitted!</DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            You have successfully completed this quiz.
          </DialogDescription>
          
          <div className="my-8">
            {resultScore !== null ? (
              <div className="space-y-2">
                <div className="text-6xl font-black text-primary">{Math.round(resultScore)}%</div>
                <p className="text-sm text-muted-foreground font-medium">Auto-Graded Score</p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-lg font-medium">Pending Manual Grading</div>
                <p className="text-sm text-muted-foreground">This quiz contains questions that require your instructor's review.</p>
              </div>
            )}
          </div>
          
          <DialogFooter className="sm:justify-center pt-4 border-t">
            <Button size="lg" className="w-full" onClick={() => {
              router.push('/student')
              router.refresh()
            }}>
              Return to Dashboard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
