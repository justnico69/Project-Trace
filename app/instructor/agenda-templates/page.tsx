import { getAgendaTemplatesAction } from '@/app/actions/agenda'
import { AgendaTemplateManager } from '@/components/agenda-template-manager'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function AgendaTemplatesPage() {
  const res = await getAgendaTemplatesAction({})
  
  if (!res.success) {
    redirect('/login')
  }

  return (
    <div className="pb-6">
      <AgendaTemplateManager templates={(res.data as any) || []} />
    </div>
  )
}
