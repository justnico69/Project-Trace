import React from 'react'
import { toast } from 'sonner'
import { QuestionType, Question } from '../../template-manager'

export function useQuestionBuilder() {
  const [questions, setQuestions] = React.useState<Question[]>([])
  const [enabledParts, setEnabledParts] = React.useState<QuestionType[]>(['MCQ'])
  const [activeTab, setActiveTab] = React.useState<QuestionType>('MCQ')

  // JSON Import state
  const [importOpen, setImportOpen] = React.useState(false)
  const [jsonString, setJsonString] = React.useState('')

  function enablePart(type: QuestionType) {
    setEnabledParts(prev => [...prev, type])
    setActiveTab(type)
  }

  function disablePart(type: QuestionType) {
    if (type === 'MCQ') return // MCQ always stays
    setQuestions(prev => prev.filter(q => q.type !== type))
    setEnabledParts(prev => prev.filter(p => p !== type))
    setActiveTab(enabledParts[0] || 'MCQ')
  }

  function handleImportJson() {
    try {
      const parsed = JSON.parse(jsonString)
      if (!Array.isArray(parsed)) throw new Error('Root must be an array of questions')
      
      const importedTypes = new Set(parsed.map((q: Question) => q.type))
      importedTypes.forEach(t => {
        if (!enabledParts.includes(t as QuestionType)) {
          setEnabledParts(prev => [...prev, t as QuestionType])
        }
      })

      const mapped = parsed.map((q: Question) => {
        const item = {
          ...q,
          id: q.id || crypto.randomUUID(),
          duration: q.duration || 60,
          maxScore: typeof q.maxScore === 'number' ? q.maxScore : 1,
        }
        if (q.type === 'DEBUG') {
          if (q.correctCode !== undefined && q.correctedCode === undefined) {
            item.correctedCode = q.correctCode
          }
          if (q.correctedCode !== undefined && q.correctCode === undefined) {
            item.correctCode = q.correctedCode
          }
        }
        return item
      })

      setQuestions(prev => [...prev, ...mapped])
      toast.success('Successfully imported questions!')
      setImportOpen(false)
      setJsonString('')
    } catch (e: unknown) {
      toast.error('Invalid JSON format: ' + (e instanceof Error ? e.message : String(e)))
    }
  }

  function addQuestion(type: QuestionType) {
    const baseQ = {
      id: crypto.randomUUID(),
      type,
      prompt: '',
      duration: 60,
      maxScore: type === 'ESSAY' || type === 'EXTERNAL_LINK' ? 10 : 1,
    }
    
    let specificFields: Partial<Question> = {}
    if (type === 'MCQ') {
      specificFields = { options: ['', '', '', ''], correctIndex: 0 }
    } else if (type === 'PARSON') {
      specificFields = { correctCode: '' }
    } else if (type === 'DEBUG') {
      specificFields = { buggyCode: '', correctedCode: '', errorOutput: '', errorLine: 1 }
    } else if (type === 'ESSAY') {
      specificFields = { maxScore: 10 }
    } else if (type === 'EXTERNAL_LINK') {
      specificFields = { maxScore: 10 }
    }

    setQuestions([...questions, { ...baseQ, ...specificFields } as Question])
  }

  function updateQuestion(id: string, field: string, value: any) {
    setQuestions(questions.map(q => q.id === id ? { ...q, [field]: value } : q))
  }

  function updateOption(id: string, optIndex: number, value: string) {
    setQuestions(questions.map(q => {
      if (q.id === id) {
        const newOpts = [...(q.options || [])]
        newOpts[optIndex] = value
        return { ...q, options: newOpts }
      }
      return q
    }))
  }

  function removeQuestion(id: string) {
    setQuestions(questions.filter(q => q.id !== id))
  }

  function resetQuestions() {
    setQuestions([])
    setEnabledParts(['MCQ'])
    setActiveTab('MCQ')
  }

  return {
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
  }
}
