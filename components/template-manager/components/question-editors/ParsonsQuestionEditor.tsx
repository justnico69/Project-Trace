import React from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Question } from '../../../template-manager'

interface ParsonsQuestionEditorProps {
  question: Question
  onUpdateQuestion: (id: string, field: string, value: any) => void
}

export function ParsonsQuestionEditor({
  question,
  onUpdateQuestion
}: ParsonsQuestionEditorProps) {
  return (
    <div className="space-y-3 p-4 bg-muted/30 rounded-lg border">
      <label className="text-sm font-medium block">Correct Code (Will be scrambled for students)</label>
      <Textarea 
        className="font-mono text-sm"
        rows={6}
        placeholder={"public class Main {\n  public static void main(String[] args) {\n    System.out.println(1);\n  }\n}"}
        value={question.correctCode || ''}
        onChange={e => onUpdateQuestion(question.id, 'correctCode', e.target.value)}
      />
    </div>
  )
}
