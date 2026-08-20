import React from 'react'

export function useAntiCheatMonitor(
  isSubmittingRef: React.RefObject<boolean>,
  isSecure: boolean = true
) {
  const [startConfirmed, setStartConfirmed] = React.useState(false)
  const [focusLost, setFocusLost] = React.useState(false)
  const [focusLostReported, setFocusLostReported] = React.useState(false)
  const [violationCount, setViolationCount] = React.useState(0)

  const lastViolationTimeRef = React.useRef(0)

  const recordViolation = React.useCallback(() => {
    if (isSubmittingRef.current || !isSecure) return

    const now = Date.now()
    // Debounce triggers within 1000ms to avoid double-counting blur + visibilitychange
    if (now - lastViolationTimeRef.current < 1000) return
    lastViolationTimeRef.current = now

    setFocusLost(true)
    setFocusLostReported(true)
    setViolationCount(prev => prev + 1)
  }, [isSubmittingRef, isSecure])

  React.useEffect(() => {
    if (!startConfirmed || !isSecure) return

    const handleBlur = () => {
      recordViolation()
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation()
      }
    }

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        recordViolation()
      }
    }

    window.addEventListener('blur', handleBlur)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [startConfirmed, recordViolation])

  return {
    startConfirmed,
    setStartConfirmed,
    focusLost,
    setFocusLost,
    focusLostReported,
    setFocusLostReported,
    violationCount,
  }
}
