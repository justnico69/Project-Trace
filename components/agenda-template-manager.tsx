'use client'

import React, { useState } from 'react'
import { AgendaBlock, SessionAgendaBuilder } from './attendance/components/SessionAgendaBuilder'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { saveAgendaTemplateAction, deleteAgendaTemplateAction } from '@/app/actions/agenda'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { TrashIcon, PlusIcon, ClockIcon } from 'lucide-react'

export function AgendaTemplateManager({ templates }: { templates: any[] }) {
  const router = useRouter()
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [agendaBlocks, setAgendaBlocks] = useState<AgendaBlock[]>([])
  
  const [durationMode, setDurationMode] = useState('120')
  const [customHours, setCustomHours] = useState('2')
  const [customMinutes, setCustomMinutes] = useState('0')
  const [sessionTotalMins, setSessionTotalMins] = useState(120)
  const [isSaving, setIsSaving] = useState(false)

  React.useEffect(() => {
    let total = 0
    if (durationMode === 'custom') {
      total = (parseInt(customHours) || 0) * 60 + (parseInt(customMinutes) || 0)
    } else {
      total = parseInt(durationMode) || 120
    }
    setSessionTotalMins(total || 30) // ensure at least 30 mins
  }, [durationMode, customHours, customMinutes])

  const [isEditing, setIsEditing] = useState(false)

  const handleCreateNew = () => {
    setSelectedTemplateId(null)
    setIsEditing(true)
    setTitle('New Agenda Template')
    setDescription('')
    setDurationMode('120')
    setAgendaBlocks([
      { id: crypto.randomUUID(), title: 'Main Session', duration: 120, notes: '' }
    ])
  }

  const handleSelect = (tmpl: any) => {
    setSelectedTemplateId(tmpl.id)
    setIsEditing(true)
    setTitle(tmpl.title)
    setDescription(tmpl.description || '')
    setAgendaBlocks(tmpl.agenda)
    const total = tmpl.agenda.reduce((acc: number, b: any) => acc + b.duration, 0)
    if (total === 30 || total === 60 || total === 120 || total === 180) {
      setDurationMode(total.toString())
    } else {
      setDurationMode('custom')
      setCustomHours(Math.floor(total / 60).toString())
      setCustomMinutes((total % 60).toString())
    }
  }

  const handleSave = async () => {
    if (!title) {
      toast.error('Title is required')
      return
    }
    setIsSaving(true)
    const res = await saveAgendaTemplateAction({
      id: selectedTemplateId || undefined,
      title,
      description,
      agenda: agendaBlocks
    })
    setIsSaving(false)
    if (res.success) {
      toast.success('Agenda Template saved')
      setSelectedTemplateId((res.data as any).id)
      router.refresh()
    } else {
      toast.error('Failed to save template')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return
    const res = await deleteAgendaTemplateAction({ id })
    if (res.success) {
      toast.success('Template deleted')
      if (selectedTemplateId === id) {
        setIsEditing(false)
        setSelectedTemplateId(null)
      }
      router.refresh()
    } else {
      toast.error('Failed to delete')
    }
  }

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      {/* Bleeding Header Banner */}
      <div className="relative overflow-hidden border-b border-border/50 bg-gradient-to-r from-green-50/50 via-white to-transparent px-4 py-6 lg:px-6 dark:from-green-950/10 dark:via-zinc-900/50 dark:to-transparent -mx-4 lg:-mx-6 mb-2">
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">Content</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Agenda Templates</h1>
            <p className="text-sm text-muted-foreground">Build and manage reusable session timelines for your classes.</p>
          </div>
          
          <Button onClick={handleCreateNew}>
            <PlusIcon className="size-4 mr-2" />
            New Template
          </Button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Column 1: Sidebar List */}
        <div className="w-full lg:w-[280px] shrink-0 space-y-4">
          <h2 className="text-xl font-bold">Your Templates</h2>
          <div className="space-y-2">
          {templates.map(t => (
            <div 
              key={t.id} 
              className={`p-3 border rounded-lg cursor-pointer transition-colors flex justify-between items-center ${selectedTemplateId === t.id ? 'bg-primary/10 border-primary' : 'hover:bg-muted'}`}
              onClick={() => handleSelect(t)}
            >
              <div>
                <p className="font-semibold text-sm">{t.title}</p>
                <p className="text-xs text-muted-foreground">{t.agenda?.length || 0} blocks</p>
              </div>
              <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleDelete(t.id) }}>
                <TrashIcon className="w-4 h-4 text-destructive" />
              </Button>
            </div>
          ))}
          {templates.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No templates found.</p>
          )}
        </div>
      </div>

      {isEditing ? (
        <>
          {/* Column 2: Template Details Form */}
          <div className="w-full lg:w-[350px] shrink-0 border rounded-xl bg-card shadow-sm sticky top-6">
            <div className="p-5 border-b flex items-center justify-between rounded-t-xl bg-muted/30">
              <h2 className="text-lg font-bold">Template Details</h2>
              <Button onClick={handleSave} disabled={isSaving} size="sm">
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
            </div>
            
            <div className="p-5 space-y-5">
              <div>
                <label className="text-sm font-semibold">Title</label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Midterm Layout" className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-semibold">Description</label>
                <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional notes" className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-semibold flex items-center gap-1.5 mb-1.5">
                  <ClockIcon className="w-4 h-4 text-primary" /> Duration
                </label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  value={durationMode}
                  onChange={(e) => setDurationMode(e.target.value)}
                >
                  <option value="30">30 Minutes</option>
                  <option value="60">1 Hour</option>
                  <option value="120">2 Hours</option>
                  <option value="180">3 Hours</option>
                  <option value="custom">Custom</option>
                </select>

                {durationMode === 'custom' && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold mb-1 block text-muted-foreground">Hours</label>
                      <Input
                        type="number" min="0" max="5" value={customHours}
                        onChange={(e) => {
                          const val = parseInt(e.target.value)
                          if (!isNaN(val) && val > 5) setCustomHours('5')
                          else setCustomHours(e.target.value)
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold mb-1 block text-muted-foreground">Minutes</label>
                      <Input
                        type="number" min="0" max="59" value={customMinutes}
                        onChange={(e) => setCustomMinutes(e.target.value)}
                      />
                    </div>
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground mt-2 leading-tight">Changing this will adjust the timeline blocks to match.</p>
              </div>
            </div>
          </div>

          {/* Column 3: Timeline Builder */}
          <div className="flex-1 min-w-0 border rounded-xl bg-card shadow-sm">
            <div className="p-5 border-b rounded-t-xl bg-muted/30">
              <h2 className="text-lg font-bold">Interactive Timeline Builder</h2>
              <p className="text-xs text-muted-foreground">Drag the dividers to adjust block times. Click a block to edit its details.</p>
            </div>
            <div className="p-5">
              {agendaBlocks.length > 0 && (
                <SessionAgendaBuilder
                  agendaBlocks={agendaBlocks}
                  setAgendaBlocks={setAgendaBlocks}
                  sessionTotalMins={sessionTotalMins}
                />
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center border rounded-xl border-dashed bg-card/50 text-muted-foreground min-h-[400px]">
          <ClockIcon className="w-10 h-10 mb-2 opacity-20" />
          <p>Select a template from the left or click New Template to begin.</p>
        </div>
      )}
      </div>
    </div>
  )
}
