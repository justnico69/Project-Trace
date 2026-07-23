import React from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Question } from '../../../template-manager'

interface DebugQuestionEditorProps {
  question: Question
  onUpdateQuestion: (id: string, field: string, value: any) => void
}

export function DebugQuestionEditor({
  question,
  onUpdateQuestion
}: DebugQuestionEditorProps) {
  return (
    <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
      <div>
        <label className="text-sm font-medium block mb-1">Buggy Code</label>
        <Textarea 
          className="font-mono text-sm"
          rows={4}
          placeholder="System.out.printl('Missing n');"
          value={question.buggyCode || ''}
          onChange={e => onUpdateQuestion(question.id, 'buggyCode', e.target.value)}
        />
      </div>
      <div>
        <label className="text-sm font-medium block mb-1">Corrected Code (For Auto-grading)</label>
        <Textarea 
          className="font-mono text-sm"
          rows={3}
          placeholder="System.out.println('Fixed');"
          value={question.correctedCode || ''}
          onChange={e => onUpdateQuestion(question.id, 'correctedCode', e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium block mb-1">Error Line #</label>
          <Input 
            type="number" 
            value={question.errorLine || 1} 
            onChange={e => onUpdateQuestion(question.id, 'errorLine', parseInt(e.target.value) || 1)} 
          />
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">Error Trace Output</label>
          <Input 
            className="font-mono text-xs text-red-500"
            placeholder="Exception in thread main..." 
            value={question.errorOutput || ''}
            onChange={e => onUpdateQuestion(question.id, 'errorOutput', e.target.value)}
          />
        </div>
      </div>
    </div>
  )
}
