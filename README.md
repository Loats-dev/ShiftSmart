# ⚡ ShiftSmart

Employee Shift Scheduling web app built with React + TypeScript + Express + SQLite.

## Quick Start

```bash
cd ShiftSmart
npm install      # install dependencies (already done)
npm run seed     # seed demo accounts (already done)
npm run dev      # start both frontend (:5173) and backend (:3001)
```

Then open http://localhost:5173

## Demo Accounts

| Role     | Email                     | Password    |
|----------|---------------------------|-------------|
| Manager  | manager@shiftsmart.com    | password123 |
| Employee | emp1@shiftsmart.com       | password123 |
| Employee | emp2@shiftsmart.com       | password123 |

## Features

- **Auth** — JWT login/register, manager + employee roles
- **Dashboard** — Role-specific overview (shifts, pending swaps, today's schedule)
- **Schedule** — Weekly calendar view, managers can create/delete shifts, employees can request swaps
- **Availability** — Employees set their weekly availability; managers see warnings when scheduling conflicts
- **Shift Swaps** — Employees request swaps, managers approve/deny (approved swaps reassign the shift)

## Tech Stack

- Frontend: React + TypeScript + Vite + Tailwind CSS + TanStack Query + Wouter
- Backend: Express + TypeScript + Drizzle ORM + better-sqlite3
- Auth: JWT (jsonwebtoken + bcryptjs)
- DB: SQLite (`shiftsmart.db`)

## Project Structure

```
ShiftSmart/
  server/          # Express API
    index.ts       # Server entry
    routes.ts      # All API routes
    auth.ts        # JWT middleware
    db.ts          # Drizzle + SQLite setup
    schema.ts      # Database schema
    seed.ts        # Demo data seeder
  client/          # React frontend
    src/
      pages/       # Login, Dashboard, Schedule, Availability, SwapRequests
      components/  # Navbar, ShiftCard, WeekCalendar
      lib/         # API client, auth helpers
  package.json
  vite.config.ts
  tailwind.config.ts
```
