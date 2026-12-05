export interface USTPGradeResult {
  grade: string
  label: string
  color: string
}

export interface StudentInfo {
  id: string
  name?: string
  universityId?: string
  [key: string]: any
}

export interface GradebookSettingsData {
  midtermQuizzesWeight?: number
  midtermAttendanceWeight?: number
  finalQuizzesWeight?: number
  finalAttendanceWeight?: number
  midtermContributionWeight?: number
  finalContributionWeight?: number
  finalExamType?: 'COMPREHENSIVE' | 'NON_COMPREHENSIVE'
  [key: string]: any
}

export interface GradebookRecordData {
  midtermAttendanceScore?: number | null
  midtermQuizzesScore?: number | null
  finalAttendanceScore?: number | null
  finalQuizzesScore?: number | null
  finalGradeScore?: number | null
  finalGradeOverride?: string | null
  [key: string]: any
}

export interface GradebookColumnData {
  id: string
  name: string
  period: 'MIDTERM' | 'FINAL'
  weight: number
  maxScore: number
  [key: string]: any
}

export interface AttendanceData {
  userId: string
  status: 'PRESENT' | 'LATE' | 'ABSENT' | string
  [key: string]: any
}

export interface SessionData {
  id: string
  period?: string
  attendances?: AttendanceData[]
  [key: string]: any
}

export interface SubmissionData {
  id?: string
  activityId: string
  userId: string
  score: number
  activity?: {
    id?: string
    period?: string
    sectionId?: string
    [key: string]: any
  }
  [key: string]: any
}

export interface DeployedActivityData {
  id: string
  period?: string
  gradebookColumnId?: string | null
  template?: {
    questions?: any
    [key: string]: any
  }
  [key: string]: any
}

export interface GradebookScoreData {
  id?: string
  columnId: string
  studentId: string
  score: number | null
  [key: string]: any
}

export interface CalculatedStudentGrade {
  student: StudentInfo
  midtermAttendanceVal: number
  midtermQuizzesVal: number
  finalAttendanceVal: number
  finalQuizzesVal: number
  columnScores: Record<string, number | null>
  calculatedMidterm: number
  calculatedFinalPeriod: number
  calculatedOverallFinal: number
  finalGradeScore: number | null
  finalGradeOverride: string | null
  isFinalOverridden: boolean
}

export const USTP_GRADE_MAP: Record<string, USTPGradeResult> = {
  '1.00': { grade: '1.00', label: 'Excellent', color: 'text-green-700 dark:text-green-400 font-extrabold' },
  '1.25': { grade: '1.25', label: 'Superior', color: 'text-green-600 dark:text-green-400 font-bold' },
  '1.50': { grade: '1.50', label: 'Very Good', color: 'text-green-600 dark:text-green-400 font-bold' },
  '1.75': { grade: '1.75', label: 'Good', color: 'text-green-600 dark:text-green-400 font-semibold' },
  '2.00': { grade: '2.00', label: 'Good', color: 'text-foreground font-semibold' },
  '2.25': { grade: '2.25', label: 'Satisfactory', color: 'text-foreground font-semibold' },
  '2.50': { grade: '2.50', label: 'Fairly Satisfactory', color: 'text-foreground' },
  '2.75': { grade: '2.75', label: 'Fair', color: 'text-yellow-600 dark:text-yellow-500' },
  '3.00': { grade: '3.00', label: 'Passing', color: 'text-yellow-600 dark:text-yellow-500 font-medium' },
  '3.25': { grade: '3.25', label: 'Conditional', color: 'text-orange-600 dark:text-orange-500 font-medium' },
  '3.50': { grade: '3.50', label: 'Conditional', color: 'text-orange-600 dark:text-orange-500 font-medium' },
  '3.75': { grade: '3.75', label: 'Conditional', color: 'text-orange-600 dark:text-orange-500 font-medium' },
  '4.00': { grade: '4.00', label: 'Conditional', color: 'text-orange-600 dark:text-orange-500 font-medium' },
  '5.00': { grade: '5.00', label: 'Failed', color: 'text-red-600 dark:text-red-500 font-bold' },
  'INC': { grade: 'INC', label: 'Incomplete', color: 'text-amber-600 dark:text-amber-400 font-bold' },
  'DRP': { grade: 'DRP', label: 'Dropped', color: 'text-muted-foreground font-bold' },
}

