import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDatabase = globalThis as typeof globalThis & { pharmassistPool?: Pool }

function getConnectionString() {
  const configured = process.env.DATABASE_URL
  if (!configured) return undefined
  try {
    const url = new URL(configured)
    const mode = url.searchParams.get('sslmode')?.toLowerCase()
    if (mode && ['prefer', 'require', 'verify-ca'].includes(mode)) url.searchParams.set('sslmode', 'verify-full')
    return url.toString()
  } catch {
    return configured
  }
}

export const pool = globalForDatabase.pharmassistPool ?? new Pool({
  connectionString: getConnectionString(),
  max: 8,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
})

if (process.env.NODE_ENV !== 'production') globalForDatabase.pharmassistPool = pool

export const db = drizzle(pool, { schema })
