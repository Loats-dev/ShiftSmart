import bcrypt from 'bcryptjs'
import { db } from './db'
import { users, shifts, availability } from './schema'
import { eq } from 'drizzle-orm'

async function seed() {
  console.log('🌱 Seeding database...')

  const accounts = [
    { email: 'manager@shiftsmart.com', password: 'password123', name: 'Alex Manager', role: 'manager' as const },
    { email: 'emp1@shiftsmart.com', password: 'password123', name: 'Jordan Smith', role: 'employee' as const },
    { email: 'emp2@shiftsmart.com', password: 'password123', name: 'Taylor Jones', role: 'employee' as const },
  ]

  const createdUsers: Record<string, number> = {}

  for (const account of accounts) {
    const existing = await db.select().from(users).where(eq(users.email, account.email))
    if (existing.length > 0) {
      console.log(`  ✓ User ${account.email} already exists`)
      createdUsers[account.email] = existing[0].id
      continue
    }
    const hashed = await bcrypt.hash(account.password, 10)
    const [user] = await db.insert(users).values({
      email: account.email,
      password: hashed,
      name: account.name,
      role: account.role,
      createdAt: new Date().toISOString(),
    }).returning()
    createdUsers[account.email] = user.id
    console.log(`  ✓ Created ${account.role}: ${account.email}`)
  }

  // Seed availability for employees
  const emp1Id = createdUsers['emp1@shiftsmart.com']
  const emp2Id = createdUsers['emp2@shiftsmart.com']

  const emp1Avail = await db.select().from(availability).where(eq(availability.employeeId, emp1Id))
  if (emp1Avail.length === 0) {
    // Jordan available Mon-Fri 8am-6pm (dayOfWeek: 1-5)
    for (let day = 1; day <= 5; day++) {
      await db.insert(availability).values({ employeeId: emp1Id, dayOfWeek: day, startTime: '08:00', endTime: '18:00' })
    }
    console.log('  ✓ Set availability for Jordan Smith (Mon-Fri 8am-6pm)')
  }

  const emp2Avail = await db.select().from(availability).where(eq(availability.employeeId, emp2Id))
  if (emp2Avail.length === 0) {
    // Taylor available Mon-Sat 10am-8pm
    for (let day = 1; day <= 6; day++) {
      await db.insert(availability).values({ employeeId: emp2Id, dayOfWeek: day, startTime: '10:00', endTime: '20:00' })
    }
    console.log('  ✓ Set availability for Taylor Jones (Mon-Sat 10am-8pm)')
  }

  // Seed some sample shifts for the current week
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - today.getDay() + 1) // Get this Monday

  const existingShifts = await db.select().from(shifts)
  if (existingShifts.length === 0) {
    const sampleShifts = [
      { employeeId: emp1Id, daysOffset: 0, start: '09:00', end: '17:00', position: 'Cashier' },
      { employeeId: emp2Id, daysOffset: 0, start: '11:00', end: '19:00', position: 'Floor Staff' },
      { employeeId: emp1Id, daysOffset: 1, start: '09:00', end: '17:00', position: 'Cashier' },
      { employeeId: emp2Id, daysOffset: 2, start: '10:00', end: '18:00', position: 'Supervisor' },
      { employeeId: emp1Id, daysOffset: 3, start: '08:00', end: '16:00', position: 'Cashier' },
      { employeeId: emp2Id, daysOffset: 4, start: '12:00', end: '20:00', position: 'Floor Staff' },
    ]

    for (const s of sampleShifts) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + s.daysOffset)
      await db.insert(shifts).values({
        employeeId: s.employeeId,
        date: date.toISOString().split('T')[0],
        startTime: s.start,
        endTime: s.end,
        position: s.position,
        createdAt: new Date().toISOString(),
      })
    }
    console.log('  ✓ Seeded sample shifts for current week')
  }

  console.log('\n✅ Seed complete!')
  console.log('\nAccounts:')
  console.log('  manager@shiftsmart.com / password123 (Manager)')
  console.log('  emp1@shiftsmart.com / password123 (Employee: Jordan Smith)')
  console.log('  emp2@shiftsmart.com / password123 (Employee: Taylor Jones)')
  process.exit(0)
}

seed().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})
