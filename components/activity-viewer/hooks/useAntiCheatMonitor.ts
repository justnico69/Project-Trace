import React from 'react'

export function useAntiCheatMonitor(
  isSubmittingRef: React.RefObject<boolean>,
  isSecure: boolean = true,
  initialViolationCount: number = 0,
  activityId?: string
) {
  const [startConfirmed, setStartConfirmed] = React.useState(false)
  const [focusLost, setFocusLost] = React.useState(false)
  const [focusLostReported, setFocusLostReported] = React.useState(() => initialViolationCount > 0)
  const [violationCount, setViolationCount] = React.useState(() => {
    if (typeof window !== 'undefined' && activityId) {
      try {
        const local = localStorage.getItem(`trace_violations_${activityId}`)
        if (local !== null) {
          const parsed = parseInt(local, 10)
          if (!isNaN(parsed)) return Math.max(parsed, initialViolationCount)
        }
      } catch {
        // Ignore storage errors
      }
    }
    return initialViolationCount
  })

  const lastViolationTimeRef = React.useRef(0)

  const recordViolation = React.useCallback(() => {
    if (isSubmittingRef.current || !isSecure) return

    const now = Date.now()
    // Debounce triggers within 1000ms to avoid double-counting blur + visibilitychange
    if (now - lastViolationTimeRef.current < 1000) return
    lastViolationTimeRef.current = now

    setFocusLost(true)
    setFocusLostReported(true)
    setViolationCount(prev => {
      const next = prev + 1
      if (typeof window !== 'undefined' && activityId) {
        try {
          localStorage.setItem(`trace_violations_${activityId}`, next.toString())
        } catch {
          // Ignore storage errors
        }
      }
      return next
    })
  }, [isSubmittingRef, isSecure, activityId])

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
  }, [startConfirmed, isSecure, recordViolation])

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
