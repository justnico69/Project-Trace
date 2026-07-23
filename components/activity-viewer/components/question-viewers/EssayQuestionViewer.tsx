import React from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Question } from '../../../activity-viewer'

interface EssayQuestionViewerProps {
  question: Question
  value: string
  onChange: (val: string) => void
}

export function EssayQuestionViewer({
  question,
  value,
  onChange
}: EssayQuestionViewerProps) {
  return (
    <div className="space-y-2">
      <Textarea 
        placeholder="Type your essay answer here..."
        className="min-h-[200px]"
        value={value || ''}
        onChange={e => onChange(e.target.value)}
      />
      <p className="text-xs text-muted-foreground text-right">Max Score: {question.maxScore} pts (Manually graded)</p>
    </div>
  )
}
