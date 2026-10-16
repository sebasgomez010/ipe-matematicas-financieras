'use server'

// Acciones de servidor de la Fase 3 y 4:
//  - El docente agrega / elimina preguntas de una actividad.
//  - El estudiante resuelve la actividad y se califica automáticamente.
//  - Si la nota es baja se pide una recomendación de refuerzo a n8n.

import { db } from '@/lib/db'
import {
  activities,
  attemptAnswers,
  attempts,
  classes,
  enrollments,
  questions,
  recommendations,
  user,
} from '@/lib/db/schema'
import { requireUser } from '@/lib/session'
import { findUnansweredQuestions, gradeAnswers } from '@/lib/grading'
import type { StudentAnswers } from '@/lib/grading'
import { generateRecommendation } from '@/lib/recommendations'
import type { FailedQuestion } from '@/lib/recommendations'
import { NO_TOPIC_LABEL, PASSING_SCORE } from '@/lib/topics'
import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'

type CurrentUser = Awaited<ReturnType<typeof requireUser>>

// ---------------------------------------------------------------------------
// Permisos
// ---------------------------------------------------------------------------

// Busca la actividad y su clase, y dice si el usuario es docente de esa clase
// o estudiante inscrito. Devuelve null si no tiene acceso.
async function loadActivityWithAccess(activityId: number, current: CurrentUser) {
  const [activity] = await db.select().from(activities).where(eq(activities.id, activityId))
  if (!activity) return null

  const [cls] = await db.select().from(classes).where(eq(classes.id, activity.classId))
  if (!cls) return null

  const isTeacher = cls.teacherId === current.id || current.role === 'admin'
  if (isTeacher) {
    return { activity, cls, isTeacher: true }
  }

  const [enrolled] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.classId, cls.id), eq(enrollments.studentId, current.id)))
  if (!enrolled) return null

  return { activity, cls, isTeacher: false }
}

// ---------------------------------------------------------------------------
// Lectura de datos para la página /activities/[id]
// ---------------------------------------------------------------------------

export async function getActivityPageData(activityId: number) {
  const current = await requireUser()
  const access = await loadActivityWithAccess(activityId, current)
  if (!access) return null

  const questionRows = await db
    .select()
    .from(questions)
    .where(eq(questions.activityId, activityId))
    .orderBy(asc(questions.position), asc(questions.id))

  if (access.isTeacher) {
    const results = await getTeacherResults(activityId, access.cls.id)
    return { ...access, current, questions: questionRows, results, student: null }
  }

  const student = await getStudentActivityData(activityId, current.id)
  return { ...access, current, questions: questionRows, results: null, student }
}

// Resultados de todos los estudiantes de la clase en esta actividad (vista docente).
async function getTeacherResults(activityId: number, classId: number) {
  const students = await db
    .select({ id: user.id, name: user.name })
    .from(enrollments)
    .innerJoin(user, eq(enrollments.studentId, user.id))
    .where(eq(enrollments.classId, classId))
    .orderBy(asc(user.name))

  const attemptRows = await db
    .select()
    .from(attempts)
    .where(eq(attempts.activityId, activityId))
    .orderBy(asc(attempts.createdAt))

  const results = []
  for (const student of students) {
    const studentAttempts = attemptRows.filter((a) => a.studentId === student.id)
    let lastScore: number | null = null
    if (studentAttempts.length > 0) {
      lastScore = studentAttempts[studentAttempts.length - 1].score
    }
    results.push({ studentId: student.id, name: student.name, attempts: studentAttempts.length, lastScore })
  }
  return results
}

// Intentos del estudiante, detalle del último intento y su recomendación.
async function getStudentActivityData(activityId: number, studentId: string) {
  const history = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.activityId, activityId), eq(attempts.studentId, studentId)))
    .orderBy(desc(attempts.createdAt))

  if (history.length === 0) {
    return { history, lastAttempt: null, lastAnswers: [], recommendation: null }
  }

  const lastAttempt = history[0]

  const lastAnswers = await db
    .select()
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attemptId, lastAttempt.id))

  const [recommendation] = await db
    .select()
    .from(recommendations)
    .where(eq(recommendations.attemptId, lastAttempt.id))

  return { history, lastAttempt, lastAnswers, recommendation: recommendation ?? null }
}

