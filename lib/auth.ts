import { betterAuth } from 'better-auth'
import { pool } from '@/lib/db'

// Orígenes (dirección + puerto) desde los que se permite iniciar sesión.
// Better Auth rechaza las peticiones que vienen de un origen que no esté en esta lista.
function getTrustedOrigins() {
  const origins: string[] = []

  // La URL configurada en .env.local (por ejemplo http://172.16.50.87:3000)
  if (process.env.BETTER_AUTH_URL) {
    origins.push(process.env.BETTER_AUTH_URL)
  }

  if (process.env.NODE_ENV === 'development') {
    origins.push('http://localhost:3000')
  }

  // Vercel (producción y previews)
  if (process.env.VERCEL_URL) {
    origins.push(`https://${process.env.VERCEL_URL}`)
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  }

  return origins
}

function getBaseURL() {
  if (process.env.BETTER_AUTH_URL) {
    return process.env.BETTER_AUTH_URL
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`
  }
  return undefined
}

export const auth = betterAuth({
  database: pool,
  baseURL: getBaseURL(),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      role: { type: 'string', required: false, defaultValue: 'student', input: true },
      learningStyle: { type: 'string', required: false, input: false },
    },
  },
  trustedOrigins: getTrustedOrigins(),
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  // Nota: se quitó el bloque "advanced.defaultCookieAttributes" que tenía v0.
  // Ese bloque marcaba las cookies como "secure", y los navegadores NO guardan
  // cookies "secure" cuando se entra por http://IP (sin https), así que el login fallaba.
  // Better Auth ya decide solo: cookies seguras con https, normales con http.
})
