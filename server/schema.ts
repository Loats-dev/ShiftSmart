import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  name: text('name').notNull(),
  role: text('role', { enum: ['manager', 'employee'] }).notNull().default('employee'),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
})

export const shifts = sqliteTable('shifts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  employeeId: integer('employee_id').notNull().references(() => users.id),
  date: text('date').notNull(), // YYYY-MM-DD
  startTime: text('start_time').notNull(), // HH:MM
  endTime: text('end_time').notNull(), // HH:MM
  position: text('position').notNull().default('General'),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
})

export const availability = sqliteTable('availability', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  employeeId: integer('employee_id').notNull().references(() => users.id),
  dayOfWeek: integer('day_of_week').notNull(), // 0=Sun, 1=Mon, ... 6=Sat
  startTime: text('start_time').notNull(), // HH:MM
  endTime: text('end_time').notNull(), // HH:MM
})

export const swapRequests = sqliteTable('swap_requests', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  requesterId: integer('requester_id').notNull().references(() => users.id),
  targetId: integer('target_id').notNull().references(() => users.id),
  shiftId: integer('shift_id').notNull().references(() => shifts.id),
  status: text('status', { enum: ['pending', 'approved', 'denied'] }).notNull().default('pending'),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Shift = typeof shifts.$inferSelect
export type NewShift = typeof shifts.$inferInsert
export type Availability = typeof availability.$inferSelect
export type NewAvailability = typeof availability.$inferInsert
export type SwapRequest = typeof swapRequests.$inferSelect
export type NewSwapRequest = typeof swapRequests.$inferInsert
