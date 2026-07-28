import React from 'react'
import Editor, { loader } from '@monaco-editor/react'
import { Question } from '../../../activity-viewer'

loader.config({
  paths: {
    vs: '/monaco/vs',
  },
})

interface MonacoDebugViewerProps {
  question: Question
  value: string
  onChange: (val: string) => void
  onMount: (
    editor: Parameters<NonNullable<React.ComponentProps<typeof Editor>['onMount']>>[0],
    monacoInstance: Parameters<NonNullable<React.ComponentProps<typeof Editor>['onMount']>>[1]
  ) => void
}

export function MonacoDebugViewer({
  question,
  value,
  onChange,
  onMount
}: MonacoDebugViewerProps) {
  return (
    <div className="space-y-3 sm:space-y-4">
      <p className="text-xs sm:text-sm text-muted-foreground">Fix the buggy code below to resolve the terminal error.</p>
      <div className="border rounded-lg overflow-hidden h-[380px] sm:h-[450px]">
        <Editor
          height="100%"
          defaultLanguage="java"
          theme="vs-dark"
          value={value || question.buggyCode}
          onChange={(val) => onChange(val || '')}
          onMount={onMount}
          options={{ minimap: { enabled: false }, fontSize: 13 }}
        />
      </div>
      <div className="bg-black text-red-500 font-mono text-xs sm:text-sm p-3 sm:p-4 rounded-lg border border-black/20 overflow-auto">
        <span className="text-gray-400 select-none">$ javac Main.java</span><br/>
        {question.errorOutput || 'No output trace provided.'}
      </div>
    </div>
  )
}
