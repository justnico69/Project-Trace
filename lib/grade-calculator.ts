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
  submissions: any[],
  columns: any[] = [],
  scores: any[] = [],
  deployedActivities: any[] = []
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
  const customColumnActivityIds = new Set(
    deployedActivities
      .filter(act => act.gradebookColumnId !== null && act.gradebookColumnId !== undefined)
      .map(act => act.id)
  )

  let quizzesVal = 100
  if (record.quizzesScore !== undefined && record.quizzesScore !== null) {
    quizzesVal = record.quizzesScore
  } else {
    // Get all general (unmapped) deployed activities for this section
    const unmappedActivities = deployedActivities.filter(
      act => act.gradebookColumnId === null || act.gradebookColumnId === undefined
    )

    if (unmappedActivities.length > 0) {
      let totalPctSum = 0
      unmappedActivities.forEach((act) => {
        const sub = submissions?.find((s) => s.activityId === act.id && s.userId === student.id)
        if (sub) {
          totalPctSum += sub.score
        } else {
          totalPctSum += 0 // Missing quiz counts as 0
        }
      })
      quizzesVal = totalPctSum / unmappedActivities.length
    } else {
      // Fallback if deployedActivities is not provided
      const studentSubs = submissions?.filter(
        (sub) => sub.userId === student.id && !customColumnActivityIds.has(sub.activityId)
      ) || []
      if (studentSubs.length > 0) {
        const totalScore = studentSubs.reduce((acc, sub) => acc + sub.score, 0)
        quizzesVal = totalScore / studentSubs.length
      }
    }
  }

  // 3. Dynamic Custom Columns Calculation
  const midtermColumns = columns.filter(c => c.period === 'MIDTERM')
  const finalColumns = columns.filter(c => c.period === 'FINAL')

  const getColumnScore = (column: any) => {
    // Check for manual score override/entry first
    const scoreObj = scores.find(s => s.columnId === column.id && s.studentId === student.id)
    if (scoreObj !== undefined && scoreObj !== null && scoreObj.score !== null) {
      return scoreObj.score
    }

    // Otherwise, check if there are quiz activities mapped to this column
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
              if (Array.isArray(q)) {
                totalQ = q.length
              }
            } catch (e) {}
          }
          const rawScore = Math.round((sub.score / 100) * totalQ)
          totalPoints += rawScore
          totalMax += totalQ
        }
      })

      if (hasSubmissions && totalMax > 0) {
        const pct = totalPoints / totalMax
        return pct * column.maxScore
      }
    }

    return null // Return null if no score/submission exists
  }

  // Calculate Midterm Custom Columns Contributions
  let midtermSum = quizzesVal * (settings?.midtermQuizzesWeight ?? 20) +
                   attendanceVal * (settings?.midtermAttendanceWeight ?? 10)
  
  midtermColumns.forEach(col => {
    const raw = getColumnScore(col) ?? 0
    const pct = (raw / col.maxScore) * 100
    midtermSum += pct * col.weight
  })

  const calculatedMidterm = midtermSum / 100

  // Calculate Final Custom Columns Contributions
  let finalSum = quizzesVal * (settings?.finalQuizzesWeight ?? 20) +
                 attendanceVal * (settings?.finalAttendanceWeight ?? 10)

  finalColumns.forEach(col => {
    const raw = getColumnScore(col) ?? 0
    const pct = (raw / col.maxScore) * 100
    finalSum += pct * col.weight
  })

  const calculatedFinalPeriod = finalSum / 100

  // Calculate Overall Final Grade
  const calculatedOverallFinal =
    (calculatedMidterm * (settings?.midtermContributionWeight ?? 33.33) +
      calculatedFinalPeriod * (settings?.finalContributionWeight ?? 66.67)) /
    100

  // Build key-value map of column scores to return
  const columnScores: Record<string, number | null> = {}
  columns.forEach(col => {
    columnScores[col.id] = getColumnScore(col)
  })

  return {
    student,
    attendanceVal,
    quizzesVal,
    columnScores,
    calculatedMidterm,
    calculatedFinalPeriod,
    calculatedOverallFinal,
  }
}
