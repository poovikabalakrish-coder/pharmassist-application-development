import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import type { AppState } from '@/lib/pharmassist/types'

export const pharmassistState = pgTable('pharmassist_demo_state', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  payload: jsonb('payload').$type<AppState>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
