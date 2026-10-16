-- Tablas que usa Better Auth (login)
CREATE TABLE IF NOT EXISTS "user" (
  "id"            TEXT PRIMARY KEY,
  "name"          TEXT NOT NULL,
  "email"         TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  "image"         TEXT,
  "role"          TEXT NOT NULL DEFAULT 'student', -- student | teacher | admin
  "learningStyle" TEXT,                            -- ludico | visual | auditivo
  "createdAt"     TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "session" (
  "id"        TEXT PRIMARY KEY,
  "expiresAt" TIMESTAMP NOT NULL,
  "token"     TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId"    TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id"                    TEXT PRIMARY KEY,
  "accountId"             TEXT NOT NULL,
  "providerId"            TEXT NOT NULL,
  "userId"                TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken"           TEXT,
  "refreshToken"          TEXT,
  "idToken"               TEXT,
  "accessTokenExpiresAt"  TIMESTAMP,
  "refreshTokenExpiresAt" TIMESTAMP,
  "scope"                 TEXT,
  "password"              TEXT,
  "createdAt"             TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt"             TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id"         TEXT PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value"      TEXT NOT NULL,
  "expiresAt"  TIMESTAMP NOT NULL,
  "createdAt"  TIMESTAMP DEFAULT NOW(),
  "updatedAt"  TIMESTAMP DEFAULT NOW()
);

-- Clases, inscripciones y actividades
CREATE TABLE IF NOT EXISTS "class" (
  "id"        SERIAL PRIMARY KEY,
  "name"      TEXT NOT NULL,
  "group"     TEXT NOT NULL,
  "code"      TEXT NOT NULL UNIQUE,
  "teacherId" TEXT NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "enrollment" (
  "id"        SERIAL PRIMARY KEY,
  "classId"   INTEGER NOT NULL,
  "studentId" TEXT NOT NULL,
  "joinedAt"  TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE ("classId", "studentId")
);

CREATE TABLE IF NOT EXISTS "activity" (
  "id"          SERIAL PRIMARY KEY,
  "classId"     INTEGER NOT NULL,
  "title"       TEXT NOT NULL,
  "description" TEXT,
  "type"        TEXT NOT NULL DEFAULT 'activity', -- activity | evaluation
  "topic"       TEXT,
  "dueDate"     TIMESTAMP,
  "createdAt"   TIMESTAMP NOT NULL DEFAULT NOW()
);
