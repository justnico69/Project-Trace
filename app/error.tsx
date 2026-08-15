'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Application Error:', error)
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center space-y-4 bg-background">
      <h1 className="text-3xl font-bold">Unexpected Error</h1>
      <p className="text-red-500 font-mono text-sm max-w-xl text-center bg-red-50 dark:bg-red-950/30 p-4 rounded-md border border-red-200 dark:border-red-900">
        {process.env.NODE_ENV === 'development'
          ? (error.message || 'An unexpected application error occurred.')
          : 'An unexpected error occurred. Please try again or refresh the page.'}
      </p>
      {error.digest && (
        <span className="text-xs text-muted-foreground font-mono">
          Error ID: {error.digest}
        </span>
      )}
      <Button onClick={() => reset()} className="mt-2">
        Try again
      </Button>
    </div>
  )
}
