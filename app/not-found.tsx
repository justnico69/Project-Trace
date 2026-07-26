import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center space-y-4 bg-background">
      <h1 className="text-6xl font-extrabold tracking-tight text-primary">404</h1>
      <h2 className="text-2xl font-semibold">Page Not Found</h2>
      <p className="text-muted-foreground max-w-md">
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Button render={<Link href="/login" />} className="mt-4">
        Return to Login
      </Button>
    </div>
  )
}
