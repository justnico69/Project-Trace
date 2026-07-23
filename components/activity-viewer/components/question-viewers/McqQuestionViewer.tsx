import React from 'react'
import { Question } from '../../../activity-viewer'

interface McqQuestionViewerProps {
  question: Question
  selectedOption: number | undefined
  onChange: (optIndex: number) => void
}

export function McqQuestionViewer({
  question,
  selectedOption,
  onChange
}: McqQuestionViewerProps) {
  if (!question.options) return null

  return (
    <div className="space-y-3">
      {question.options.map((opt: string, optIndex: number) => (
        <label 
          key={optIndex} 
          className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition-colors ${
            selectedOption === optIndex ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'
          }`}
        >
          <input 
            type="radio" 
            name={`q-${question.id}`}
            checked={selectedOption === optIndex}
            onChange={() => onChange(optIndex)}
            className="size-4 text-primary"
          />
          <span>{opt}</span>
        </label>
      ))}
    </div>
  )
}
