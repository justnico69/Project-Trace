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
      <p className="text-red-500 font-mono text-sm max-w-2xl text-center bg-red-50 p-4 rounded-md">
        {error.message}
      </p>
      <Button
        onClick={() => reset()}
      >
        Try again
      </Button>
    </div>
  )
}
