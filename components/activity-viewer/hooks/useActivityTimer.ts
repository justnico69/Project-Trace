import React from 'react'
import { Question, ActivityTemplate } from '../../activity-viewer'

export function useActivityTimer(
  template: ActivityTemplate,
  questions: Question[],
  startConfirmed: boolean,
  currentQuestionIndex: number,
  showResultModal: boolean,
  handleNextOrSubmit: () => void
) {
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

  return {
    timingMode,
    typeTimeRemaining,
    questionTimeRemaining,
    formatTime
  }
}
