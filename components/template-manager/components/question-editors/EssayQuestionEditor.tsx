import React from 'react'
import { Input } from '@/components/ui/input'
import { Question } from '../../../template-manager'

interface EssayQuestionEditorProps {
  question: Question
  onUpdateQuestion: (id: string, field: string, value: any) => void
}

export function EssayQuestionEditor({
  question,
  onUpdateQuestion
}: EssayQuestionEditorProps) {
  return (
    <div className="space-y-3 p-4 bg-muted/30 rounded-lg border">
      <label className="text-sm font-medium block">Max Score</label>
      <Input 
        type="number" 
        className="w-32"
        value={question.maxScore || 10}
        onChange={e => onUpdateQuestion(question.id, 'maxScore', parseInt(e.target.value) || 10)}
      />
      <p className="text-xs text-muted-foreground">This question will be flagged for manual grading.</p>
    </div>
  )
}
