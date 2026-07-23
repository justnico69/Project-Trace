import { useState } from 'react'

export function useGradebookTutorial() {
  const [showTutorial, setShowTutorial] = useState(false)
  const [tutorialStep, setTutorialStep] = useState(1)

  const handleOpenTutorial = (open: boolean) => {
    setShowTutorial(open)
    if (open) setTutorialStep(1)
  }

  return {
    showTutorial,
    tutorialStep,
    setTutorialStep,
    handleOpenTutorial
  }
}
