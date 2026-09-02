'use client'

import React, { useState } from 'react'
import { CodeIcon, CheckIcon, CopyIcon } from 'lucide-react'
import { toast } from 'sonner'

interface QuestionCodeSnippetProps {
  codeSnippet?: string | null
  codeLanguage?: string | null
  className?: string
}

export function QuestionCodeSnippet({
  codeSnippet,
  codeLanguage,
  className = '',
}: QuestionCodeSnippetProps) {
  const [hasCopied, setHasCopied] = useState(false)

  if (!codeSnippet || !codeSnippet.trim()) {
    return null
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet)
      setHasCopied(true)
      toast.success('Code copied to clipboard')
      setTimeout(() => setHasCopied(false), 2000)
    } catch {
      toast.error('Failed to copy code')
    }
  }

  return (
    <div
      className={`border rounded-lg sm:rounded-xl overflow-hidden bg-zinc-950/95 shadow-inner border-zinc-800/80 min-w-0 ${className}`}
    >
      <div className="flex items-center justify-between px-3 py-1.5 sm:py-2 bg-zinc-900 border-b border-zinc-800 text-xs font-mono text-zinc-400 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <CodeIcon className="size-3.5 text-zinc-400 shrink-0" />
          <span className="uppercase tracking-wider font-semibold text-[11px] text-zinc-300 truncate">
            {codeLanguage || 'Code'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 px-2 py-0.5 rounded transition-colors"
          title="Copy code"
        >
          {hasCopied ? (
            <>
              <CheckIcon className="size-3 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copied</span>
            </>
          ) : (
            <>
              <CopyIcon className="size-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="p-3 sm:p-4 text-zinc-100 font-mono text-xs sm:text-[13px] overflow-x-auto overflow-y-auto max-h-[380px] whitespace-pre leading-relaxed select-text min-w-0">
        <code>{codeSnippet}</code>
      </pre>
    </div>
  )
}
