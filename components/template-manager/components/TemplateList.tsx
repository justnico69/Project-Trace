import React from 'react'
import { Button } from '@/components/ui/button'
import { FileCodeIcon, Edit2Icon, TrashIcon } from 'lucide-react'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Template } from '../../template-manager'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

interface TemplateListProps {
  templates: Template[]
  groupedTemplates: {
    groups: Record<string, Template[]>
    sortedKeys: string[]
    others: Template[]
  }
  currentPage: number
  totalPages: number
  onOpenEdit: (t: Template) => void
  onDelete: (id: string) => void
}

export function TemplateList({
  templates,
  groupedTemplates,
  currentPage,
  totalPages,
  onOpenEdit,
  onDelete
}: TemplateListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  function renderTemplateCard(t: Template) {
    return (
      <div key={t.id} className="group rounded-xl border bg-card text-card-foreground shadow-sm flex flex-col hover:shadow-md transition-all">
        <div className="p-5 flex-1">
          <h3 className="font-semibold text-lg mb-1">{t.title}</h3>
          <p className="text-sm text-muted-foreground line-clamp-2">{t.description || 'No description provided.'}</p>
          <div className="mt-4 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-muted/30">
            {t.questions?.length ?? 0} Questions
          </div>
        </div>
        <div className="p-4 border-t bg-muted/10 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenEdit(t)}>
            <Edit2Icon className="size-4 mr-2" /> Edit
          </Button>
          <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => onDelete(t.id)}>
            <TrashIcon className="size-4 mr-2" /> Delete
          </Button>
        </div>
      </div>
    )
  }

  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg bg-card">
        <FileCodeIcon className="size-10 text-muted-foreground mb-3" />
        <p className="font-medium text-lg">No templates yet</p>
        <p className="text-sm text-muted-foreground mt-1">Create your first quiz template to deploy to your sections.</p>
      </div>
    )
  }

  return (
    <div className="space-y-10">
      {groupedTemplates.sortedKeys.map(weekKey => (
        <div key={weekKey} className="space-y-4">
          <h2 className="text-xl font-bold border-b pb-2 flex items-center gap-2">
            <div className="w-1.5 h-6 bg-primary rounded-full"></div>
            {weekKey}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {groupedTemplates.groups[weekKey].map(renderTemplateCard)}
          </div>
        </div>
      ))}

      {groupedTemplates.others.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold border-b pb-2 flex items-center gap-2">
            <div className="w-1.5 h-6 bg-muted-foreground rounded-full"></div>
            Other Templates
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {groupedTemplates.others.map(renderTemplateCard)}
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="pt-8 pb-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => {
                    if (currentPage > 1) {
                      const params = new URLSearchParams(searchParams.toString())
                      params.set('page', (currentPage - 1).toString())
                      router.push(pathname + '?' + params.toString())
                    }
                  }}
                  className={currentPage <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
              <PaginationItem>
                <span className="text-sm font-medium px-4">Page {currentPage} of {totalPages}</span>
              </PaginationItem>
              <PaginationItem>
                <PaginationNext 
                  onClick={() => {
                    if (currentPage < totalPages) {
                      const params = new URLSearchParams(searchParams.toString())
                      params.set('page', (currentPage + 1).toString())
                      router.push(pathname + '?' + params.toString())
                    }
                  }}
                  className={currentPage >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  )
}
