export interface QuestionItem {
  id?: string;
  type: 'MCQ' | 'PARSON' | 'DEBUG' | 'ESSAY' | 'EXTERNAL_LINK' | string;
  prompt?: string;
  maxScore?: number;
  options?: string[];
  correctIndex?: number | string;
  correctCode?: string;
  correctedCode?: string;
  buggyCode?: string;
  starterCode?: string;
  starterLines?: string[];
  explanation?: string;
  codeSnippet?: string;
  codeLanguage?: string;
}

export interface ActivityGradingResult {
  score: number | null; // null if manual grading is required
  rawCalculatedScore: number; // 0 - 100
  earnedScore: number;
  totalMaxScore: number;
  hasManualGrading: boolean;
}

export interface DetailedQuestionReview {
  id: string;
  index: number;
  type: string;
  prompt?: string;
  maxScore: number;
  earnedScore: number;
  isCorrect: boolean;
  options: string[];
  correctIndex: number | null;
  correctCode: string | null;
  correctedCode: string | null;
  buggyCode: string | null;
  starterCode: string | null;
  starterLines: string[];
  studentAnswer: any;
  explanation: string | null;
  codeSnippet: string | null;
  codeLanguage: string | null;
}

/**
 * Safely parses raw template questions into a typed array.
 */
export function parseQuestions(questionsRaw: unknown): QuestionItem[] {
  if (!questionsRaw) return [];
  if (Array.isArray(questionsRaw)) return questionsRaw as QuestionItem[];
  if (typeof questionsRaw === 'string') {
    try {
      const parsed = JSON.parse(questionsRaw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Evaluates whether a single question's answer is correct.
 */
export function evaluateQuestionAnswer(
  q: QuestionItem,
  studentAnswer: any,
  submissionScore?: number | null
): { isCorrect: boolean; earnedScore: number; qMax: number } {
  const qMax = typeof q.maxScore === 'number' ? q.maxScore : 1;
  let isCorrect = false;
  let earnedScore = 0;

  if (q.type === 'MCQ') {
    if (studentAnswer !== undefined && studentAnswer !== null && Number(studentAnswer) === Number(q.correctIndex)) {
      isCorrect = true;
      earnedScore = qMax;
    }
  } else if (q.type === 'PARSON') {
    const studentCode = Array.isArray(studentAnswer)
      ? studentAnswer.join('').replace(/\s+/g, '')
      : typeof studentAnswer === 'string'
      ? studentAnswer.replace(/\s+/g, '')
      : '';
    const expectedCode = (q.correctCode || '').replace(/\s+/g, '');
    if (studentCode.length > 0 && studentCode === expectedCode) {
      isCorrect = true;
      earnedScore = qMax;
    }
  } else if (q.type === 'DEBUG') {
    const studentClean = typeof studentAnswer === 'string' ? studentAnswer.replace(/\s+/g, '') : '';
    const expectedClean = (q.correctedCode || '').replace(/\s+/g, '');
    if (studentClean.length > 0 && studentClean === expectedClean) {
      isCorrect = true;
      earnedScore = qMax;
    }
  } else if (q.type === 'ESSAY' || q.type === 'EXTERNAL_LINK') {
    isCorrect = (submissionScore ?? 0) > 0;
  }

  return { isCorrect, earnedScore, qMax };
}

/**
 * Calculates total scores and manual grading status for an activity submission.
 */
export function gradeActivitySubmission(
  questionsRaw: unknown,
  answers: Record<string, any>
): ActivityGradingResult {
  const questions = parseQuestions(questionsRaw);
  let earnedScore = 0;
  let totalMaxScore = 0;
  let hasManualGrading = false;

  for (const q of questions) {
    const { earnedScore: qEarned, qMax } = evaluateQuestionAnswer(q, q.id ? answers[q.id] : undefined);
    totalMaxScore += qMax;

    if (q.type === 'ESSAY' || q.type === 'EXTERNAL_LINK') {
      hasManualGrading = true;
    } else {
      earnedScore += qEarned;
    }
  }

  const rawCalculatedScore = totalMaxScore > 0 ? (earnedScore / totalMaxScore) * 100 : 0;
  const score = hasManualGrading ? null : rawCalculatedScore;

  return {
    score,
    rawCalculatedScore,
    earnedScore,
    totalMaxScore,
    hasManualGrading,
  };
}

/**
 * Builds the comprehensive question-by-question breakdown for student feedback reviews.
 */
export function buildDetailedQuestionReviews(
  questionsRaw: unknown,
  answersRaw: unknown,
  submissionScore?: number | null
): { detailedQuestions: DetailedQuestionReview[]; totalMaxScore: number; rawScore: number; unpenalizedScore: number } {
  const questions = parseQuestions(questionsRaw);
  const studentAnswers = answersRaw && typeof answersRaw === 'object' ? (answersRaw as Record<string, any>) : {};

  let totalMaxScore = 0;
  let rawEarnedPoints = 0;

  const detailedQuestions: DetailedQuestionReview[] = questions.map((q, idx) => {
    const studentAnswer = q.id ? studentAnswers[q.id] : undefined;
    const { isCorrect, earnedScore, qMax } = evaluateQuestionAnswer(q, studentAnswer, submissionScore);
    totalMaxScore += qMax;
    rawEarnedPoints += earnedScore;

    return {
      id: q.id || `q_${idx}`,
      index: idx + 1,
      type: q.type,
      prompt: q.prompt,
      maxScore: qMax,
      earnedScore,
      isCorrect,
      options: q.options || [],
      correctIndex: q.correctIndex !== undefined && q.correctIndex !== null ? Number(q.correctIndex) : null,
      correctCode: q.correctCode || null,
      correctedCode: q.correctedCode || null,
      buggyCode: q.buggyCode || null,
      starterCode: q.starterCode || null,
      starterLines: q.starterLines || [],
      studentAnswer: studentAnswer ?? null,
      explanation: q.explanation || null,
      codeSnippet: q.codeSnippet || null,
      codeLanguage: q.codeLanguage || null,
    };
  });

  const rawScore = totalMaxScore > 0 ? Math.max(0, Math.round(((submissionScore ?? 0) / 100) * totalMaxScore)) : 0;

  return {
    detailedQuestions,
    totalMaxScore,
    rawScore,
    unpenalizedScore: rawEarnedPoints,
  };
}
