// Calificación automática de una actividad.
// Este archivo NO toca la base de datos: solo recibe datos y devuelve un resultado.
// Así se puede probar fácilmente con pruebas unitarias (ver lib/grading.test.ts).

export type GradableQuestion = {
  id: number
  correctOption: number
}

// Respuestas del estudiante: { idPregunta: posiciónElegida }
export type StudentAnswers = Record<number, number>

export type GradedAnswer = {
  questionId: number
  selectedOption: number
  isCorrect: boolean
}

export type GradeResult = {
  answers: GradedAnswer[]
  correctCount: number
  totalQuestions: number
  score: number // porcentaje de 0 a 100
}

// Revisa que el estudiante haya respondido todas las preguntas.
export function findUnansweredQuestions(questions: GradableQuestion[], answers: StudentAnswers): number[] {
  const missing: number[] = []

  for (const question of questions) {
    const selected = answers[question.id]
    if (selected === undefined || selected === null) {
      missing.push(question.id)
    }
  }

  return missing
}

// Compara cada respuesta con la opción correcta y calcula la nota.
export function gradeAnswers(questions: GradableQuestion[], answers: StudentAnswers): GradeResult {
  const graded: GradedAnswer[] = []
  let correctCount = 0

  for (const question of questions) {
    const selectedOption = answers[question.id]
    const isCorrect = selectedOption === question.correctOption

    if (isCorrect) {
      correctCount = correctCount + 1
    }

    graded.push({
      questionId: question.id,
      selectedOption: selectedOption,
      isCorrect: isCorrect,
    })
  }

  const totalQuestions = questions.length
  let score = 0
  if (totalQuestions > 0) {
    score = Math.round((correctCount / totalQuestions) * 100)
  }

  return { answers: graded, correctCount, totalQuestions, score }
}
