import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Badge } from '@/components/ui/badge'

interface TraceHeaderProps {
  title: string
  role: string
}

export function TraceHeader({ title, role }: TraceHeaderProps) {
  const roleLabel =
    role === 'SUPER_ADMIN' ? 'Super Admin' : 'Instructor'

  const roleBadgeVariant =
    role === 'SUPER_ADMIN' ? 'destructive' : 'secondary'

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-2 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <h1 className="text-base font-medium">{title}</h1>
        <div className="ml-auto">
          {role === 'SUPER_ADMIN' && (
            <Badge variant={roleBadgeVariant as any}>{roleLabel}</Badge>
          )}
        </div>
      </div>
    </header>
  )
}
