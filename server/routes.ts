import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { db } from './db'
import { users, shifts, availability, swapRequests } from './schema'
import { authenticate, requireManager, generateToken, JwtPayload } from './auth'
import { eq, and, gte, lte, or } from 'drizzle-orm'

const router = Router()

// ─── Auth ────────────────────────────────────────────────────────────────────

router.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' })

    const [user] = await db.select().from(users).where(eq(users.email, email))
    if (!user) return res.status(401).json({ error: 'Invalid credentials' })

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' })

    const payload: JwtPayload = { id: user.id, email: user.email, name: user.name, role: user.role as 'manager' | 'employee' }
    const token = generateToken(payload)
    res.json({ token, user: payload })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name, role } = req.body
    if (!email || !password || !name) return res.status(400).json({ error: 'Email, password, and name required' })

    const existing = await db.select().from(users).where(eq(users.email, email))
    if (existing.length > 0) return res.status(409).json({ error: 'Email already registered' })

    const hashed = await bcrypt.hash(password, 10)
    const [user] = await db.insert(users).values({
      email,
      password: hashed,
      name,
      role: role === 'manager' ? 'manager' : 'employee',
      createdAt: new Date().toISOString(),
    }).returning()

    const payload: JwtPayload = { id: user.id, email: user.email, name: user.name, role: user.role as 'manager' | 'employee' }
    const token = generateToken(payload)
    res.status(201).json({ token, user: payload })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// ─── Users ───────────────────────────────────────────────────────────────────

router.get('/users', authenticate, requireManager, async (req: Request, res: Response) => {
  try {
    const allUsers = await db.select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    }).from(users)
    res.json(allUsers)
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

// ─── Shifts ──────────────────────────────────────────────────────────────────

router.get('/shifts', authenticate, async (req: Request, res: Response) => {
  try {
    const week = req.query.week as string // YYYY-MM-DD (start of week, Monday)
    let query = db
      .select({
        id: shifts.id,
        employeeId: shifts.employeeId,
        date: shifts.date,
        startTime: shifts.startTime,
        endTime: shifts.endTime,
        position: shifts.position,
        createdAt: shifts.createdAt,
        employeeName: users.name,
        employeeEmail: users.email,
      })
      .from(shifts)
      .leftJoin(users, eq(shifts.employeeId, users.id))

    const allShifts = await query
    let filtered = allShifts

    if (week) {
      // Calculate week end (Sunday)
      const startDate = new Date(week)
      const endDate = new Date(startDate)
      endDate.setDate(endDate.getDate() + 6)
      const startStr = startDate.toISOString().split('T')[0]
      const endStr = endDate.toISOString().split('T')[0]
      filtered = allShifts.filter(s => s.date >= startStr && s.date <= endStr)
    }

    // If employee, only return their shifts
    if (req.user!.role === 'employee') {
      filtered = filtered.filter(s => s.employeeId === req.user!.id)
    }

    res.json(filtered)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/shifts', authenticate, requireManager, async (req: Request, res: Response) => {
  try {
    const { employeeId, date, startTime, endTime, position } = req.body
    if (!employeeId || !date || !startTime || !endTime) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Check availability
    const dateObj = new Date(date)
    const dayOfWeek = dateObj.getUTCDay() // 0=Sun

    const avail = await db.select().from(availability)
      .where(and(
        eq(availability.employeeId, Number(employeeId)),
        eq(availability.dayOfWeek, dayOfWeek)
      ))

    let warning = null
    if (avail.length === 0) {
      warning = 'Employee has not set availability for this day'
    } else {
      const shiftStart = startTime
      const shiftEnd = endTime
      const available = avail.some(a => a.startTime <= shiftStart && a.endTime >= shiftEnd)
      if (!available) {
        warning = 'Employee is not available during this time slot'
      }
    }

    const [shift] = await db.insert(shifts).values({
      employeeId: Number(employeeId),
      date,
      startTime,
      endTime,
      position: position || 'General',
      createdAt: new Date().toISOString(),
    }).returning()

    res.status(201).json({ shift, warning })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

router.delete('/shifts/:id', authenticate, requireManager, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id)
    await db.delete(shifts).where(eq(shifts.id, id))
    res.json({ ok: true })
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

// ─── Availability ─────────────────────────────────────────────────────────────

router.get('/availability/:userId', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = Number(req.params.userId)
    // Employee can only see their own; manager can see any
    if (req.user!.role === 'employee' && req.user!.id !== userId) {
      return res.status(403).json({ error: 'Forbidden' })
    }

    const avail = await db.select().from(availability).where(eq(availability.employeeId, userId))
    res.json(avail)
  } catch {
    res.status(500).json({ error: 'Server error' })
  }
})

router.put('/availability', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id
    const slots = req.body as Array<{ dayOfWeek: number; startTime: string; endTime: string }>

    if (!Array.isArray(slots)) return res.status(400).json({ error: 'Expected array of availability slots' })

    // Delete existing and replace
    await db.delete(availability).where(eq(availability.employeeId, userId))

    if (slots.length > 0) {
      await db.insert(availability).values(
        slots.map(s => ({
          employeeId: userId,
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
        }))
      )
    }

    const avail = await db.select().from(availability).where(eq(availability.employeeId, userId))
    res.json(avail)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// ─── Swap Requests ────────────────────────────────────────────────────────────

router.get('/swaps', authenticate, async (req: Request, res: Response) => {
  try {
    const allSwaps = await db.select().from(swapRequests)
    const enriched = await Promise.all(allSwaps.map(async swap => {
      const [requester] = await db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, swap.requesterId))
      const [target] = await db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, swap.targetId))
      const [shift] = await db.select().from(shifts).where(eq(shifts.id, swap.shiftId))
      return { ...swap, requesterName: requester?.name, targetName: target?.name, shift }
    }))

    // Managers see all; employees see their own
    let filtered = enriched
    if (req.user!.role === 'employee') {
      filtered = enriched.filter(s => s.requesterId === req.user!.id || s.targetId === req.user!.id)
    }

    res.json(filtered)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

router.post('/swaps', authenticate, async (req: Request, res: Response) => {
  try {
    const { targetId, shiftId } = req.body
    if (!targetId || !shiftId) return res.status(400).json({ error: 'targetId and shiftId required' })

    // Verify the shift belongs to the requester
    const [shift] = await db.select().from(shifts).where(and(
      eq(shifts.id, Number(shiftId)),
      eq(shifts.employeeId, req.user!.id)
    ))
    if (!shift) return res.status(403).json({ error: 'Shift not found or not yours' })

    const [swap] = await db.insert(swapRequests).values({
      requesterId: req.user!.id,
      targetId: Number(targetId),
      shiftId: Number(shiftId),
      status: 'pending',
      createdAt: new Date().toISOString(),
    }).returning()

    res.status(201).json(swap)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

router.put('/swaps/:id', authenticate, requireManager, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id)
    const { status } = req.body
    if (!['approved', 'denied'].includes(status)) {
      return res.status(400).json({ error: 'Status must be approved or denied' })
    }

    const [existing] = await db.select().from(swapRequests).where(eq(swapRequests.id, id))
    if (!existing) return res.status(404).json({ error: 'Swap request not found' })

    const [updated] = await db.update(swapRequests)
      .set({ status })
      .where(eq(swapRequests.id, id))
      .returning()

    // If approved, reassign the shift to the target
    if (status === 'approved') {
      await db.update(shifts)
        .set({ employeeId: existing.targetId })
        .where(eq(shifts.id, existing.shiftId))
    }

    res.json(updated)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

export default router
