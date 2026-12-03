import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import type { AppState } from '@/lib/pharmassist/types'

export const pharmassistAccess = pgTable('pharmassist_access', {
  userId: text('userId').primaryKey(),
  role: text('role').notNull().default('Patient'),
  status: text('status').notNull().default('pending'),
  patientId: text('patient_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const pharmassistState = pgTable('pharmassist_demo_state', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  payload: jsonb('payload').$type<AppState>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})
