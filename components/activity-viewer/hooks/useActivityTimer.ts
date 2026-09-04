import React from 'react'
import { toast } from 'sonner'
import { Question, ActivityTemplate } from '../../activity-viewer'

export function useActivityTimer(
  template: ActivityTemplate,
  questions: Question[],
  startConfirmed: boolean,
  currentQuestionIndex: number,
  showResultModal: boolean,
  handleNextOrSubmit: () => void,
  handleSubmit?: () => void,
  activityId?: string
) {
  const timingMode = template.timingMode || 'none'

  // Safely parse typeTimers whether it's an object or JSON string
  let parsedTimers: Record<string, number> = {}
  if (typeof template.typeTimers === 'string') {
    try {
      parsedTimers = JSON.parse(template.typeTimers)
    } catch {}
  } else if (template.typeTimers && typeof template.typeTimers === 'object') {
    parsedTimers = template.typeTimers as Record<string, number>
  }

  const [typeTimeRemaining, setTypeTimeRemaining] = React.useState<Record<string, number>>(parsedTimers)
  const [questionTimeRemaining, setQuestionTimeRemaining] = React.useState<Record<string, number>>(() => {
    const qMap: Record<string, number> = {}
    questions.forEach(q => {
      qMap[q.id] = q.duration || 60
    })
    return qMap
  })

  // Entire quiz timer calculation
  let totalExamSeconds = parsedTimers['entire_quiz'] || 5400
  // Defensive guard: if entire_quiz was saved as raw minutes (e.g., 90 or <= 300), convert to seconds
  if (totalExamSeconds > 0 && totalExamSeconds <= 300) {
    totalExamSeconds = totalExamSeconds * 60
  }
  if (totalExamSeconds <= 0) {
    totalExamSeconds = 5400 // Default 90 minutes (1h 30m)
  }

  const storageKey = activityId ? `trace_exam_end_${activityId}` : `trace_exam_end_${template.id}`

  const [entireQuizTimeRemaining, setEntireQuizTimeRemaining] = React.useState<number>(() => {
    if (timingMode !== 'entire_quiz') return totalExamSeconds
    if (typeof window !== 'undefined') {
      try {
        const savedEnd = sessionStorage.getItem(storageKey)
        if (savedEnd) {
          const endMs = parseInt(savedEnd, 10)
          // If stored timestamp is still valid in the future, resume remaining time!
          if (!isNaN(endMs) && endMs > Date.now()) {
            return Math.max(0, Math.ceil((endMs - Date.now()) / 1000))
          } else {
            // Stale expired timestamp from a previous test run, clean it up
            sessionStorage.removeItem(storageKey)
          }
        }
      } catch {
        // Ignore storage access errors
      }
    }
    return totalExamSeconds
  })

  const typeTimeRemainingRef = React.useRef(typeTimeRemaining)
  const questionTimeRemainingRef = React.useRef(questionTimeRemaining)
  const entireQuizTimeRemainingRef = React.useRef(entireQuizTimeRemaining)

  React.useEffect(() => {
    typeTimeRemainingRef.current = typeTimeRemaining
    questionTimeRemainingRef.current = questionTimeRemaining
    entireQuizTimeRemainingRef.current = entireQuizTimeRemaining
  }, [typeTimeRemaining, questionTimeRemaining, entireQuizTimeRemaining])

  const currentQuestion = questions[currentQuestionIndex]

  const handleNextOrSubmitRef = React.useRef<() => void>(() => {})
  const handleSubmitRef = React.useRef<(() => void) | undefined>(handleSubmit)
  React.useEffect(() => {
    handleNextOrSubmitRef.current = handleNextOrSubmit
    handleSubmitRef.current = handleSubmit
  })

  const hasAutoSubmittedRef = React.useRef(false)

  // Track questions or types whose timers already auto-advanced so we don't
  // re-fire handleNextOrSubmit when the student navigates back to them.
  const expiredQuestionsRef = React.useRef<Set<string>>(new Set())
  const expiredTypesRef = React.useRef<Set<string>>(new Set())

  // Initialize or restore target end timestamp once startConfirmed is true
  React.useEffect(() => {
    if (!startConfirmed || timingMode !== 'entire_quiz' || typeof window === 'undefined') return

    try {
      const savedEnd = sessionStorage.getItem(storageKey)
      let needsInit = true
      if (savedEnd) {
        const endMs = parseInt(savedEnd, 10)
        if (!isNaN(endMs) && endMs > Date.now()) {
          needsInit = false
        }
      }
      if (needsInit) {
        const durationToUse = entireQuizTimeRemainingRef.current > 0 ? entireQuizTimeRemainingRef.current : totalExamSeconds
        const endTimestamp = Date.now() + durationToUse * 1000
        sessionStorage.setItem(storageKey, endTimestamp.toString())
      }
    } catch {
      // Ignore sessionStorage issues
    }
  }, [startConfirmed, timingMode, storageKey, totalExamSeconds])

  // Clear storage when modal shown (quiz completed)
  React.useEffect(() => {
    if (showResultModal && typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem(storageKey)
      } catch {
        // Ignore
      }
    }
  }, [showResultModal, storageKey])

  React.useEffect(() => {
    if (!startConfirmed || timingMode === 'none' || !currentQuestion || showResultModal) return

    // If this question or type already expired once, don't restart the auto-skip timer.
    if (timingMode === 'per_question' && expiredQuestionsRef.current.has(currentQuestion.id)) {
      return
    }
    if (timingMode === 'per_type' && expiredTypesRef.current.has(currentQuestion.type)) {
      return
    }

    const timer = setInterval(() => {
      if (timingMode === 'entire_quiz') {
        // Compute against target timestamp if available to prevent drift over 1hr 30min+
        let left: number
        if (typeof window !== 'undefined') {
          const savedEnd = sessionStorage.getItem(storageKey)
          if (savedEnd) {
            const endMs = parseInt(savedEnd, 10)
            if (!isNaN(endMs)) {
              left = Math.max(0, Math.ceil((endMs - Date.now()) / 1000))
            } else {
              left = Math.max(0, entireQuizTimeRemainingRef.current - 1)
            }
          } else {
            left = Math.max(0, entireQuizTimeRemainingRef.current - 1)
          }
        } else {
          left = Math.max(0, entireQuizTimeRemainingRef.current - 1)
        }

        setEntireQuizTimeRemaining(left)

        if (left <= 0) {
          clearInterval(timer)
          if (!hasAutoSubmittedRef.current) {
            hasAutoSubmittedRef.current = true
            toast.warning('Time is up! Your exam is being automatically submitted.')
            if (handleSubmitRef.current) {
              handleSubmitRef.current()
            } else {
              handleNextOrSubmitRef.current()
            }
          }
        }
      } else if (timingMode === 'per_type') {
        const currentLeft = typeTimeRemainingRef.current[currentQuestion.type] ?? 0
        if (currentLeft <= 1) {
          expiredTypesRef.current.add(currentQuestion.type)
          setTypeTimeRemaining(prev => ({ ...prev, [currentQuestion.type]: 0 }))
          handleNextOrSubmitRef.current()
        } else {
          setTypeTimeRemaining(prev => ({ ...prev, [currentQuestion.type]: currentLeft - 1 }))
        }
      } else if (timingMode === 'per_question') {
        const currentLeft = questionTimeRemainingRef.current[currentQuestion.id] ?? (currentQuestion.duration || 60)
        if (currentLeft <= 1) {
          expiredQuestionsRef.current.add(currentQuestion.id)
          setQuestionTimeRemaining(prev => ({ ...prev, [currentQuestion.id]: 0 }))
          handleNextOrSubmitRef.current()
        } else {
          setQuestionTimeRemaining(prev => ({ ...prev, [currentQuestion.id]: currentLeft - 1 }))
        }
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [startConfirmed, timingMode, currentQuestionIndex, currentQuestion, showResultModal, storageKey])

  function formatTime(sec: number): string {
    if (sec < 0) sec = 0
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    const s = sec % 60

    if (h > 0) {
      return `${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`
    }
    return `${m}m ${s.toString().padStart(2, '0')}s`
  }

  return {
    timingMode,
    typeTimeRemaining,
    questionTimeRemaining,
    entireQuizTimeRemaining,
    formatTime
  }
}
