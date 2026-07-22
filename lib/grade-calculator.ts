export function getUSTPGrade(percentage: number, period: 'MIDTERM' | 'FINAL'): { grade: string; label: string; color: string } {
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

  if (period === 'MIDTERM') {
    if (roundPct === 74) return { grade: '3.25', label: 'Conditional', color: 'text-orange-600 dark:text-orange-500 font-medium' }
    if (roundPct === 73) return { grade: '3.50', label: 'Conditional', color: 'text-orange-600 dark:text-orange-500 font-medium' }
    if (roundPct === 72) return { grade: '3.75', label: 'Conditional', color: 'text-orange-600 dark:text-orange-500 font-medium' }
    if (roundPct === 71) return { grade: '4.00', label: 'Conditional', color: 'text-orange-600 dark:text-orange-500 font-medium' }
  }

  return { grade: '5.00', label: 'Failed', color: 'text-red-600 dark:text-red-500 font-bold' }
}

export function calculateStudentGrade(
  student: any,
  settings: any,
  record: any,
  sessions: any[],
  submissions: any[],
  columns: any[] = [],
  scores: any[] = [],
  deployedActivities: any[] = []
) {
  record = record || {}
  
  // Helpers
  const calcAttendance = (period: string, overrideScore: number | null | undefined) => {
    if (overrideScore !== undefined && overrideScore !== null) return overrideScore
    const periodSessions = sessions.filter(s => s.period === period)
    if (periodSessions.length > 0) {
      let totalScore = 0
      periodSessions.forEach((s) => {
        const att = s.attendances?.find((a: any) => a.userId === student.id)
        if (att) {
          if (att.status === 'PRESENT') totalScore += 100
          else if (att.status === 'LATE') totalScore += 50
        }
      })
      return totalScore / periodSessions.length
    }
    return 0
  }

  const calcQuizzes = (period: string, overrideScore: number | null | undefined) => {
    if (overrideScore !== undefined && overrideScore !== null) return overrideScore
    const unmappedActivities = deployedActivities.filter(
      act => act.period === period && (act.gradebookColumnId === null || act.gradebookColumnId === undefined)
    )
    if (unmappedActivities.length > 0) {
      let totalPctSum = 0
      unmappedActivities.forEach((act) => {
        const sub = submissions?.find((s) => s.activityId === act.id && s.userId === student.id)
        if (sub) {
          totalPctSum += sub.score
        } else {
          totalPctSum += 0
        }
      })
      return totalPctSum / unmappedActivities.length
    } else {
      // Fallback
      const customColumnActivityIds = new Set(
        deployedActivities
          .filter(act => act.gradebookColumnId !== null && act.gradebookColumnId !== undefined)
          .map(act => act.id)
      )
      const studentSubs = submissions?.filter(
        (sub) => sub.userId === student.id && !customColumnActivityIds.has(sub.activityId) && sub.activity?.period === period
      ) || []
      if (studentSubs.length > 0) {
        return studentSubs.reduce((acc, sub) => acc + sub.score, 0) / studentSubs.length
      }
    }
    return 0
  }

  const midtermAttendanceVal = calcAttendance('MIDTERM', record.midtermAttendanceScore)
  const midtermQuizzesVal = calcQuizzes('MIDTERM', record.midtermQuizzesScore)
  const finalAttendanceVal = calcAttendance('FINAL', record.finalAttendanceScore)
  const finalQuizzesVal = calcQuizzes('FINAL', record.finalQuizzesScore)

  // Dynamic Custom Columns
  const getColumnScore = (column: any) => {
    const scoreObj = scores.find(s => s.columnId === column.id && s.studentId === student.id)
    if (scoreObj !== undefined && scoreObj !== null && scoreObj.score !== null) {
      return scoreObj.score
    }
    const mappedActivities = deployedActivities.filter(act => act.gradebookColumnId === column.id)
    if (mappedActivities.length > 0) {
      let totalPoints = 0
      let totalMax = 0
      let hasSubmissions = false

      mappedActivities.forEach(act => {
        const sub = submissions.find(s => s.activityId === act.id && s.userId === student.id)
        if (sub) {
          hasSubmissions = true
          let totalQ = 10
          if (act.template?.questions) {
            try {
              const q = typeof act.template.questions === 'string'
                ? JSON.parse(act.template.questions)
                : act.template.questions
              if (Array.isArray(q)) totalQ = q.length
            } catch (e) {}
          }
          const rawScore = Math.round((sub.score / 100) * totalQ)
          totalPoints += rawScore
          totalMax += totalQ
        }
      })

      if (hasSubmissions && totalMax > 0) {
        return (totalPoints / totalMax) * column.maxScore
      }
    }
    return null
  }

  const midtermColumns = columns.filter(c => c.period === 'MIDTERM')
  const finalColumns = columns.filter(c => c.period === 'FINAL')

  // Calculate Midterm
  let midtermSum = midtermQuizzesVal * (settings?.midtermQuizzesWeight ?? 20) +
                   midtermAttendanceVal * (settings?.midtermAttendanceWeight ?? 10)
  
  midtermColumns.forEach(col => {
    const raw = getColumnScore(col) ?? 0
    const pct = (raw / col.maxScore) * 100
    midtermSum += pct * col.weight
  })

  const calculatedMidterm = midtermSum / 100

  // Calculate Final Period
  let finalSum = finalQuizzesVal * (settings?.finalQuizzesWeight ?? 20) +
                 finalAttendanceVal * (settings?.finalAttendanceWeight ?? 10)

  finalColumns.forEach(col => {
    const raw = getColumnScore(col) ?? 0
    const pct = (raw / col.maxScore) * 100
    finalSum += pct * col.weight
  })

  const calculatedFinalPeriod = finalSum / 100

  // Calculate Overall Final Grade based on exam type
  let calculatedOverallFinal = 0
  const finalExamType = settings?.finalExamType ?? 'COMPREHENSIVE'
  
  if (finalExamType === 'NON_COMPREHENSIVE') {
    calculatedOverallFinal = (calculatedMidterm * 0.5) + (calculatedFinalPeriod * 0.5)
  } else {
    // COMPREHENSIVE
    calculatedOverallFinal = (calculatedMidterm * (1/3)) + (calculatedFinalPeriod * (2/3))
  }

  // Handle final overrides (INC, 5.00)
  const finalGradeOverride = record.finalGradeOverride || null

  const columnScores: Record<string, number | null> = {}
  columns.forEach(col => {
    columnScores[col.id] = getColumnScore(col)
  })

  return {
    student,
    midtermAttendanceVal,
    midtermQuizzesVal,
    finalAttendanceVal,
    finalQuizzesVal,
    columnScores,
    calculatedMidterm,
    calculatedFinalPeriod,
    calculatedOverallFinal,
    finalGradeOverride,
  }
}
