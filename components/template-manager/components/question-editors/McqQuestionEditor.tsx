import React from 'react'
import { Input } from '@/components/ui/input'
import { Question } from '../../../template-manager'

interface McqQuestionEditorProps {
  question: Question
  onUpdateQuestion: (id: string, field: string, value: any) => void
  onUpdateOption: (id: string, optIndex: number, value: string) => void
}

export function McqQuestionEditor({
  question,
  onUpdateQuestion,
  onUpdateOption
}: McqQuestionEditorProps) {
  return (
    <div className="space-y-3 p-4 bg-muted/30 rounded-lg border">
      <label className="text-sm font-medium block">Options (Select the correct one)</label>
      {(question.options || []).map((opt: string, optIndex: number) => (
        <div key={optIndex} className="flex items-center gap-3">
          <input 
            type="radio" 
            name={`correct-${question.id}`} 
            checked={question.correctIndex === optIndex}
            onChange={() => onUpdateQuestion(question.id, 'correctIndex', optIndex)}
            className="size-4"
          />
          <Input 
            placeholder={`Option ${optIndex + 1}`} 
            value={opt}
            onChange={e => onUpdateOption(question.id, optIndex, e.target.value)}
            className={question.correctIndex === optIndex ? 'border-green-500' : ''}
          />
        </div>
      ))}
    </div>
  )
}
