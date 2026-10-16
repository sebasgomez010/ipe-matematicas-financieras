-- Preguntas de selección múltiple de cada actividad
CREATE TABLE IF NOT EXISTS "question" (
  "id"            SERIAL PRIMARY KEY,
  "activityId"    INTEGER NOT NULL REFERENCES "activity"("id") ON DELETE CASCADE,
  "prompt"        TEXT NOT NULL,
  "options"       JSONB NOT NULL,             
  "correctOption" INTEGER NOT NULL,           
  "explanation"   TEXT,                      
  "position"      INTEGER NOT NULL DEFAULT 0, 
  "createdAt"     TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "question_activity_idx" ON "question" ("activityId");

-- Intentos de un estudiante en una actividad
CREATE TABLE IF NOT EXISTS "attempt" (
  "id"             SERIAL PRIMARY KEY,
  "activityId"     INTEGER NOT NULL REFERENCES "activity"("id") ON DELETE CASCADE,
  "studentId"      TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "correctCount"   INTEGER NOT NULL,
  "totalQuestions" INTEGER NOT NULL,
  "score"          INTEGER NOT NULL,         
  "createdAt"      TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "attempt_student_idx" ON "attempt" ("studentId");
CREATE INDEX IF NOT EXISTS "attempt_activity_idx" ON "attempt" ("activityId");

-- Respuesta elegida en cada pregunta de un intento
CREATE TABLE IF NOT EXISTS "attempt_answer" (
  "id"             SERIAL PRIMARY KEY,
  "attemptId"      INTEGER NOT NULL REFERENCES "attempt"("id") ON DELETE CASCADE,
  "questionId"     INTEGER NOT NULL REFERENCES "question"("id") ON DELETE CASCADE,
  "selectedOption" INTEGER NOT NULL,
  "isCorrect"      BOOLEAN NOT NULL
);
CREATE INDEX IF NOT EXISTS "attempt_answer_attempt_idx" ON "attempt_answer" ("attemptId");

-- Recomendaciones de refuerzo generadas por n8n + IA (o texto de respaldo)
CREATE TABLE IF NOT EXISTS "recommendation" (
  "id"           SERIAL PRIMARY KEY,
  "attemptId"    INTEGER NOT NULL UNIQUE REFERENCES "attempt"("id") ON DELETE CASCADE,
  "studentId"    TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "activityId"   INTEGER NOT NULL REFERENCES "activity"("id") ON DELETE CASCADE,
  "topic"        TEXT,
  "status"       TEXT NOT NULL DEFAULT 'pending', -- pending | ready | fallback
  "content"      TEXT,
  "errorMessage" TEXT,
  "createdAt"    TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt"    TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "recommendation_student_idx" ON "recommendation" ("studentId");