export const ALLOWED_FINAL_GRADE_OVERRIDES = [
  '1.00', '1.25', '1.50', '1.75', '2.00', '2.25', '2.50', '2.75', '3.00', '5.00', 'INC', 'DRP',
] as const

export function getUSTPGrade(percentage: number, period: 'MIDTERM' | 'FINAL'): USTPGradeResult {
  const roundPct = Math.round(percentage)
  if (roundPct >= 97) return USTP_GRADE_MAP['1.00']
  if (roundPct >= 94) return USTP_GRADE_MAP['1.25']
  if (roundPct >= 91) return USTP_GRADE_MAP['1.50']
  if (roundPct >= 88) return USTP_GRADE_MAP['1.75']
  if (roundPct >= 85) return USTP_GRADE_MAP['2.00']
  if (roundPct >= 82) return USTP_GRADE_MAP['2.25']
  if (roundPct >= 79) return USTP_GRADE_MAP['2.50']
  if (roundPct >= 76) return USTP_GRADE_MAP['2.75']
  if (roundPct >= 75) return USTP_GRADE_MAP['3.00']

  if (period === 'MIDTERM') {
    if (roundPct === 74) return USTP_GRADE_MAP['3.25']
    if (roundPct === 73) return USTP_GRADE_MAP['3.50']
    if (roundPct === 72) return USTP_GRADE_MAP['3.75']
    if (roundPct === 71) return USTP_GRADE_MAP['4.00']
  }

  return USTP_GRADE_MAP['5.00']
}

export function resolveFinalDisplayGrade(
  calc: Pick<CalculatedStudentGrade, 'calculatedOverallFinal' | 'finalGradeOverride' | 'finalGradeScore'>
): USTPGradeResult & { isOverridden: boolean } {
  const override = calc.finalGradeOverride?.trim()
  if (override) {
    const mapped = USTP_GRADE_MAP[override.toUpperCase()] || USTP_GRADE_MAP[override]
    if (mapped) {
      return { ...mapped, isOverridden: true }
    }
    return {
      grade: override,
      label: 'Final Grade',
      color: 'text-primary font-bold',
      isOverridden: true,
    }
  }

  const hasScoreOverride = calc.finalGradeScore !== null && calc.finalGradeScore !== undefined
  return {
    ...getUSTPGrade(calc.calculatedOverallFinal, 'FINAL'),
    isOverridden: hasScoreOverride,
  }
}

function parseActivityQuestionCount(act: DeployedActivityData): number {
  let totalQ = 10
  if (act.template?.questions) {
    try {
      const q = typeof act.template.questions === 'string'
        ? JSON.parse(act.template.questions)
        : act.template.questions
      if (Array.isArray(q)) totalQ = q.length
    } catch (e) {}
  }
  return totalQ
}

