export interface SubmittedLink {
  prompt: string
  url: string
}

export function extractSubmittedLinks(questions: unknown, answers: unknown): SubmittedLink[] {
  if (!Array.isArray(questions) || typeof answers !== 'object' || answers === null || Array.isArray(answers)) {
    return []
  }

  const answerMap = answers as Record<string, unknown>

  return questions.flatMap((question: unknown) => {
    if (typeof question !== 'object' || question === null || Array.isArray(question)) return []

    const item = question as { id?: unknown; prompt?: unknown; type?: unknown }
    if (item.type !== 'EXTERNAL_LINK' || typeof item.id !== 'string') return []

    const submittedValue = answerMap[item.id]
    if (typeof submittedValue !== 'string' || !submittedValue.trim()) return []

    try {
      const url = new URL(submittedValue.trim())
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return []

      return [{
        prompt: typeof item.prompt === 'string' && item.prompt.trim()
          ? item.prompt.trim()
          : 'Submitted document',
        url: url.toString(),
      }]
    } catch {
      return []
    }
  })
}
