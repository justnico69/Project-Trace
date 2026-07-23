import { useState } from 'react'
import { saveGradebookRecordAction, saveGradebookScoreAction } from '@/app/actions/gradebook'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

export function useGradebookRecords(sectionId: string, initialRecords: any[], initialScores: any[]) {
  const router = useRouter()
  
  const [records, setRecords] = useState<Record<string, any>>(() => {
    const initialMap: Record<string, any> = {}
    initialRecords.forEach((rec) => {
      initialMap[rec.studentId] = rec
    })
    return initialMap
  })

  const [scores, setScores] = useState<any[]>(initialScores)
  const [savingStudents, setSavingStudents] = useState<Record<string, boolean>>({})
  const [selectedDetails, setSelectedDetails] = useState<{ studentId: string; type: 'attendance' | 'quizzes'; period: 'MIDTERM' | 'FINAL' } | null>(null)

  const handleUpdateRecord = async (studentId: string, field: string, value: number | null) => {
    setSavingStudents(prev => ({ ...prev, [studentId]: true }))
    try {
      const res = await saveGradebookRecordAction({
        sectionId,
        studentId,
        [field]: value,
      })
      if (res.success) {
        setRecords(prev => ({
          ...prev,
          [studentId]: {
            ...prev[studentId],
            [field]: value
          }
        }))
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to save record')
      }
    } catch (e) {
      toast.error('An error occurred while saving.')
    } finally {
      setSavingStudents(prev => ({ ...prev, [studentId]: false }))
    }
  }

  const handleOverrideFinalGrade = async (studentId: string, value: string | null) => {
    setSavingStudents(prev => ({ ...prev, [studentId]: true }))
    try {
      const res = await saveGradebookRecordAction({
        sectionId,
        studentId,
        finalGradeOverride: value,
      })
      if (res.success) {
        setRecords(prev => ({
          ...prev,
          [studentId]: {
            ...prev[studentId],
            finalGradeOverride: value
          }
        }))
        toast.success('Final grade override updated')
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to save override')
      }
    } catch (e) {
      toast.error('An error occurred while saving.')
    } finally {
      setSavingStudents(prev => ({ ...prev, [studentId]: false }))
    }
  }

  const handleUpdateScore = async (studentId: string, columnId: string, score: number | null) => {
    setSavingStudents(prev => ({ ...prev, [studentId]: true }))
    try {
      const res = await saveGradebookScoreAction({
        sectionId,
        studentId,
        columnId,
        score
      })
      
      if (res.success) {
        setScores(prev => {
          const existingIdx = prev.findIndex(s => s.columnId === columnId && s.studentId === studentId)
          const newScores = [...prev]
          if (existingIdx >= 0) {
            newScores[existingIdx] = { ...newScores[existingIdx], score }
          } else {
            newScores.push({ columnId, studentId, score })
          }
          return newScores
        })
        router.refresh()
      } else {
        toast.error(res.error || 'Failed to save score')
      }
    } catch (e) {
      toast.error('An error occurred while saving score.')
    } finally {
      setSavingStudents(prev => ({ ...prev, [studentId]: false }))
    }
  }

  return {
    records,
    scores,
    savingStudents,
    selectedDetails,
    setSelectedDetails,
    handleUpdateRecord,
    handleOverrideFinalGrade,
    handleUpdateScore
  }
}
