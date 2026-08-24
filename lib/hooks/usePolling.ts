'use client'

import { useEffect, useRef } from 'react'

/**
 * Custom hook for lightweight, tab-visibility-aware polling.
 * Automatically pauses execution when the browser tab is hidden to conserve server & database resources,
 * and immediately triggers on tab reactivation.
 *
 * @param callback The async function or action to invoke periodically.
 * @param intervalMs The polling interval in milliseconds.
 * @param enabled Optional flag to toggle polling on/off conditionally.
 */
export function usePolling(
  callback: () => Promise<void> | void,
  intervalMs: number,
  enabled: boolean = true
) {
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    if (!enabled || intervalMs <= 0) return

    const tick = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        callbackRef.current()
      }
    }

    const id = setInterval(tick, intervalMs)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Fire immediately when user switches back to this tab
        callbackRef.current()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [intervalMs, enabled])
}
