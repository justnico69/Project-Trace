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
    <div className="space-y-6 p-4 bg-muted/30 rounded-lg border">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Code Snippet (Optional)</label>
          <select
            className="h-8 rounded-md border border-input bg-background px-2 py-1 text-xs"
            value={question.codeLanguage || 'java'}
            onChange={e => onUpdateQuestion(question.id, 'codeLanguage', e.target.value)}
          >
            <option value="java">Java</option>
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="cpp">C++</option>
            <option value="csharp">C#</option>
            <option value="typescript">TypeScript</option>
            <option value="html">HTML</option>
            <option value="css">CSS</option>
            <option value="sql">SQL</option>
          </select>
        </div>
        <textarea
          className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 font-mono"
          placeholder="Paste code snippet here..."
          value={question.codeSnippet || ''}
          onChange={e => onUpdateQuestion(question.id, 'codeSnippet', e.target.value)}
        />
      </div>

      <div className="space-y-3 pt-4 border-t">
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
    </div>
  )
}
