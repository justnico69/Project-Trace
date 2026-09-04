'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

// Hooks
import { useAntiCheatMonitor } from './activity-viewer/hooks/useAntiCheatMonitor'
import { useActivitySubmission } from './activity-viewer/hooks/useActivitySubmission'
import { useActivityTimer } from './activity-viewer/hooks/useActivityTimer'
import { useMobileQuizLock } from './activity-viewer/hooks/useMobileQuizLock'

// Components
import { StartConfirmationModal } from './activity-viewer/components/StartConfirmationModal'
import { FocusLostWarningModal } from './activity-viewer/components/FocusLostWarningModal'
import { ResultScoreModal } from './activity-viewer/components/ResultScoreModal'
import { SubmissionGuardDialog } from './activity-viewer/components/SubmissionGuardDialog'
import { ActivityHeader } from './activity-viewer/components/ActivityHeader'
import { McqQuestionViewer } from './activity-viewer/components/question-viewers/McqQuestionViewer'
import { ParsonsQuestionViewer } from './activity-viewer/components/question-viewers/ParsonsQuestionViewer'
import { MonacoDebugViewer } from './activity-viewer/components/question-viewers/MonacoDebugViewer'
import { EssayQuestionViewer } from './activity-viewer/components/question-viewers/EssayQuestionViewer'
import { ExternalLinkQuestionViewer } from './activity-viewer/components/question-viewers/ExternalLinkQuestionViewer'
import { ErrorBoundary } from '@/components/ui/error-boundary'

import { ActivityDraftData } from './activity-viewer/hooks/useActivitySubmission'

export interface Question {
  id: string
  type: 'MCQ' | 'PARSON' | 'DEBUG' | 'ESSAY' | 'EXTERNAL_LINK'
  prompt: string
  options?: string[]
  correctIndex?: number
  correctCode?: string
  buggyCode?: string
  correctedCode?: string
  errorLine?: number
  errorOutput?: string
  maxScore?: number
  duration?: number
  codeSnippet?: string
  codeLanguage?: string
}

export interface QuizTemplate {
  id: string
  title: string
  description: string | null
  timingMode?: 'none' | 'per_type' | 'per_question' | 'entire_quiz'
  typeTimers?: Record<string, number>
  isSecure?: boolean
  questions: Question[]
}

export type ActivityTemplate = QuizTemplate

export interface Section {
  id: string
  name: string
}

export interface SectionActivity {
  id: string
  templateId: string
  sectionId: string
  template: QuizTemplate
  section: Section
}

interface ActivityViewerProps {
  activity: SectionActivity
  initialDraft?: ActivityDraftData | null
}

