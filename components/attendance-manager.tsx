'use client'

import React from 'react'
import { useSessionHistory } from './attendance/hooks/useSessionHistory'
import { useAttendanceSession } from './attendance/hooks/useAttendanceSession'
import { AttendanceHeader } from './attendance/components/AttendanceHeader'
import { SessionHistoryTable } from './attendance/components/SessionHistoryTable'
import { StartSessionDialog } from './attendance/components/StartSessionDialog'
import { EndSessionDialog } from './attendance/components/EndSessionDialog'
import { AttendanceLiveView } from './attendance/components/AttendanceLiveView'

interface AttendanceManagerProps {
  sectionId: string
  sectionName: string
  courseTitle: string
}

export function AttendanceManager({ sectionId, sectionName, courseTitle }: AttendanceManagerProps) {
  const { historyList, currentPage, totalPages, fetchHistoryData } = useSessionHistory(sectionId)

  const {
    viewMode,
    session,
    attendances,
    loading,
    showStartForm,
    setShowStartForm,
    mode,
    setMode,
    duration,
    setDuration,
    customHours,
    setCustomHours,
    customMinutes,
    setCustomMinutes,
    isStarting,
    isEnding,
    confirmEndOpen,
    setConfirmEndOpen,
    updatingId,
    timeLeft,
    fetchSessionDetail,
    handleStartSession,
    handleEndSession,
    handleToggleRollCall,
    handleChangeStatus,
    handleExportCsv,
    handleBackToHistory
  } = useAttendanceSession(sectionId, sectionName, fetchHistoryData)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
        Loading session details...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 1. History View */}
      {viewMode === 'history' && (
        <>
          {showStartForm ? (
            <StartSessionDialog 
              showStartForm={showStartForm}
              onBack={() => setShowStartForm(false)}
              mode={mode}
              setMode={setMode}
              duration={duration}
              setDuration={setDuration}
              customHours={customHours}
              setCustomHours={setCustomHours}
              customMinutes={customMinutes}
              setCustomMinutes={setCustomMinutes}
              onStart={handleStartSession}
              isStarting={isStarting}
            />
          ) : (
            <div className="space-y-6">
              <AttendanceHeader onStartNewSession={() => setShowStartForm(true)} />
              <SessionHistoryTable 
                historyList={historyList}
                currentPage={currentPage}
                totalPages={totalPages}
                onFetchPage={fetchHistoryData}
                onSelectSession={fetchSessionDetail}
              />
            </div>
          )}
        </>
      )}

      {/* 2. Detail or Live View */}
      {(viewMode === 'live' || viewMode === 'detail') && session && (
        <>
          <AttendanceLiveView 
            session={session}
            attendances={attendances}
            sectionName={sectionName}
            courseTitle={courseTitle}
            timeLeft={timeLeft}
            isEnding={isEnding}
            updatingId={updatingId}
            onOpenConfirmEnd={() => setConfirmEndOpen(true)}
            onExportCsv={handleExportCsv}
            onToggleRollCall={handleToggleRollCall}
            onChangeStatus={handleChangeStatus}
            onBackToHistory={handleBackToHistory}
          />

          <EndSessionDialog 
            open={confirmEndOpen}
            onOpenChange={setConfirmEndOpen}
            onConfirmEnd={handleEndSession}
            isEnding={isEnding}
          />
        </>
      )}
    </div>
  )
}
