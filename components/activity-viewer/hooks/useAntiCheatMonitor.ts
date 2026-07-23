import React from 'react'

export function useAntiCheatMonitor(isSubmittingRef: React.RefObject<boolean>) {
  const [startConfirmed, setStartConfirmed] = React.useState(false)
  const [focusLost, setFocusLost] = React.useState(false)
  const [focusLostReported, setFocusLostReported] = React.useState(false)

  React.useEffect(() => {
    if (!startConfirmed) return

    const handleBlur = () => {
      if (isSubmittingRef.current) return
      setFocusLost(true)
      setFocusLostReported(true)
    }

    const handleFullscreenChange = () => {
      if (isSubmittingRef.current) return
      if (!document.fullscreenElement) {
        setFocusLost(true)
        setFocusLostReported(true)
      }
    }

    window.addEventListener('blur', handleBlur)
    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [startConfirmed, isSubmittingRef])

  return {
    startConfirmed,
    setStartConfirmed,
    focusLost,
    setFocusLost,
    focusLostReported,
    setFocusLostReported
  }
}
