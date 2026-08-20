import React from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Question } from '../../../activity-viewer'
import { ExternalLinkIcon, LinkIcon, CheckCircle2Icon } from 'lucide-react'

interface ExternalLinkQuestionViewerProps {
  question: Question
  value: string
  onChange: (val: string) => void
}

function isValidHttpUrl(string: string) {
  let url;
  try {
    url = new URL(string);
  } catch (_) {
    return false;  
  }
  return url.protocol === "http:" || url.protocol === "https:";
}

export function ExternalLinkQuestionViewer({
  question,
  value,
  onChange
}: ExternalLinkQuestionViewerProps) {
  const isValidUrl = isValidHttpUrl(value)

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-xs sm:text-sm font-semibold flex items-center gap-1.5 text-foreground">
          <LinkIcon className="size-4 text-primary" />
          <span>Document / Output URL</span>
        </label>
        
        <div className="flex gap-2 items-center">
          <Input 
            type="url"
            placeholder="https://docs.google.com/document/d/..."
            className="flex-1 font-mono text-xs sm:text-sm h-10"
            value={value || ''}
            onChange={e => onChange(e.target.value)}
          />
          {isValidUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 px-3 shrink-0 gap-1.5 text-xs text-primary border-primary/30 hover:bg-primary/10"
              onClick={() => window.open(value, '_blank', 'noopener,noreferrer')}
            >
              <ExternalLinkIcon className="size-3.5" />
              <span>Test Link</span>
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-lg border bg-muted/40 p-3.5 space-y-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2 text-foreground font-medium">
          <CheckCircle2Icon className="size-4 text-emerald-600 dark:text-emerald-400" />
          <span>Submission Instructions:</span>
        </div>
        <ul className="list-disc list-inside space-y-1 ml-1 text-muted-foreground">
          <li>Ensure your document link is set to <strong>"Anyone with the link can view"</strong> so your instructor can access it.</li>
          <li>Make sure your code and console output screenshots are clearly included in the document.</li>
        </ul>
      </div>

      <p className="text-xs text-muted-foreground text-right">
        Max Score: {question.maxScore || 10} pts (Manually graded)
      </p>
    </div>
  )
}
