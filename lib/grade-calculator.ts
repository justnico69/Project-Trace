export function getUSTPGrade(percentage: number): { grade: string; label: string; color: string } {
  const roundPct = Math.round(percentage)
  if (roundPct >= 97) return { grade: '1.00', label: 'Excellent', color: 'text-green-700 dark:text-green-400 font-extrabold' }
  if (roundPct >= 94) return { grade: '1.25', label: 'Superior', color: 'text-green-600 dark:text-green-400 font-bold' }
  if (roundPct >= 91) return { grade: '1.50', label: 'Very Good', color: 'text-green-600 dark:text-green-400 font-bold' }
  if (roundPct >= 88) return { grade: '1.75', label: 'Good', color: 'text-green-600 dark:text-green-400 font-semibold' }
  if (roundPct >= 85) return { grade: '2.00', label: 'Good', color: 'text-foreground font-semibold' }
  if (roundPct >= 82) return { grade: '2.25', label: 'Satisfactory', color: 'text-foreground font-semibold' }
  if (roundPct >= 79) return { grade: '2.50', label: 'Fairly Satisfactory', color: 'text-foreground' }
  if (roundPct >= 76) return { grade: '2.75', label: 'Fair', color: 'text-yellow-600 dark:text-yellow-500' }
  if (roundPct >= 75) return { grade: '3.00', label: 'Passing', color: 'text-yellow-600 dark:text-yellow-500 font-medium' }
  return { grade: '5.00', label: 'Failed', color: 'text-red-600 dark:text-red-500 font-bold' }
}

export function calculateStudentGrade(
  student: any,
  settings: any,
  record: any,
  sessions: any[],
  submissions: any[]
) {
  record = record || {}

  // 1. Attendance Calculation (Auto or Override)
  let attendanceVal = 100
  if (record.attendanceScore !== undefined && record.attendanceScore !== null) {
    attendanceVal = record.attendanceScore
  } else if (sessions && sessions.length > 0) {
    let totalScore = 0
    sessions.forEach((s) => {
      const att = s.attendances?.find((a: any) => a.userId === student.id)
      if (att) {
        if (att.status === 'PRESENT') totalScore += 100
        else if (att.status === 'LATE') totalScore += 50
      }
    })
    attendanceVal = totalScore / sessions.length
  }

  // 2. Quizzes Calculation (Auto or Override)
  let quizzesVal = 100
  if (record.quizzesScore !== undefined && record.quizzesScore !== null) {
    quizzesVal = record.quizzesScore
  } else {
    const studentSubs = submissions?.filter((sub) => sub.userId === student.id) || []
    if (studentSubs.length > 0) {
      const totalScore = studentSubs.reduce((acc, sub) => acc + sub.score, 0)
      quizzesVal = totalScore / studentSubs.length
    }
  }

  // 3. Manual components
  const performanceVal = record.performanceScore ?? 0
  const pitVal = record.pitScore ?? 0
  const prelimVal = record.prelimExam ?? 0
  const midLabVal = record.midtermLabExam ?? 0
  const midWrittenVal = record.midtermWrittenExam ?? 0
  const finalLabVal = record.finalLabExam ?? 0
  const finalWrittenVal = record.finalWrittenExam ?? 0

  // Midterm Exam combined (50% Lab / 50% Written)
  const midtermExamVal = (midLabVal + midWrittenVal) / 2

  // Final Exam combined (50% Lab / 50% Written)
  const finalExamVal = (finalLabVal + finalWrittenVal) / 2

  // Calculate Midterm Grade
  const calculatedMidterm =
    (quizzesVal * (settings?.midtermQuizzesWeight ?? 20) +
      attendanceVal * (settings?.midtermAttendanceWeight ?? 10) +
      performanceVal * (settings?.midtermPerformanceWeight ?? 20) +
      pitVal * (settings?.midtermPitWeight ?? 20) +
      prelimVal * (settings?.midtermPrelimExamWeight ?? 15) +
      midtermExamVal * (settings?.midtermExamWeight ?? 15)) /
    100

  // Calculate Final Period Grade
  const calculatedFinalPeriod =
    (quizzesVal * (settings?.finalQuizzesWeight ?? 20) +
      attendanceVal * (settings?.finalAttendanceWeight ?? 10) +
      performanceVal * (settings?.finalPerformanceWeight ?? 20) +
      pitVal * (settings?.finalPitWeight ?? 20) +
      finalExamVal * (settings?.finalExamWeight ?? 30)) /
    100

  // Calculate Overall Final Grade
  const calculatedOverallFinal =
    (calculatedMidterm * (settings?.midtermContributionWeight ?? 33.33) +
      calculatedFinalPeriod * (settings?.finalContributionWeight ?? 66.67)) /
    100

  return {
    student,
    attendanceVal,
    quizzesVal,
    performanceVal,
    pitVal,
    prelimVal,
    midLabVal,
    midWrittenVal,
    midtermExamVal,
    calculatedMidterm,
    finalLabVal,
    finalWrittenVal,
    finalExamVal,
    calculatedFinalPeriod,
    calculatedOverallFinal,
  }
}
