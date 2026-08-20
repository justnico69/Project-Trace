import React from 'react'
import { Input } from '@/components/ui/input'
import { Question } from '../../../template-manager'
import { LinkIcon } from 'lucide-react'

interface ExternalLinkQuestionEditorProps {
  question: Question
  onUpdateQuestion: (id: string, field: string, value: any) => void
}

export function ExternalLinkQuestionEditor({
  question,
  onUpdateQuestion
}: ExternalLinkQuestionEditorProps) {
  return (
    <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <LinkIcon className="size-4 text-primary" />
        <span>Document / Link Submission Settings</span>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground block">Max Score</label>
        <Input 
          type="number" 
          className="w-32"
          value={question.maxScore || 10}
          onChange={e => onUpdateQuestion(question.id, 'maxScore', parseInt(e.target.value) || 10)}
        />
      </div>

      <div className="p-3 bg-background rounded-md border text-xs text-muted-foreground space-y-1">
        <p className="font-medium text-foreground">💡 Instructor Note:</p>
        <p>Students will be provided with an input field to submit their Google Docs / Drive or repository link. This question will be held for manual scoring in your Gradebook Review Modal.</p>
      </div>
    </div>
  )
}