// ---------------------------------------------------------------------------
// Docente: preguntas
// ---------------------------------------------------------------------------

export async function addQuestion(formData: FormData) {
  const teacher = await requireUser(['teacher', 'admin'])
  const activityId = Number(formData.get('activityId'))
  const prompt = String(formData.get('prompt') ?? '').trim()
  const explanation = String(formData.get('explanation') ?? '').trim() || null
  const correctRaw = formData.get('correctOption')

  if (!activityId) return { error: 'Actividad inválida.' }
  if (!prompt) return { error: 'Escribe el enunciado de la pregunta.' }

  // Leer las 4 opciones del formulario y quedarnos solo con las que tienen texto.
  // Guardamos la posición original para saber cuál era la correcta.
  const options: string[] = []
  let correctOption = -1
  for (let i = 0; i < 4; i++) {
    const text = String(formData.get(`option${i}`) ?? '').trim()
    if (!text) continue

    if (String(i) === correctRaw) {
      correctOption = options.length
    }
    options.push(text)
  }

  if (options.length < 2) return { error: 'Escribe al menos 2 opciones.' }
  if (correctOption === -1) return { error: 'Marca cuál opción es la correcta (y que tenga texto).' }

  const access = await loadActivityWithAccess(activityId, teacher)
  if (!access || !access.isTeacher) return { error: 'Sin permiso.' }

  // La nueva pregunta va al final de la lista.
  const existing = await db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.activityId, activityId))

  await db.insert(questions).values({
    activityId,
    prompt,
    options,
    correctOption,
    explanation,
    position: existing.length + 1,
  })

  revalidatePath(`/activities/${activityId}`)
  return { ok: true }
}

// Se usa directamente como action de un <form>, por eso no devuelve nada.
export async function deleteQuestion(formData: FormData): Promise<void> {
  const teacher = await requireUser(['teacher', 'admin'])
  const questionId = Number(formData.get('questionId'))
  if (!questionId) return

  const [question] = await db.select().from(questions).where(eq(questions.id, questionId))
  if (!question) return

  const access = await loadActivityWithAccess(question.activityId, teacher)
  if (!access || !access.isTeacher) return

  await db.delete(questions).where(eq(questions.id, questionId))
  revalidatePath(`/activities/${question.activityId}`)
}

// ---------------------------------------------------------------------------
// Estudiante: enviar respuestas
// ---------------------------------------------------------------------------

export async function submitAttempt(activityId: number, answers: StudentAnswers) {
  const student = await requireUser(['student'])

  const access = await loadActivityWithAccess(activityId, student)
  if (!access) return { error: 'No tienes acceso a esta actividad.' }

  const questionRows = await db
    .select()
    .from(questions)
    .where(eq(questions.activityId, activityId))
    .orderBy(asc(questions.position), asc(questions.id))

  if (questionRows.length === 0) return { error: 'Esta actividad aún no tiene preguntas.' }

  // Las evaluaciones solo permiten un intento.
  if (access.activity.type === 'evaluation') {
    const [previous] = await db
      .select({ id: attempts.id })
      .from(attempts)
      .where(and(eq(attempts.activityId, activityId), eq(attempts.studentId, student.id)))
    if (previous) return { error: 'Ya presentaste esta evaluación.' }
  }

  const missing = findUnansweredQuestions(questionRows, answers)
  if (missing.length > 0) return { error: 'Responde todas las preguntas antes de enviar.' }

  // La nota se calcula SIEMPRE en el servidor, nunca en el navegador.
  const result = gradeAnswers(questionRows, answers)

  // Guardar el intento y sus respuestas juntos: si algo falla no queda a medias.
  const attemptId = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(attempts)
      .values({
        activityId,
        studentId: student.id,
        correctCount: result.correctCount,
        totalQuestions: result.totalQuestions,
        score: result.score,
      })
      .returning({ id: attempts.id })

    const answerRows = result.answers.map((answer) => ({
      attemptId: created.id,
      questionId: answer.questionId,
      selectedOption: answer.selectedOption,
      isCorrect: answer.isCorrect,
    }))
    await tx.insert(attemptAnswers).values(answerRows)

    return created.id
  })

  // Regla de recomendación: solo si la nota es menor a la nota mínima.
  if (result.score < PASSING_SCORE) {
    await createRecommendation(attemptId)
  }

  revalidatePath(`/activities/${activityId}`)
  revalidatePath(`/classes/${access.cls.id}`)
  return { ok: true, score: result.score }
}

