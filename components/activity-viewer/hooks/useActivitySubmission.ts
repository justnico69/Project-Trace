import React from 'react'
import { submitActivityAction } from '@/app/actions/student'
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

export function useActivitySubmission(
  activity: SectionActivity,
  questions: Question[],
  focusLostReported: boolean,
  violationCount: number = 0,
  externalSubmittingRef?: React.RefObject<boolean>
) {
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

  const [answers, setAnswers] = React.useState<Record<string, string | number | string[]>>(() => {
    const initialAnswers: Record<string, string | number | string[]> = {}
    questions.forEach(q => {
      if (q.type === 'DEBUG') {
        initialAnswers[q.id] = q.buggyCode || ''
      } else if (q.type === 'PARSON' && parsonLines[q.id]) {
        initialAnswers[q.id] = parsonLines[q.id].map(l => l.content)
      }
    })
    return initialAnswers
  })

  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const localSubmittingRef = React.useRef(false)
  const isSubmittingRef = externalSubmittingRef || localSubmittingRef
  const [resultScore, setResultScore] = React.useState<number | null>(null)
  const [showResultModal, setShowResultModal] = React.useState(false)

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
      violationCount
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

  function isQuestionAnswered(q: Question): boolean {
    const ans = answers[q.id]
    if (ans === undefined || ans === null || ans === '') return false
    if (q.type === 'MCQ') return typeof ans === 'number'
    if (q.type === 'ESSAY') return typeof ans === 'string' && ans.trim().length > 0
    if (q.type === 'DEBUG') return typeof ans === 'string' && ans !== q.buggyCode
    if (q.type === 'PARSON') return Array.isArray(ans) && ans.length > 0
    return true
  }

  return {
    answers,
    isSubmitting,
    isSubmittingRef,
    resultScore,
    showResultModal,
    setShowResultModal,
    parsonLines,
    handleMCQChange,
    handleTextChange,
    handleParsonDragEnd,
    handleEditorMount,
    handleSubmit,
    isQuestionAnswered
  }
}
