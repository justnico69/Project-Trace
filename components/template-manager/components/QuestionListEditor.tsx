import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { PlusIcon, TrashIcon, XIcon } from 'lucide-react'
import { QuestionType, Question } from '../../template-manager'
import { McqQuestionEditor } from './question-editors/McqQuestionEditor'
import { ParsonsQuestionEditor } from './question-editors/ParsonsQuestionEditor'
import { DebugQuestionEditor } from './question-editors/DebugQuestionEditor'
import { EssayQuestionEditor } from './question-editors/EssayQuestionEditor'
import { ExternalLinkQuestionEditor } from './question-editors/ExternalLinkQuestionEditor'

const PART_LABELS: Record<QuestionType, string> = {
  MCQ: 'Multiple Choice',
  PARSON: "Parson's Problem",
  DEBUG: 'Debugging',
  ESSAY: 'Essay',
  EXTERNAL_LINK: 'Document / Link',
}

interface QuestionListEditorProps {
  questions: Question[]
  enabledParts: QuestionType[]
  activeTab: QuestionType
  timingMode: 'none' | 'per_type' | 'per_question' | 'entire_quiz'
  setActiveTab: (tab: QuestionType) => void
  disablePart: (type: QuestionType) => void
  addQuestion: (type: QuestionType) => void
  removeQuestion: (id: string) => void
  updateQuestion: (id: string, field: string, value: any) => void
  updateOption: (id: string, optIndex: number, value: string) => void
}

export function QuestionListEditor({
  questions,
  enabledParts,
  activeTab,
  timingMode,
  setActiveTab,
  disablePart,
  addQuestion,
  removeQuestion,
  updateQuestion,
  updateOption
}: QuestionListEditorProps) {
  const questionsForActiveTab = questions.filter(q => q.type === activeTab)

  return (
    <div className="flex-1 flex flex-col min-w-0 border-r bg-muted/5">
      {/* Tabs for enabled parts */}
      <div className="px-6 pt-4 border-b bg-card flex items-center gap-1 overflow-x-auto shrink-0">
        {enabledParts.map(tab => (
          <div key={tab} className="flex items-center">
            <button
              onClick={() => setActiveTab(tab)}
              className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab 
                  ? 'border-primary text-foreground' 
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {PART_LABELS[tab]}
              <span className="ml-2 text-xs text-muted-foreground">
                ({questions.filter(q => q.type === tab).length})
              </span>
            </button>
            {tab !== 'MCQ' && (
              <button
                onClick={() => disablePart(tab)}
                className="pb-3 text-muted-foreground hover:text-red-500 transition-colors"
                title={`Remove ${PART_LABELS[tab]} part`}
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
      
      {/* Questions for active tab */}
      <div className="flex-1 overflow-auto p-6 space-y-6">
        {questionsForActiveTab.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground border-2 border-dashed rounded-xl p-12">
            <p className="font-medium">No {PART_LABELS[activeTab]} questions yet.</p>
            <p className="text-sm mt-1 mb-4">Click the button below to add your first question.</p>
            <Button variant="outline" onClick={() => addQuestion(activeTab)}>
              <PlusIcon className="size-4 mr-2" /> Add {PART_LABELS[activeTab]} Question
            </Button>
          </div>
        ) : (
          <>
            {questionsForActiveTab.map((q, index) => (
              <div key={q.id} className="p-5 border rounded-xl bg-card relative shadow-sm">
                <div className="flex justify-between items-start mb-4 gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-muted-foreground mt-1">
                    Question {index + 1}
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {timingMode === 'per_question' && (
                      <div className="flex items-center gap-1.5 bg-muted/50 px-2 py-1 rounded-md border">
                        <label className="text-xs font-medium text-muted-foreground">Time (sec):</label>
                        <Input 
                          type="number" 
                          className="w-16 h-7 text-xs px-2" 
                          value={q.duration || 60} 
                          onChange={e => updateQuestion(q.id, 'duration', parseInt(e.target.value) || 60)}
                        />
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 bg-muted/50 px-2 py-1 rounded-md border">
                      <label className="text-xs font-medium text-muted-foreground">Points:</label>
                      <Input 
                        type="number" 
                        min={1}
                        max={100}
                        className="w-16 h-7 text-xs px-2" 
                        value={q.maxScore ?? 1} 
                        onChange={e => updateQuestion(q.id, 'maxScore', Math.max(1, parseInt(e.target.value) || 1))}
                      />
                    </div>
                    <Button variant="ghost" size="sm" className="text-red-500 h-8 px-2" onClick={() => removeQuestion(q.id)}>
                      <TrashIcon className="size-4" />
                    </Button>
                  </div>
                </div>

                {/* Common Prompt */}
                <div className="mb-4">
                  <label className="text-sm font-medium mb-1.5 block">Prompt / Instructions</label>
                  <Textarea 
                    placeholder="Type the question prompt here..." 
                    value={q.prompt}
                    onChange={e => updateQuestion(q.id, 'prompt', e.target.value)}
                    rows={2}
                  />
                </div>

                {q.type === 'MCQ' && (
                  <McqQuestionEditor question={q} onUpdateQuestion={updateQuestion} onUpdateOption={updateOption} />
                )}
                {q.type === 'PARSON' && (
                  <ParsonsQuestionEditor question={q} onUpdateQuestion={updateQuestion} />
                )}
                {q.type === 'DEBUG' && (
                  <DebugQuestionEditor question={q} onUpdateQuestion={updateQuestion} />
                )}
                {q.type === 'ESSAY' && (
                  <EssayQuestionEditor question={q} onUpdateQuestion={updateQuestion} />
                )}
                {q.type === 'EXTERNAL_LINK' && (
                  <ExternalLinkQuestionEditor question={q} onUpdateQuestion={updateQuestion} />
                )}
              </div>
            ))}

            <div className="flex justify-center pt-2">
              <Button variant="outline" onClick={() => addQuestion(activeTab)}>
                <PlusIcon className="size-4 mr-2" /> Add {PART_LABELS[activeTab]} Question
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
