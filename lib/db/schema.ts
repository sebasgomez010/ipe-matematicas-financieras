import { boolean, integer, jsonb, pgTable, serial, text, timestamp, unique } from 'drizzle-orm/pg-core'

export type Role = 'student' | 'teacher' | 'admin'
export type LearningStyle = 'ludico' | 'visual' | 'auditivo'
export type ActivityType = 'activity' | 'evaluation'
// pending  = se está pidiendo la recomendación a n8n
// ready    = n8n/IA respondió correctamente
// fallback = n8n falló o no está configurado; se guardó un texto de respaldo
export type RecommendationStatus = 'pending' | 'ready' | 'fallback'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  role: text('role').$type<Role>().notNull().default('student'),
  learningStyle: text('learningStyle').$type<LearningStyle>(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const classes = pgTable('class', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  group: text('group').notNull(),
  code: text('code').notNull().unique(),
  teacherId: text('teacherId').notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const enrollments = pgTable(
  'enrollment',
  {
    id: serial('id').primaryKey(),
    classId: integer('classId').notNull(),
    studentId: text('studentId').notNull(),
    joinedAt: timestamp('joinedAt').notNull().defaultNow(),
  },
  (t) => [unique().on(t.classId, t.studentId)],
)

export const activities = pgTable('activity', {
  id: serial('id').primaryKey(),
  classId: integer('classId').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  type: text('type').$type<ActivityType>().notNull().default('activity'),
  topic: text('topic'),
  dueDate: timestamp('dueDate'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Fase 3: preguntas, intentos y respuestas
// ---------------------------------------------------------------------------

// Pregunta de selección múltiple dentro de una actividad.
// `options` guarda las opciones como un arreglo de textos: ["12%", "15%", ...]
// `correctOption` es la posición (0, 1, 2, 3) de la opción correcta.
export const questions = pgTable('question', {
  id: serial('id').primaryKey(),
  activityId: integer('activityId')
    .notNull()
    .references(() => activities.id, { onDelete: 'cascade' }),
  prompt: text('prompt').notNull(),
  options: jsonb('options').$type<string[]>().notNull(),
  correctOption: integer('correctOption').notNull(),
  explanation: text('explanation'),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

// Cada vez que un estudiante envía una actividad se crea un intento.
// `score` es el porcentaje de 0 a 100.
export const attempts = pgTable('attempt', {
  id: serial('id').primaryKey(),
  activityId: integer('activityId')
    .notNull()
    .references(() => activities.id, { onDelete: 'cascade' }),
  studentId: text('studentId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  correctCount: integer('correctCount').notNull(),
  totalQuestions: integer('totalQuestions').notNull(),
  score: integer('score').notNull(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

// Respuesta que el estudiante eligió en cada pregunta de un intento.
export const attemptAnswers = pgTable('attempt_answer', {
  id: serial('id').primaryKey(),
  attemptId: integer('attemptId')
    .notNull()
    .references(() => attempts.id, { onDelete: 'cascade' }),
  questionId: integer('questionId')
    .notNull()
    .references(() => questions.id, { onDelete: 'cascade' }),
  selectedOption: integer('selectedOption').notNull(),
  isCorrect: boolean('isCorrect').notNull(),
})

// ---------------------------------------------------------------------------
// Fase 4: recomendaciones de refuerzo (n8n + IA)
// ---------------------------------------------------------------------------

// Un intento con nota baja genera como máximo una recomendación.
export const recommendations = pgTable('recommendation', {
  id: serial('id').primaryKey(),
  attemptId: integer('attemptId')
    .notNull()
    .unique()
    .references(() => attempts.id, { onDelete: 'cascade' }),
  studentId: text('studentId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  activityId: integer('activityId')
    .notNull()
    .references(() => activities.id, { onDelete: 'cascade' }),
  topic: text('topic'),
  status: text('status').$type<RecommendationStatus>().notNull().default('pending'),
  content: text('content'),
  errorMessage: text('errorMessage'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})
