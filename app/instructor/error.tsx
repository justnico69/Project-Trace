'use client' // Error components must be Client Components
 
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
 
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error(error)
  }, [error])
 
  return (
    <div className="flex h-full flex-col items-center justify-center p-6 space-y-4">
      <h2 className="text-2xl font-bold">Something went wrong!</h2>
      <p className="text-red-500 font-mono text-sm max-w-2xl text-center bg-red-50 dark:bg-red-950/30 p-4 rounded-md border border-red-200 dark:border-red-900">
        {process.env.NODE_ENV === 'development'
          ? (error.message || 'An unexpected error occurred in the instructor portal.')
          : 'An unexpected error occurred in the instructor portal. Please try again.'}
      </p>
      {error.digest && (
        <span className="text-xs text-muted-foreground font-mono">
          Error ID: {error.digest}
        </span>
      )}
      <Button
        onClick={() => reset()}
      >
        Try again
      </Button>
    </div>
  )
}