export function ActivityViewer({ activity, initialDraft }: ActivityViewerProps) {
  const template = activity.template
  const questions = template.questions

  const isSecure = template.isSecure !== false

  const [currentQuestionIndex, setCurrentQuestionIndex] = React.useState(0)
  const currentQuestion = questions[currentQuestionIndex]
  const isSubmittingRef = React.useRef(false)

  const {
    startConfirmed,
    setStartConfirmed,
    focusLost,
    setFocusLost,
    focusLostReported,
    violationCount,
  } = useAntiCheatMonitor(isSubmittingRef, isSecure, initialDraft?.violationCount || 0, activity.id)

  const [partnerIds, setPartnerIds] = React.useState<string[]>([])

  const {
    answers,
    isSubmitting,
    resultScore,
    resultDetails,
    showResultModal,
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
  } = useActivitySubmission(activity, questions, focusLostReported, violationCount, isSubmittingRef, initialDraft, startConfirmed, partnerIds)

  useMobileQuizLock(startConfirmed && !showResultModal && isSecure)

  const handleNextOrSubmit = React.useCallback(async () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => {
        if (prev < questions.length - 1) return prev + 1
        return prev
      })
    } else {
      handleSubmitWithGuard()
    }
  }, [currentQuestionIndex, questions.length, handleSubmitWithGuard])

  const {
    timingMode,
    typeTimeRemaining,
    questionTimeRemaining,
    entireQuizTimeRemaining,
    formatTime
  } = useActivityTimer(
    template,
    questions,
    startConfirmed,
    currentQuestionIndex,
    showResultModal,
    handleNextOrSubmit,
    handleSubmit,
    activity.id
  )

  function handlePreviousQuestion() {
    if (currentQuestionIndex > 0) {
      if (timingMode === 'entire_quiz') {
        setCurrentQuestionIndex(currentQuestionIndex - 1)
        return
      }

      // Find the previous question that hasn't timed out
      let targetIndex = currentQuestionIndex - 1
      while (targetIndex >= 0) {
        const q = questions[targetIndex]
        let canGo = true
        if (timingMode === 'per_type') {
          const t = typeTimeRemaining[q.type]
          if (t === 0) canGo = false
        } else if (timingMode === 'per_question') {
          const t = questionTimeRemaining[q.id]
          if (t === 0) canGo = false
        }
        
        if (canGo) break
        targetIndex--
      }
      
      if (targetIndex >= 0) {
        setCurrentQuestionIndex(targetIndex)
      }
    }
  }

  const hasValidPrevious = React.useMemo(() => {
    if (currentQuestionIndex === 0) return false
    if (timingMode === 'entire_quiz') return true
    for (let i = currentQuestionIndex - 1; i >= 0; i--) {
      const q = questions[i]
      if (timingMode === 'per_type') {
        const t = typeTimeRemaining[q.type]
        if (t > 0 || t === undefined) return true
      } else if (timingMode === 'per_question') {
        const t = questionTimeRemaining[q.id]
        if (t > 0 || t === undefined) return true
      } else {
        return true
      }
    }
    return false
  }, [currentQuestionIndex, timingMode, questions, questionTimeRemaining, typeTimeRemaining])

  if (!startConfirmed) {
    return <StartConfirmationModal 
      onStart={() => setStartConfirmed(true)} 
      isSecure={isSecure} 
      latePenalty={(activity as any).latePenalty || 0} 
      activity={activity}
      onPartnersSelected={setPartnerIds}
    />
  }

  if (!currentQuestion) return null

  const timeFormatted = timingMode === 'entire_quiz'
    ? formatTime(entireQuizTimeRemaining)
    : timingMode === 'per_type' 
    ? formatTime(typeTimeRemaining[currentQuestion.type] || 0) 
    : formatTime(questionTimeRemaining[currentQuestion.id] ?? (currentQuestion.duration || 60))

  return (
    <div 
      className="max-w-4xl mx-auto space-y-4 sm:space-y-6 md:space-y-8 select-none pb-16 sm:pb-0"
      onCopy={(e) => {
        if (isSecure) {
          e.preventDefault()
          toast.error("Copying quiz content is disabled.")
        }
      }}
      onCut={(e) => {
        if (isSecure) {
          e.preventDefault()
          toast.error("Cutting content is disabled.")
        }
      }}
      onContextMenu={(e) => {
        if (isSecure) {
          // Don't block context menu inside the Parsons drag area — on mobile,
          // long-press is the drag gesture and firing the toast interferes with it.
          const target = e.target as HTMLElement
          if (target.closest('[data-parsons-area]')) return
          e.preventDefault()
          toast.error("Right-click is disabled during the quiz.")
        }
      }}
    >
      <ActivityHeader 
        title={template.title}
        description={template.description}
        currentQuestionIndex={currentQuestionIndex}
        totalQuestions={questions.length}
        currentQuestion={currentQuestion}
        questions={questions}
        isQuestionAnswered={isQuestionAnswered}
        onSelectQuestion={setCurrentQuestionIndex}
        timingMode={timingMode}
        timeFormatted={timeFormatted}
        questionTimeRemaining={questionTimeRemaining}
        typeTimeRemaining={typeTimeRemaining}
      />

      <div className="space-y-6 sm:space-y-12">
        <div key={currentQuestion.id} className="space-y-3 sm:space-y-4 border rounded-xl p-4 sm:p-6 bg-card shadow-sm animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="flex justify-between items-start mb-2 sm:mb-4 border-b pb-3 sm:pb-4 gap-2">
            <h3 className="font-medium text-base sm:text-lg leading-relaxed">
              {currentQuestion.prompt}
            </h3>
            <Badge variant="outline" className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-muted/60 text-muted-foreground shrink-0 mt-0.5">
              {currentQuestion.maxScore || 1} pt{(currentQuestion.maxScore || 1) !== 1 ? 's' : ''}
            </Badge>
          </div>
          
          <ErrorBoundary key={currentQuestion.id} name={`${currentQuestion.type} Question`}>
            {currentQuestion.type === 'MCQ' && (
              <McqQuestionViewer 
                question={currentQuestion}
                selectedOption={typeof answers[currentQuestion.id] === 'number' ? (answers[currentQuestion.id] as number) : undefined}
                onChange={(optIdx) => handleMCQChange(currentQuestion.id, optIdx)}
              />
            )}

            {currentQuestion.type === 'PARSON' && (
              <ParsonsQuestionViewer 
                question={currentQuestion}
                lines={parsonLines[currentQuestion.id]}
                onDragEnd={(e) => handleParsonDragEnd(currentQuestion.id, e)}
              />
            )}

            {currentQuestion.type === 'DEBUG' && (
              <MonacoDebugViewer 
                question={currentQuestion}
                value={typeof answers[currentQuestion.id] === 'string' ? (answers[currentQuestion.id] as string) : ''}
                onChange={(val) => handleTextChange(currentQuestion.id, val)}
                onMount={(editor, monacoInstance) => handleEditorMount(editor, monacoInstance, currentQuestion)}
              />
            )}

            {currentQuestion.type === 'ESSAY' && (
              <EssayQuestionViewer 
                question={currentQuestion}
                value={typeof answers[currentQuestion.id] === 'string' ? (answers[currentQuestion.id] as string) : ''}
                onChange={(val) => handleTextChange(currentQuestion.id, val)}
              />
            )}

            {currentQuestion.type === 'EXTERNAL_LINK' && (
              <ExternalLinkQuestionViewer 
                question={currentQuestion}
                value={typeof answers[currentQuestion.id] === 'string' ? (answers[currentQuestion.id] as string) : ''}
                onChange={(val) => handleTextChange(currentQuestion.id, val)}
              />
            )}
          </ErrorBoundary>
        </div>
      </div>

      <div className="pt-3 pb-3 sm:pb-0 flex flex-row items-center justify-between gap-2 fixed sm:sticky bottom-0 left-0 right-0 sm:bottom-8 bg-background/95 backdrop-blur-md sm:bg-transparent border-t sm:border-none px-4 sm:px-0 z-40 shadow-lg sm:shadow-none">
        <Button 
          variant="outline" 
          onClick={handlePreviousQuestion} 
          disabled={!hasValidPrevious || isSubmitting} 
          size="default"
          className="shadow-sm sm:shadow-md bg-background text-xs sm:text-sm px-3 sm:px-4"
        >
          Previous
        </Button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {currentQuestionIndex < questions.length - 1 && (
            <Button
              variant="outline"
              onClick={handleSubmitWithGuard}
              disabled={isSubmitting}
              size="default"
              className="shadow-sm text-xs sm:text-sm px-2.5 sm:px-4 text-muted-foreground hover:text-foreground bg-background"
            >
              Finish & Submit
            </Button>
          )}
          <Button onClick={handleNextOrSubmit} disabled={isSubmitting} size="default" className="shadow-md text-xs sm:text-sm min-w-24 sm:min-w-32 px-3 sm:px-4">
            {currentQuestionIndex < questions.length - 1 ? 'Next Question' : (isSubmitting ? 'Submitting...' : 'Submit Quiz')}
          </Button>
        </div>
      </div>

      <SubmissionGuardDialog 
        open={guardOpen && !showResultModal}
        skippedQuestions={skippedQuestions.map(sq => {
          const q = questions[sq.index - 1]
          let isTimedOut = false
          if (timingMode === 'per_question' && questionTimeRemaining[q.id] === 0) isTimedOut = true
          if (timingMode === 'per_type' && typeTimeRemaining[q.type] === 0) isTimedOut = true
          return { ...sq, isTimedOut }
        })}
        hasExternalLinkSkipped={hasExternalLinkSkipped}
        onGoBack={(firstSkippedIndex) => {
          setGuardOpen(false)
          setCurrentQuestionIndex(firstSkippedIndex - 1)
        }}
        onSubmitAnyway={() => {
          setGuardOpen(false)
          handleSubmit()
        }}
        onClose={() => setGuardOpen(false)}
      />
      <FocusLostWarningModal open={focusLost && !showResultModal} violationCount={violationCount} onResume={() => setFocusLost(false)} />
      <ResultScoreModal open={showResultModal} resultScore={resultScore} violationCount={violationCount} resultDetails={resultDetails} />
    </div>
  )
}
