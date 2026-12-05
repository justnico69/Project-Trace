'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { PlusIcon } from 'lucide-react'
import { useQuestionBuilder } from './template-manager/hooks/useQuestionBuilder'
import { useTemplateManager } from './template-manager/hooks/useTemplateManager'
import { TemplateList } from './template-manager/components/TemplateList'
import { TemplateEditorDialog } from './template-manager/components/TemplateEditorDialog'

export type QuestionType = 'MCQ' | 'PARSON' | 'DEBUG' | 'ESSAY' | 'EXTERNAL_LINK'

export interface Question {
  id: string
  type: QuestionType
  prompt: string
  duration?: number
  options?: string[]
  correctIndex?: number
  correctCode?: string
  buggyCode?: string
  correctedCode?: string
  errorOutput?: string
  errorLine?: number
  maxScore?: number
  codeSnippet?: string
  codeLanguage?: string
}

export interface Template {
  id: string
  title: string
  description?: string
  flashcard?: string
  week?: number | null
  timingMode?: 'none' | 'per_type' | 'per_question' | 'entire_quiz'
  typeTimers?: Record<string, number>
  isSecure?: boolean
  allowGroupSubmission?: boolean
  maxGroupSize?: number
  questions?: Question[]
}

interface TemplateManagerProps {
  templates: Template[]
  currentPage?: number
  totalPages?: number
}

export function TemplateManager({ templates, currentPage = 1, totalPages = 1 }: TemplateManagerProps) {
  const {
    questions,
    setQuestions,
    enabledParts,
    setEnabledParts,
    activeTab,
    setActiveTab,
    importOpen,
    setImportOpen,
    jsonString,
    setJsonString,
    enablePart,
    disablePart,
    handleImportJson,
    addQuestion,
    updateQuestion,
    updateOption,
    removeQuestion,
    resetQuestions
  } = useQuestionBuilder()

  const {
    createOpen,
    setCreateOpen,
    isSaving,
    editId,
    title,
    setTitle,
    description,
    setDescription,
    flashcard,
    setFlashcard,
    week,
    setWeek,
    timingMode,
    setTimingMode,
    typeTimers,
    setTypeTimers,
    category,
    setCategory,
    isSecure,
    setIsSecure,
    allowGroupSubmission,
    setAllowGroupSubmission,
    maxGroupSize,
    setMaxGroupSize,
    groupedTemplates,
    openEdit,
    handleSave,
    handleDelete,
    resetBuilder
  } = useTemplateManager(
    templates,
    questions,
    setQuestions,
    setEnabledParts,
    setActiveTab,
    resetQuestions
  )

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      {/* Bleeding Header Banner */}
      <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-green-50/50 via-white to-transparent px-4 py-6 lg:px-6 dark:from-green-950/10 dark:via-zinc-900/50 dark:to-transparent -mx-4 lg:-mx-6 mb-2">
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">Content</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Class Work Templates</h1>
            <p className="text-sm text-muted-foreground">Build reusable activities, quizzes, and classwork for your sections.</p>
          </div>
          
          <Button onClick={() => { setCreateOpen(true); resetBuilder(); }}>
            <PlusIcon className="size-4 mr-2" />
            New Template
          </Button>

          <TemplateEditorDialog 
            open={createOpen}
            onOpenChange={(open) => { setCreateOpen(open); if (!open) resetBuilder(); }}
            editId={editId}
            title={title}
            setTitle={setTitle}
            week={week}
            setWeek={setWeek}
            category={category}
            setCategory={setCategory}
            isSecure={isSecure}
            setIsSecure={setIsSecure}
            allowGroupSubmission={allowGroupSubmission}
            setAllowGroupSubmission={setAllowGroupSubmission}
            maxGroupSize={maxGroupSize}
            setMaxGroupSize={setMaxGroupSize}
            description={description}
            setDescription={setDescription}
            flashcard={flashcard}
            setFlashcard={setFlashcard}
            enabledParts={enabledParts}
            enablePart={enablePart}
            disablePart={disablePart}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            questions={questions}
            addQuestion={addQuestion}
            removeQuestion={removeQuestion}
            updateQuestion={updateQuestion}
            updateOption={updateOption}
            importOpen={importOpen}
            setImportOpen={setImportOpen}
            jsonString={jsonString}
            setJsonString={setJsonString}
            onImportJson={handleImportJson}
            timingMode={timingMode}
            setTimingMode={setTimingMode}
            typeTimers={typeTimers}
            setTypeTimers={setTypeTimers}
            onSave={handleSave}
            isSaving={isSaving}
          />
        </div>
      </div>

      <TemplateList 
        templates={templates}
        groupedTemplates={groupedTemplates}
        currentPage={currentPage}
        totalPages={totalPages}
        onOpenEdit={openEdit}
        onDelete={handleDelete}
      />
    </div>
  )
}
