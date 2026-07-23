'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarIcon, PlusIcon, TrashIcon } from 'lucide-react'
import { format, isToday } from 'date-fns'
import { useTeachingCalendar, formatTime } from './teaching-calendar/hooks/useTeachingCalendar'
import { CalendarHeader } from './teaching-calendar/components/CalendarHeader'
import { MonthDayGrid } from './teaching-calendar/components/MonthDayGrid'
import { AddEventModal } from './teaching-calendar/components/AddEventModal'

export function TeachingCalendar({
  events,
  sections,
}: {
  events: any[]
  sections: any[]
}) {
  const {
    currentDate,
    selectedDate,
    setSelectedDate,
    isAddingEvent,
    setIsAddingEvent,
    newEventTitle,
    setNewEventTitle,
    newEventSection,
    setNewEventSection,
    newEventDate,
    setNewEventDate,
    newEventStartTime,
    setNewEventStartTime,
    newEventEndTime,
    setNewEventEndTime,
    isRepeatWeekly,
    setIsRepeatWeekly,
    repeatUntilDate,
    setRepeatUntilDate,
    isCreating,
    isDeleting,
    daysInMonth,
    paddingDays,
    selectedDateEvents,
    executeCreate,
    executeDelete,
    prevMonth,
    nextMonth,
    today
  } = useTeachingCalendar(events)

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Main Calendar View */}
      <Card className="xl:col-span-2 border-none shadow-none bg-transparent">
        <CalendarHeader 
          currentDate={currentDate}
          onPrevMonth={prevMonth}
          onNextMonth={nextMonth}
          onToday={today}
        />
        <CardContent className="px-0 pb-0">
          <MonthDayGrid 
            paddingDays={paddingDays}
            daysInMonth={daysInMonth}
            events={events}
            selectedDate={selectedDate}
            onSelectDate={(day) => {
              setSelectedDate(day)
              setNewEventDate(format(day, 'yyyy-MM-dd'))
            }}
          />
        </CardContent>
      </Card>

      {/* Side Panel for Selected Day */}
      <Card className="flex flex-col bg-muted/10 border-none shadow-none xl:border-l xl:border-border/60 xl:pl-6 xl:bg-transparent xl:rounded-none">
        <CardHeader className="px-0 pt-0">
          <CardTitle className="text-xl font-bold">
            {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEEE, MMM d')}
          </CardTitle>
          <CardDescription>
            {selectedDateEvents.length} event{selectedDateEvents.length !== 1 && 's'} scheduled
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col gap-4 px-0 pb-0">
          <div className="space-y-3 flex-1 overflow-y-auto">
            {selectedDateEvents.length === 0 && !isAddingEvent ? (
              <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                <CalendarIcon className="size-12 mb-3 opacity-20" />
                <p>No events for this day</p>
              </div>
            ) : (
              selectedDateEvents.map(event => (
                <div key={event.id} className="p-3 rounded-xl bg-card border shadow-sm flex flex-col gap-1 group">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground">{event.title}</span>
                      {(event.startTime || event.endTime) && (
                        <span className="text-xs text-muted-foreground mt-0.5">
                          {event.startTime ? formatTime(event.startTime) : ''} 
                          {event.endTime ? ` - ${formatTime(event.endTime)}` : ''}
                        </span>
                      )}
                    </div>
                    <button 
                      onClick={() => executeDelete({ id: event.id })}
                      disabled={isDeleting}
                      className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                    >
                      <TrashIcon className="size-4" />
                    </button>
                  </div>
                  {event.section && (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-secondary/50 text-secondary-foreground w-fit">
                      {event.section.course.title}
                    </span>
                  )}
                </div>
              ))
            )}
            
            {isAddingEvent && (
              <AddEventModal 
                sections={sections}
                newEventTitle={newEventTitle}
                setNewEventTitle={setNewEventTitle}
                newEventSection={newEventSection}
                setNewEventSection={setNewEventSection}
                newEventStartTime={newEventStartTime}
                setNewEventStartTime={setNewEventStartTime}
                newEventEndTime={newEventEndTime}
                setNewEventEndTime={setNewEventEndTime}
                newEventDate={newEventDate}
                setNewEventDate={setNewEventDate}
                isRepeatWeekly={isRepeatWeekly}
                setIsRepeatWeekly={setIsRepeatWeekly}
                repeatUntilDate={repeatUntilDate}
                setRepeatUntilDate={setRepeatUntilDate}
                onSave={() => executeCreate({
                  date: new Date(newEventDate).toISOString(),
                  title: newEventTitle,
                  sectionId: newEventSection === 'none' ? null : newEventSection,
                  startTime: newEventStartTime || null,
                  endTime: newEventEndTime || null,
                  repeatWeekly: isRepeatWeekly,
                  repeatUntil: repeatUntilDate ? new Date(repeatUntilDate).toISOString() : null
                })}
                onCancel={() => {
                  setIsAddingEvent(false)
                  setNewEventTitle('')
                  setNewEventSection('none')
                  setNewEventStartTime('')
                  setNewEventEndTime('')
                  setIsRepeatWeekly(false)
                  setRepeatUntilDate('')
                }}
                isCreating={isCreating}
              />
            )}
          </div>
          
          {!isAddingEvent && (
            <Button className="w-full gap-2 mt-auto" onClick={() => setIsAddingEvent(true)}>
              <PlusIcon className="size-4" />
              Add Event
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
