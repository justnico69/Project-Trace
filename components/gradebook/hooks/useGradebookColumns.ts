import { useState } from 'react'
import { createGradebookColumnAction, deleteGradebookColumnAction } from '@/app/actions/gradebook'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

export function useGradebookColumns(sectionId: string, initialColumns: any[]) {
  const router = useRouter()
  const [columns, setColumns] = useState<any[]>(initialColumns)

  // Add Column Modal State
  const [addColumnOpen, setAddColumnOpen] = useState(false)
  const [newColName, setNewColName] = useState('')
  const [newColMaxScore, setNewColMaxScore] = useState<number>(50)
  const [newColWeight, setNewColWeight] = useState<number>(15)
  const [newColPeriod, setNewColPeriod] = useState<'MIDTERM' | 'FINAL'>('MIDTERM')
  const [isAddingCol, setIsAddingCol] = useState(false)

  const handleAddColumn = async () => {
    if (!newColName) {
      toast.error('Column name is required.')
      return
    }
    setIsAddingCol(true)
    const res = await createGradebookColumnAction({
      sectionId,
      name: newColName,
      maxScore: newColMaxScore,
      weight: newColWeight,
      period: newColPeriod,
    })
    if (res.success) {
      if (res.data?.column) {
        toast.success(`Column "${newColName}" created successfully!`)
        setColumns(prev => [...prev, res.data!.column])
        setAddColumnOpen(false)
        setNewColName('')
        setNewColMaxScore(50)
        setNewColWeight(15)
        router.refresh()
      } else {
        toast.error('Failed to create column: Column was not returned.')
      }
    } else {
      toast.error(res.error || 'Failed to create column')
    }
    setIsAddingCol(false)
  }

  const handleDeleteColumn = async (columnId: string, columnName: string) => {
    if (!window.confirm(`Are you sure you want to delete the column "${columnName}"? This will delete all student scores associated with it.`)) return
    
    const res = await deleteGradebookColumnAction({ sectionId, columnId })
    if (res.success) {
      toast.success(`Column "${columnName}" deleted.`)
      setColumns(prev => prev.filter(c => c.id !== columnId))
      router.refresh()
    } else {
      toast.error(res.error || 'Failed to delete column')
    }
  }

  return {
    columns,
    addColumnOpen,
    setAddColumnOpen,
    newColName,
    setNewColName,
    newColMaxScore,
    setNewColMaxScore,
    newColWeight,
    setNewColWeight,
    newColPeriod,
    setNewColPeriod,
    isAddingCol,
    handleAddColumn,
    handleDeleteColumn
  }
}
