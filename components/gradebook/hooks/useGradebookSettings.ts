import { useState, useMemo } from 'react'
import { updateGradebookSettingsAction } from '@/app/actions/gradebook'
import { toast } from 'sonner'

export const DEFAULT_SETTINGS = {
  midtermQuizzesWeight: 20,
  midtermAttendanceWeight: 10,
  finalQuizzesWeight: 20,
  finalAttendanceWeight: 10,
  midtermContributionWeight: 33.33,
  finalContributionWeight: 66.67,
}

export function useGradebookSettings(sectionId: string, initialSettings: any, midtermColumns: any[], finalColumns: any[]) {
  const [showSettings, setShowSettings] = useState(false)
  const [isSavingSettings, setIsSavingSettings] = useState(false)
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...initialSettings,
  }))

  const loadComprehensiveTemplate = () => {
    setSettings((prev: any) => ({
      ...prev,
      midtermQuizzesWeight: 60,
      midtermAttendanceWeight: 0,
      finalQuizzesWeight: 60,
      finalAttendanceWeight: 0,
      midtermContributionWeight: 33.33,
      finalContributionWeight: 66.67,
    }))
    toast.success("Loaded Comprehensive Exam Defaults. Don't forget to add a 40% Major Exam column!")
  }

  const loadNonComprehensiveTemplate = () => {
    setSettings((prev: any) => ({
      ...prev,
      midtermQuizzesWeight: 60,
      midtermAttendanceWeight: 0,
      finalQuizzesWeight: 60,
      finalAttendanceWeight: 0,
      midtermContributionWeight: 50,
      finalContributionWeight: 50,
    }))
    toast.success("Loaded Non-Comprehensive Defaults. Don't forget to add a 40% Major Exam column!")
  }

  const handleSettingsChange = (field: string, value: string) => {
    setSettings((prev: any) => ({
      ...prev,
      [field]: parseFloat(value) || 0,
    }))
  }

  const saveSettings = async () => {
    setIsSavingSettings(true)
    const res = await updateGradebookSettingsAction({
      sectionId,
      ...settings,
    })
    if (res.success) {
      toast.success('Gradebook settings updated successfully!')
      setShowSettings(false)
    } else {
      toast.error(res.error || 'Failed to save settings')
    }
    setIsSavingSettings(false)
  }

  // Calculate sums for validation
  const midtermSum = useMemo(() => {
    const customSum = midtermColumns.reduce((sum: number, col: any) => sum + col.weight, 0)
    return (
      Number(settings.midtermQuizzesWeight) +
      Number(settings.midtermAttendanceWeight) +
      customSum
    )
  }, [settings, midtermColumns])

  const finalSum = useMemo(() => {
    const customSum = finalColumns.reduce((sum: number, col: any) => sum + col.weight, 0)
    return (
      Number(settings.finalQuizzesWeight) +
      Number(settings.finalAttendanceWeight) +
      customSum
    )
  }, [settings, finalColumns])

  const overallSum = useMemo(() => {
    return Number(settings.midtermContributionWeight) + Number(settings.finalContributionWeight)
  }, [settings])

  const isSettingsValid = useMemo(() => {
    return (
      Math.abs(midtermSum - 100) < 0.1 &&
      Math.abs(finalSum - 100) < 0.1 &&
      Math.abs(overallSum - 100) < 0.1
    )
  }, [midtermSum, finalSum, overallSum])

  return {
    settings,
    showSettings,
    setShowSettings,
    isSavingSettings,
    midtermSum,
    finalSum,
    overallSum,
    isSettingsValid,
    loadComprehensiveTemplate,
    loadNonComprehensiveTemplate,
    handleSettingsChange,
    saveSettings
  }
}
