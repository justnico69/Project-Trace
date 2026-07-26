import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function AdminNotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-4">
      <h2 className="text-4xl font-extrabold tracking-tight">404</h2>
      <p className="text-lg font-medium text-muted-foreground">Admin resource not found.</p>
      <Button render={<Link href="/admin" />} className="mt-4">
        Return to Admin Dashboard
      </Button>
    </div>
  )
}
