import React from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  createQuizTemplateAction,
  deleteQuizTemplateAction,
  updateQuizTemplateAction,
  getQuizTemplateByIdAction
} from '@/app/actions/templates'
import { Template, Question, QuestionType } from '../../template-manager'

export function useTemplateManager(
  templates: Template[],
  questions: Question[],
  setQuestions: (qs: Question[]) => void,
  setEnabledParts: (parts: QuestionType[]) => void,
  setActiveTab: (tab: QuestionType) => void,
  resetQuestions: () => void
) {
  const router = useRouter()
  const [createOpen, setCreateOpen] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [isFetchingTemplate, setIsFetchingTemplate] = React.useState(false)

  // Builder form state
  const [editId, setEditId] = React.useState<string | null>(null)
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [flashcard, setFlashcard] = React.useState('')
  const [week, setWeek] = React.useState<number | ''>('')
  const [timingMode, setTimingMode] = React.useState<'none' | 'per_type' | 'per_question' | 'entire_quiz'>('none')
  const [typeTimers, setTypeTimers] = React.useState<Record<string, number>>({
    MCQ: 180,
    PARSON: 300,
    DEBUG: 600,
    ESSAY: 600,
    entire_quiz: 5400,
  })
  const [category, setCategory] = React.useState('')
  const [isSecure, setIsSecure] = React.useState<boolean>(true)
  const [allowGroupSubmission, setAllowGroupSubmission] = React.useState<boolean>(false)
  const [maxGroupSize, setMaxGroupSize] = React.useState<number>(4)

  function resetBuilder() {
    setEditId(null)
    setTitle('')
    setDescription('')
    setFlashcard('')
    setWeek('')
    setTimingMode('none')
    setTypeTimers({ MCQ: 180, PARSON: 300, DEBUG: 600, ESSAY: 600, entire_quiz: 5400 })
    setCategory('')
    setIsSecure(true)
    setAllowGroupSubmission(false)
    setMaxGroupSize(4)
    resetQuestions()
  }

  async function openEdit(t: Template) {
    try {
      setIsFetchingTemplate(true)
      const res = await getQuizTemplateByIdAction({ templateId: t.id })
      if (!res.success) {
        toast.error(res.error || 'Failed to load template')
        return
      }

      const fullTemplate = res.data
      setEditId(fullTemplate.id)
      setTitle(fullTemplate.title)
      setDescription(fullTemplate.description || '')
      setFlashcard(fullTemplate.flashcard || '')
      setWeek(fullTemplate.week ?? '')
      let parsedTimers: Record<string, number> = { MCQ: 180, PARSON: 300, DEBUG: 600, ESSAY: 600, entire_quiz: 5400 }
      if (fullTemplate.typeTimers) {
        if (typeof fullTemplate.typeTimers === 'string') {
          try {
            parsedTimers = { ...parsedTimers, ...JSON.parse(fullTemplate.typeTimers) }
          } catch {}
        } else if (typeof fullTemplate.typeTimers === 'object') {
          parsedTimers = { ...parsedTimers, ...(fullTemplate.typeTimers as Record<string, number>) }
        }
      }
      setTypeTimers(parsedTimers)
      setCategory((fullTemplate as any).category || '')
      setIsSecure((fullTemplate as any).isSecure ?? true)
      setAllowGroupSubmission((fullTemplate as any).allowGroupSubmission ?? false)
      setMaxGroupSize((fullTemplate as any).maxGroupSize ?? 4)
      setQuestions((fullTemplate.questions as any) || [])

      const types = new Set<QuestionType>(((fullTemplate.questions as any) || []).map((q: Question) => q.type))
      types.add('MCQ')
      const enabled = Array.from(types)
      setEnabledParts(enabled)
      setActiveTab(enabled[0])
      
      setCreateOpen(true)
    } catch (e: any) {
      toast.error('Failed to load template details')
    } finally {
      setIsFetchingTemplate(false)
    }
  }

  async function handleSave() {
    if (!title || questions.length === 0) {
      toast.error('Title and at least one question are required.')
      return
    }

    for (const q of questions) {
      if (!q.prompt && q.type !== 'DEBUG') {
        toast.error('Questions must have a prompt.')
        return
      }
      if (q.type === 'MCQ' && (!q.options || q.options.some((opt: string) => !opt))) {
        toast.error('All multiple choice options must be filled.')
        return
      }
      if (q.type === 'PARSON' && !q.correctCode) {
        toast.error("Parson's problem requires correct code.")
        return
      }
      if (q.type === 'DEBUG' && (!q.buggyCode || !q.correctedCode)) {
        toast.error('Debugging problem requires buggy and corrected code.')
        return
      }
    }

    setIsSaving(true)
    let res;
    const weekValue = week === '' ? null : week
    if (editId) {
      res = await updateQuizTemplateAction({ templateId: editId, title, description, flashcard, week: weekValue, timingMode, typeTimers, category: category || null, isSecure, allowGroupSubmission, maxGroupSize, questions })
    } else {
      res = await createQuizTemplateAction({ title, description, flashcard, week: weekValue, timingMode, typeTimers, category: category || null, isSecure, allowGroupSubmission, maxGroupSize, questions })
    }

    if (res.success) {
      toast.success(editId ? 'Template updated successfully!' : 'Template created successfully!')
      setCreateOpen(false)
      resetBuilder()
      setIsSaving(false)
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to save template')
      setIsSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Are you sure you want to delete this template?')) return
    const res = await deleteQuizTemplateAction({ templateId: id })
    if (res.success) {
      toast.success('Template deleted')
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete template')
    }
  }

  const groupedTemplates = React.useMemo(() => {
    const groups: Record<string, Template[]> = {}
    const others: Template[] = []
    
    templates.forEach(t => {
      let weekNum: number | null | undefined = t.week
      if (weekNum == null) {
        const match = t.title.match(/Week\s*(\d+)/i)
        if (match) weekNum = parseInt(match[1])
      }

      if (weekNum != null) {
        const key = `Week ${weekNum}`
        if (!groups[key]) groups[key] = []
        groups[key].push(t)
      } else {
        others.push(t)
      }
    })
    
    const sortedKeys = Object.keys(groups).sort((a, b) => {
      const numA = parseInt(a.replace('Week ', ''))
      const numB = parseInt(b.replace('Week ', ''))
      return numA - numB
    })
    
    sortedKeys.forEach(k => {
      groups[k].sort((a, b) => a.title.localeCompare(b.title))
    })
    others.sort((a, b) => a.title.localeCompare(b.title))
    
    return { groups, sortedKeys, others }
  }, [templates])

  return {
    createOpen,
    setCreateOpen,
    isSaving,
    isFetchingTemplate,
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
  }
}