// ---------------------------------------------------------------------------
// Recomendaciones (Fase 4)
// ---------------------------------------------------------------------------

// Arma el contexto pedagógico del intento (sin datos personales).
async function buildRecommendationContext(attemptId: number) {
  const [attempt] = await db.select().from(attempts).where(eq(attempts.id, attemptId))
  if (!attempt) return null

  const [activity] = await db.select().from(activities).where(eq(activities.id, attempt.activityId))
  if (!activity) return null

  const [student] = await db
    .select({ learningStyle: user.learningStyle })
    .from(user)
    .where(eq(user.id, attempt.studentId))

  const answerRows = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId))

  const wrongQuestionIds: number[] = []
  const selectedByQuestion: Record<number, number> = {}
  for (const answer of answerRows) {
    selectedByQuestion[answer.questionId] = answer.selectedOption
    if (!answer.isCorrect) {
      wrongQuestionIds.push(answer.questionId)
    }
  }

  const failedQuestions: FailedQuestion[] = []
  if (wrongQuestionIds.length > 0) {
    const wrongQuestions = await db.select().from(questions).where(inArray(questions.id, wrongQuestionIds))
    for (const question of wrongQuestions) {
      const selected = selectedByQuestion[question.id]
      failedQuestions.push({
        prompt: question.prompt,
        options: question.options,
        correctAnswer: question.options[question.correctOption] ?? '',
        selectedAnswer: question.options[selected] ?? '',
        explanation: question.explanation,
      })
    }
  }

  return {
    attempt,
    activity,
    topic: activity.topic ?? NO_TOPIC_LABEL,
    learningStyle: student?.learningStyle ?? null,
    failedQuestions,
  }
}

async function createRecommendation(attemptId: number) {
  const context = await buildRecommendationContext(attemptId)
  if (!context) return

  // 1. Guardar primero como "pending" para dejar rastro aunque n8n falle.
  const [created] = await db
    .insert(recommendations)
    .values({
      attemptId,
      studentId: context.attempt.studentId,
      activityId: context.activity.id,
      topic: context.topic,
      status: 'pending',
    })
    .returning({ id: recommendations.id })

  await requestAndSaveRecommendation(created.id, context)
}

async function requestAndSaveRecommendation(
  recommendationId: number,
  context: NonNullable<Awaited<ReturnType<typeof buildRecommendationContext>>>,
) {
  // 2. Pedir la recomendación a n8n (si falla, devuelve un texto de respaldo).
  const result = await generateRecommendation({
    requestId: recommendationId,
    topic: context.topic,
    activityTitle: context.activity.title,
    activityType: context.activity.type,
    learningStyle: context.learningStyle,
    score: context.attempt.score,
    failedQuestions: context.failedQuestions,
  })

  if (result.errorMessage) {
    // Queda en los logs del servidor para poder revisar la incidencia.
    console.error(`[recomendacion ${recommendationId}] ${result.errorMessage}`)
  }

  // 3. Guardar el resultado.
  await db
    .update(recommendations)
    .set({
      status: result.status,
      content: result.content,
      errorMessage: result.errorMessage,
      updatedAt: new Date(),
    })
    .where(eq(recommendations.id, recommendationId))
}

// El estudiante puede volver a pedir la recomendación si se usó el respaldo.
export async function retryRecommendation(formData: FormData): Promise<void> {
  const student = await requireUser(['student'])
  const recommendationId = Number(formData.get('recommendationId'))
  if (!recommendationId) return

  const [recommendation] = await db
    .select()
    .from(recommendations)
    .where(and(eq(recommendations.id, recommendationId), eq(recommendations.studentId, student.id)))
  if (!recommendation) return
  if (recommendation.status === 'ready') return

  const context = await buildRecommendationContext(recommendation.attemptId)
  if (!context) return

  await requestAndSaveRecommendation(recommendation.id, context)
  revalidatePath(`/activities/${recommendation.activityId}`)
}
