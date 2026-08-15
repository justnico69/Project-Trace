'use client'

import * as React from 'react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  React.useEffect(() => {
    console.error('Global Root Layout Error:', error)
  }, [error])

  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 flex flex-col items-center justify-center p-6 font-sans antialiased">
        <div className="max-w-md w-full text-center space-y-4 bg-white dark:bg-zinc-900 p-8 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-800">
          <div className="size-12 rounded-full bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center font-bold text-xl">
            !
          </div>
          <h1 className="text-xl font-bold tracking-tight">Application Encountered an Error</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {process.env.NODE_ENV === 'development'
              ? (error.message || 'A critical error occurred at the root layout.')
              : 'A critical system error occurred. Please try reloading the portal.'}
          </p>
          {error.digest && (
            <p className="text-xs font-mono text-zinc-400 dark:text-zinc-500">
              Digest: {error.digest}
            </p>
          )}
          <div className="pt-2">
            <button
              onClick={() => reset()}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 rounded-lg hover:opacity-90 transition-opacity"
            >
              Reload Application
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