export function calculateStudentGrade(
  student: { id?: string; name?: string; universityId?: string; [key: string]: any },
  settings: GradebookSettingsData = {},
  record: GradebookRecordData = {},
  sessions: SessionData[] = [],
  submissions: SubmissionData[] = [],
  columns: GradebookColumnData[] = [],
  scores: GradebookScoreData[] = [],
  deployedActivities: DeployedActivityData[] = []
): CalculatedStudentGrade {
  record = record || {}
  const studentId = student.id || ''

  const calcAttendance = (period: string, overrideScore: number | null | undefined) => {
    if (overrideScore !== undefined && overrideScore !== null) return overrideScore
    const periodSessions = sessions.filter(s => s.period === period)
    if (periodSessions.length > 0) {
      let totalScore = 0
      periodSessions.forEach((s) => {
        const att = s.attendances?.find((a) => a.userId === studentId)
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
        const sub = submissions?.find((s) => s.activityId === act.id && s.userId === studentId)
        if (sub) {
          totalPctSum += sub.score
        } else {
          totalPctSum += 0
        }
      })
      return totalPctSum / unmappedActivities.length
    } else {
      const customColumnActivityIds = new Set(
        deployedActivities
          .filter(act => act.gradebookColumnId !== null && act.gradebookColumnId !== undefined)
          .map(act => act.id)
      )
      const studentSubs = submissions?.filter(
        (sub) => sub.userId === studentId && !customColumnActivityIds.has(sub.activityId) && sub.activity?.period === period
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

  const getColumnScore = (column: GradebookColumnData) => {
    const scoreObj = scores.find(s => s.columnId === column.id && s.studentId === studentId)
    if (scoreObj !== undefined && scoreObj !== null && scoreObj.score !== null) {
      return scoreObj.score
    }
    const mappedActivities = deployedActivities.filter(act => act.gradebookColumnId === column.id)
    if (mappedActivities.length > 0) {
      let totalPoints = 0
      let totalMax = 0
      let hasSubmissions = false

      mappedActivities.forEach(act => {
        const sub = submissions.find(s => s.activityId === act.id && s.userId === studentId)
        if (sub) {
          hasSubmissions = true
          const totalQ = parseActivityQuestionCount(act)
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

  let midtermSum = midtermQuizzesVal * (settings?.midtermQuizzesWeight ?? 20) +
                   midtermAttendanceVal * (settings?.midtermAttendanceWeight ?? 10)
  
  midtermColumns.forEach(col => {
    const raw = getColumnScore(col) ?? 0
    const pct = (raw / col.maxScore) * 100
    midtermSum += pct * col.weight
  })

  const calculatedMidterm = midtermSum / 100

  let finalSum = finalQuizzesVal * (settings?.finalQuizzesWeight ?? 20) +
                 finalAttendanceVal * (settings?.finalAttendanceWeight ?? 10)

  finalColumns.forEach(col => {
    const raw = getColumnScore(col) ?? 0
    const pct = (raw / col.maxScore) * 100
    finalSum += pct * col.weight
  })

  const calculatedFinalPeriod = finalSum / 100

  let calculatedOverallFinal = 0
  const finalExamType = settings?.finalExamType ?? 'COMPREHENSIVE'
  
  if (finalExamType === 'NON_COMPREHENSIVE') {
    calculatedOverallFinal = (calculatedMidterm * 0.5) + (calculatedFinalPeriod * 0.5)
  } else {
    calculatedOverallFinal = (calculatedMidterm * (1/3)) + (calculatedFinalPeriod * (2/3))
  }

  const hasFinalScoreOverride = record.finalGradeScore !== undefined && record.finalGradeScore !== null
  if (hasFinalScoreOverride) {
    calculatedOverallFinal = record.finalGradeScore as number
  }

  const finalGradeOverride = record.finalGradeOverride || null
  const finalGradeScore = hasFinalScoreOverride ? (record.finalGradeScore as number) : null

  const columnScores: Record<string, number | null> = {}
  columns.forEach(col => {
    columnScores[col.id] = getColumnScore(col)
  })

  return {
    student: student as StudentInfo,
    midtermAttendanceVal,
    midtermQuizzesVal,
    finalAttendanceVal,
    finalQuizzesVal,
    columnScores,
    calculatedMidterm,
    calculatedFinalPeriod,
    calculatedOverallFinal,
    finalGradeScore,
    finalGradeOverride,
    isFinalOverridden: Boolean(finalGradeOverride || hasFinalScoreOverride),
  }
}

export function calculateAllStudentGrades(
  students: StudentInfo[],
  settings: GradebookSettingsData = {},
  records: Record<string, GradebookRecordData> = {},
  sessions: SessionData[] = [],
  submissions: SubmissionData[] = [],
  columns: GradebookColumnData[] = [],
  scores: GradebookScoreData[] = [],
  deployedActivities: DeployedActivityData[] = []
): Record<string, CalculatedStudentGrade> {
  // Pre-filter sessions
  const midtermSessions = sessions.filter(s => s.period === 'MIDTERM')
  const finalSessions = sessions.filter(s => s.period === 'FINAL')

  // Pre-index session attendances by studentId: studentId -> { midtermTotal, finalTotal }
  const midtermAttendanceMap = new Map<string, number>()
  midtermSessions.forEach(s => {
    s.attendances?.forEach(att => {
      let score = 0
      if (att.status === 'PRESENT') score = 100
      else if (att.status === 'LATE') score = 50
      if (score > 0) {
        midtermAttendanceMap.set(att.userId, (midtermAttendanceMap.get(att.userId) || 0) + score)
      }
    })
  })

  const finalAttendanceMap = new Map<string, number>()
  finalSessions.forEach(s => {
    s.attendances?.forEach(att => {
      let score = 0
      if (att.status === 'PRESENT') score = 100
      else if (att.status === 'LATE') score = 50
      if (score > 0) {
        finalAttendanceMap.set(att.userId, (finalAttendanceMap.get(att.userId) || 0) + score)
      }
    })
  })

  // Pre-index submissions: `${userId}_${activityId}` -> submission
  const submissionsMap = new Map<string, SubmissionData>()
  submissions.forEach(sub => {
    submissionsMap.set(`${sub.userId}_${sub.activityId}`, sub)
  })

  // Pre-index scores: `${studentId}_${columnId}` -> score
  const scoresMap = new Map<string, number | null>()
  scores.forEach(s => {
    scoresMap.set(`${s.studentId}_${s.columnId}`, s.score)
  })

  // Pre-filter activities and parse question counts
  const unmappedMidtermActs = deployedActivities.filter(
    act => act.period === 'MIDTERM' && (act.gradebookColumnId === null || act.gradebookColumnId === undefined)
  )
  const unmappedFinalActs = deployedActivities.filter(
    act => act.period === 'FINAL' && (act.gradebookColumnId === null || act.gradebookColumnId === undefined)
  )

  const customColumnActivityIds = new Set(
    deployedActivities
      .filter(act => act.gradebookColumnId !== null && act.gradebookColumnId !== undefined)
      .map(act => act.id)
  )

  const activitiesByColumn = new Map<string, Array<{ act: DeployedActivityData; totalQ: number }>>()
  deployedActivities.forEach(act => {
    if (act.gradebookColumnId) {
      const list = activitiesByColumn.get(act.gradebookColumnId) || []
      list.push({ act, totalQ: parseActivityQuestionCount(act) })
      activitiesByColumn.set(act.gradebookColumnId, list)
    }
  })

  const midtermColumns = columns.filter(c => c.period === 'MIDTERM')
  const finalColumns = columns.filter(c => c.period === 'FINAL')

  const results: Record<string, CalculatedStudentGrade> = {}

  for (const student of students) {
    const studentId = student.id || ''
    const record = (student.id ? records[student.id] : undefined) || {}

    // Attendance calculations (O(1))
    let midtermAttendanceVal = 0
    if (record.midtermAttendanceScore !== undefined && record.midtermAttendanceScore !== null) {
      midtermAttendanceVal = record.midtermAttendanceScore
    } else if (midtermSessions.length > 0) {
      midtermAttendanceVal = (midtermAttendanceMap.get(studentId) || 0) / midtermSessions.length
    }

    let finalAttendanceVal = 0
    if (record.finalAttendanceScore !== undefined && record.finalAttendanceScore !== null) {
      finalAttendanceVal = record.finalAttendanceScore
    } else if (finalSessions.length > 0) {
      finalAttendanceVal = (finalAttendanceMap.get(studentId) || 0) / finalSessions.length
    }

    // Quizzes calculation
    let midtermQuizzesVal = 0
    if (record.midtermQuizzesScore !== undefined && record.midtermQuizzesScore !== null) {
      midtermQuizzesVal = record.midtermQuizzesScore
    } else if (unmappedMidtermActs.length > 0) {
      let total = 0
      for (const act of unmappedMidtermActs) {
        const sub = submissionsMap.get(`${studentId}_${act.id}`)
        if (sub) total += sub.score
      }
      midtermQuizzesVal = total / unmappedMidtermActs.length
    } else {
      const studentSubs = submissions.filter(
        sub => sub.userId === studentId && !customColumnActivityIds.has(sub.activityId) && sub.activity?.period === 'MIDTERM'
      )
      if (studentSubs.length > 0) {
        midtermQuizzesVal = studentSubs.reduce((acc, sub) => acc + sub.score, 0) / studentSubs.length
      }
    }

    let finalQuizzesVal = 0
    if (record.finalQuizzesScore !== undefined && record.finalQuizzesScore !== null) {
      finalQuizzesVal = record.finalQuizzesScore
    } else if (unmappedFinalActs.length > 0) {
      let total = 0
      for (const act of unmappedFinalActs) {
        const sub = submissionsMap.get(`${studentId}_${act.id}`)
        if (sub) total += sub.score
      }
      finalQuizzesVal = total / unmappedFinalActs.length
    } else {
      const studentSubs = submissions.filter(
        sub => sub.userId === studentId && !customColumnActivityIds.has(sub.activityId) && sub.activity?.period === 'FINAL'
      )
      if (studentSubs.length > 0) {
        finalQuizzesVal = studentSubs.reduce((acc, sub) => acc + sub.score, 0) / studentSubs.length
      }
    }

    // Custom Column calculations
    const columnScores: Record<string, number | null> = {}
    const getColumnScoreFast = (col: GradebookColumnData): number | null => {
      const directScore = scoresMap.get(`${studentId}_${col.id}`)
      if (directScore !== undefined && directScore !== null) {
        return directScore
      }
      const mapped = activitiesByColumn.get(col.id)
      if (mapped && mapped.length > 0) {
        let totalPoints = 0
        let totalMax = 0
        let hasSubmissions = false

        for (const { act, totalQ } of mapped) {
          const sub = submissionsMap.get(`${studentId}_${act.id}`)
          if (sub) {
            hasSubmissions = true
            const rawScore = Math.round((sub.score / 100) * totalQ)
            totalPoints += rawScore
            totalMax += totalQ
          }
        }

        if (hasSubmissions && totalMax > 0) {
          return (totalPoints / totalMax) * col.maxScore
        }
      }
      return null
    }

    for (const col of columns) {
      columnScores[col.id] = getColumnScoreFast(col)
    }

    // Midterm grade
    let midtermSum = midtermQuizzesVal * (settings?.midtermQuizzesWeight ?? 20) +
                     midtermAttendanceVal * (settings?.midtermAttendanceWeight ?? 10)
    for (const col of midtermColumns) {
      const raw = columnScores[col.id] ?? 0
      const pct = (raw / col.maxScore) * 100
      midtermSum += pct * col.weight
    }
    const calculatedMidterm = midtermSum / 100

    // Final grade
    let finalSum = finalQuizzesVal * (settings?.finalQuizzesWeight ?? 20) +
                   finalAttendanceVal * (settings?.finalAttendanceWeight ?? 10)
    for (const col of finalColumns) {
      const raw = columnScores[col.id] ?? 0
      const pct = (raw / col.maxScore) * 100
      finalSum += pct * col.weight
    }
    const calculatedFinalPeriod = finalSum / 100

    // Overall final grade
    let calculatedOverallFinal = 0
    const finalExamType = settings?.finalExamType ?? 'COMPREHENSIVE'
    if (finalExamType === 'NON_COMPREHENSIVE') {
      calculatedOverallFinal = (calculatedMidterm * 0.5) + (calculatedFinalPeriod * 0.5)
    } else {
      calculatedOverallFinal = (calculatedMidterm * (1 / 3)) + (calculatedFinalPeriod * (2 / 3))
    }

    const hasFinalScoreOverride = record.finalGradeScore !== undefined && record.finalGradeScore !== null
    if (hasFinalScoreOverride) {
      calculatedOverallFinal = record.finalGradeScore as number
    }

    const finalGradeOverride = record.finalGradeOverride || null
    const finalGradeScore = hasFinalScoreOverride ? (record.finalGradeScore as number) : null

    results[studentId] = {
      student,
      midtermAttendanceVal,
      midtermQuizzesVal,
      finalAttendanceVal,
      finalQuizzesVal,
      columnScores,
      calculatedMidterm,
      calculatedFinalPeriod,
      calculatedOverallFinal,
      finalGradeScore,
      finalGradeOverride,
      isFinalOverridden: Boolean(finalGradeOverride || hasFinalScoreOverride),
    }
  }

  return results
}
