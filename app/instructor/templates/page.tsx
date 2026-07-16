import { getQuizTemplatesAction } from '@/app/actions/templates'
import { TemplateManager } from '@/components/template-manager'
import { redirect } from 'next/navigation'

export default async function TemplatesPage() {
  const res = await getQuizTemplatesAction({})
  
  if (!res.success) {
    redirect('/login')
  }

  return (
    <div className="py-6">
      <TemplateManager templates={res.data as any[]} />
    </div>
  )
}
