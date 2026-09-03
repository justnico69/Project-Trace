import React from 'react'
import { submitActivityAction, saveActivityDraftAction } from '@/app/actions/student'
import { toast } from 'sonner'
import Editor from '@monaco-editor/react'
import { DragEndEvent } from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { Question, SectionActivity } from '../../activity-viewer'

function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array]
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]]
  }
  return newArr
}

export interface SubmissionResultDetails {
  score: number | null
  rawScore?: number | null
  rawEarnedScore?: number
  finalEarnedScore?: number
  totalMaxScore?: number
  penaltyPoints?: number
  latePenalty?: number
  timeTaken?: number | null
}

export interface ActivityDraftData {
  answers?: Record<string, any>
  parsonLines?: Record<string, { id: string, content: string }[]>
  violationCount?: number
}

export function useActivitySubmission(
  activity: SectionActivity,
  questions: Question[],
  focusLostReported: boolean,
  violationCount: number = 0,
  externalSubmittingRef?: React.RefObject<boolean>,
  initialDraft?: ActivityDraftData | null,
  startConfirmed: boolean = true,
  partnerIds: string[] = []
) {
  const activityId = activity.id

  const [elapsedSeconds, setElapsedSeconds] = React.useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(`trace_time_${activityId}`)
        if (saved) {
          const parsed = parseInt(saved, 10)
          if (!isNaN(parsed) && parsed >= 0) return parsed
        }
      } catch {
        // Ignore storage errors
      }
    }
    return 0
  })

  const elapsedSecondsRef = React.useRef(elapsedSeconds)
  React.useEffect(() => {
    elapsedSecondsRef.current = elapsedSeconds
  }, [elapsedSeconds])

  const [parsonLines, setParsonLines] = React.useState<Record<string, { id: string, content: string }[]>>(() => {
    // 1. Check server draft
    if (initialDraft?.parsonLines && Object.keys(initialDraft.parsonLines).length > 0) {
      return initialDraft.parsonLines
    }

    // 2. Check local fallback
    if (typeof window !== 'undefined') {
      try {
        const local = localStorage.getItem(`trace_parson_${activityId}`)
        if (local) {
          const parsed = JSON.parse(local)
          if (parsed && typeof parsed === 'object') return parsed
        }
      } catch {
        // Ignore JSON parse errors
      }
    }

    // 3. Generate initial shuffled lines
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

  const [answers, setAnswers] = React.useState<Record<string, any>>(() => {
    // 1. Base defaults for questions
    const initialAnswers: Record<string, any> = {}
    questions.forEach(q => {
      if (q.type === 'DEBUG') {
        initialAnswers[q.id] = q.buggyCode || ''
      } else if (q.type === 'PARSON' && parsonLines[q.id]) {
        initialAnswers[q.id] = parsonLines[q.id].map(l => l.content)
      }
    })

    // 2. Merge server draft
    if (initialDraft?.answers && Object.keys(initialDraft.answers).length > 0) {
      return { ...initialAnswers, ...initialDraft.answers }
    }

    // 3. Merge local fallback
    if (typeof window !== 'undefined') {
      try {
        const local = localStorage.getItem(`trace_answers_${activityId}`)
        if (local) {
          const parsed = JSON.parse(local)
          if (parsed && typeof parsed === 'object') {
            return { ...initialAnswers, ...parsed }
          }
        }
      } catch {
        // Ignore JSON parse errors
      }
    }

    return initialAnswers
  })

  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const localSubmittingRef = React.useRef(false)
  const isSubmittingRef = externalSubmittingRef || localSubmittingRef
  const [resultScore, setResultScore] = React.useState<number | null>(null)
  const [resultDetails, setResultDetails] = React.useState<SubmissionResultDetails | null>(null)
  const [showResultModal, setShowResultModal] = React.useState(false)

  // Resilient elapsed time counter running while quiz is actively in progress
  React.useEffect(() => {
    if (!startConfirmed || showResultModal || isSubmitting || isSubmittingRef.current) return

    const timer = setInterval(() => {
      if (isSubmittingRef.current) return
      setElapsedSeconds(prev => {
        const next = prev + 1
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(`trace_time_${activityId}`, next.toString())
          } catch {}
        }
        return next
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [startConfirmed, showResultModal, activityId, isSubmittingRef, isSubmitting])

  // Track changes to prevent unnecessary network autosave requests
  const isDirtyRef = React.useRef(false)
  const lastSavedPayloadRef = React.useRef<string>('')

  // Client-side quick cache to localStorage (debounced 500ms to prevent main thread blocking on rapid keystrokes)
  React.useEffect(() => {
    if (typeof window === 'undefined' || showResultModal) return

    const timerId = setTimeout(() => {
      try {
        localStorage.setItem(`trace_answers_${activityId}`, JSON.stringify(answers))
        localStorage.setItem(`trace_parson_${activityId}`, JSON.stringify(parsonLines))
      } catch {
        // Ignore storage errors
      }
    }, 500)

    return () => clearTimeout(timerId)
  }, [answers, parsonLines, activityId, showResultModal])

  // Immediately flush answers to localStorage on beforeunload so no draft input is lost on sudden tab close
  React.useEffect(() => {
    if (typeof window === 'undefined') return

    const handleBeforeUnload = () => {
      try {
        localStorage.setItem(`trace_answers_${activityId}`, JSON.stringify(answers))
        localStorage.setItem(`trace_parson_${activityId}`, JSON.stringify(parsonLines))
      } catch {
        // Ignore storage errors
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [answers, parsonLines, activityId])

  // Server-side debounced Auto-Save (every 3 seconds of idle or change)
  React.useEffect(() => {
    if (showResultModal || isSubmittingRef.current) return

    const currentPayload = JSON.stringify({ answers, parsonLines, violationCount })
    if (currentPayload === lastSavedPayloadRef.current) return

    isDirtyRef.current = true

    const timeoutId = setTimeout(async () => {
      if (!isDirtyRef.current || isSubmittingRef.current || showResultModal) return

      try {
        await saveActivityDraftAction({
          activityId,
          answers,
          parsonLines,
          violationCount,
        })
        lastSavedPayloadRef.current = currentPayload
        isDirtyRef.current = false
      } catch (err) {
        console.error('Failed to auto-save activity draft:', err)
      }
    }, 3000)

    return () => clearTimeout(timeoutId)
  }, [answers, parsonLines, violationCount, activityId, showResultModal, isSubmittingRef])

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

    if (editor && monacoInstance) {
      editor.addAction({
        id: 'disable-paste',
        label: 'Disable Paste',
        keybindings: [monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyV],
        run: () => { toast.error("Pasting code is disabled in this editor."); }
      });

      editor.addAction({
        id: 'disable-copy',
        label: 'Disable Copy',
        keybindings: [monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyC],
        run: () => { toast.error("Copying code is disabled in this editor."); }
      });

      editor.onKeyDown((e) => {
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
    
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(e => console.error("Could not exit fullscreen", e))
    }

    const res = await submitActivityAction({
      activityId: activity.id,
      answers,
      focusLost: focusLostReported,
      violationCount,
      timeTaken: elapsedSecondsRef.current,
      partnerIds
    })

    if (res.success) {
      // Clear client storage caches upon successful submission
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem(`trace_answers_${activityId}`)
          localStorage.removeItem(`trace_parson_${activityId}`)
          localStorage.removeItem(`trace_violations_${activityId}`)
          localStorage.removeItem(`trace_time_${activityId}`)
        } catch {
          // Ignore storage errors
        }
      }

      if (res.data) {
        setResultScore(res.data.score)
        setResultDetails(res.data as any)
      }
      setShowResultModal(true)
    } else {
      toast.error(res.error || 'Failed to submit')
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
  }

  function isQuestionAnswered(q: Question): boolean {
    const ans = answers[q.id]
    if (ans === undefined || ans === null || ans === '') return false
    if (q.type === 'MCQ') return typeof ans === 'number'
    if (q.type === 'ESSAY' || q.type === 'EXTERNAL_LINK') return typeof ans === 'string' && ans.trim().length > 0
    if (q.type === 'DEBUG') return typeof ans === 'string' && ans !== q.buggyCode
    if (q.type === 'PARSON') return Array.isArray(ans) && ans.length > 0
    return true
  }

  const [guardOpen, setGuardOpen] = React.useState(false)

  const skippedQuestions = React.useMemo(() => {
    return questions
      .map((q, idx) => ({
        index: idx + 1,
        type: q.type,
        prompt: q.prompt,
        isAnswered: isQuestionAnswered(q),
      }))
      .filter(item => !item.isAnswered)
      .map(({ index, type, prompt }) => ({ index, type, prompt }))
  }, [questions, answers])

  const hasExternalLinkSkipped = React.useMemo(() => {
    return skippedQuestions.some(q => q.type === 'EXTERNAL_LINK')
  }, [skippedQuestions])

  function handleSubmitWithGuard() {
    if (skippedQuestions.length > 0) {
      setGuardOpen(true)
      return
    }
    handleSubmit()
  }

  return {
    answers,
    isSubmitting,
    isSubmittingRef,
    resultScore,
    resultDetails,
    showResultModal,
    setShowResultModal,
    guardOpen,
    setGuardOpen,
    skippedQuestions,
    hasExternalLinkSkipped,
    parsonLines,
    handleMCQChange,
    handleTextChange,
    handleParsonDragEnd,
    handleEditorMount,
    handleSubmit,
    handleSubmitWithGuard,
    isQuestionAnswered
  }
}

