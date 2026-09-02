import React from 'react'
import { Question } from '../../../activity-viewer'

import Editor from '@monaco-editor/react'
import { CodeIcon } from 'lucide-react'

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

  // Calculate approximate height for the code editor based on line count, max 400px
  const lineCount = (question.codeSnippet || '').split('\n').length
  const editorHeight = Math.min(400, Math.max(120, lineCount * 22 + 20))

  return (
    <div className="space-y-6">
      {question.codeSnippet && question.codeSnippet.trim() !== '' && (
        <div className="border rounded-xl overflow-hidden bg-zinc-950/80 shadow-inner">
          <div className="flex items-center gap-2 px-3 py-2 bg-zinc-900 border-b border-zinc-800 text-xs font-mono text-zinc-400">
            <CodeIcon className="size-3.5" />
            <span className="uppercase tracking-wider">{question.codeLanguage || 'java'}</span>
          </div>
          <Editor
            height={`${editorHeight}px`}
            language={(question.codeLanguage || 'java').toLowerCase()}
            theme="vs-dark"
            value={question.codeSnippet}
            options={{ 
              minimap: { enabled: false }, 
              fontSize: 13, 
              readOnly: true,
              domReadOnly: true,
              scrollBeyondLastLine: false,
              contextmenu: false,
              wordWrap: 'on'
            }}
          />
        </div>
      )}

      <div className="space-y-3">
        {question.options.map((opt: string, optIndex: number) => (
          <label 
            key={optIndex} 
            className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all duration-200 ${
              selectedOption === optIndex 
                ? 'border-primary bg-primary/5 ring-1 ring-primary shadow-sm' 
                : 'hover:bg-muted/50 hover:border-border/80 bg-card'
            }`}
          >
            <div className="pt-0.5">
              <input 
                type="radio" 
                value={optIndex.toString()}
                name={`q-${question.id}`}
                checked={selectedOption === optIndex}
                onChange={() => onChange(optIndex)}
                onKeyDown={(e) => {
                  // Prevent arrow keys from changing the selected radio button natively
                  // This stops users from accidentally changing answers when trying to scroll or navigate
                  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                    e.preventDefault();
                  }
                }}
                className="size-4.5 text-primary cursor-pointer"
              />
            </div>
            <span className="text-sm sm:text-base leading-relaxed font-medium">{opt}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
