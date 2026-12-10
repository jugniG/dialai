import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { env } from '#/env'
import * as schema from '#/db/schema'

// The starter kept Prisma-style `?schema=` in DATABASE_URL; Postgres needs it
// applied as a session setting, not passed through to the driver.
const connectionUrl = new URL(env.DATABASE_URL)
const databaseSchema = connectionUrl.searchParams.get('schema')
connectionUrl.searchParams.delete('schema')

export const pool = new Pool({
  connectionString: connectionUrl.toString(),
  ...(databaseSchema && databaseSchema !== 'public'
    ? { options: `-c search_path=${databaseSchema}` }
    : {}),
})

export const db = drizzle(pool, { schema })
