# DailyTrack

A simpler daily log for ABA technicians and parents.

Many ABA centers keep parents informed with an Excel daily log, which is slow for technicians (RBTs) to fill out and hard for parents to read. DailyTrack replaces it with a mobile-friendly web app.

## Features

### RBTs

- "Today" dashboard of assigned clients
- One-tap logging for toileting, meals, naps, and session notes
- Supply tracking (wipes, diapers, snacks, backup clothes)
- Edit or delete their own entries the same day, and look back at yesterday

### Parents

- Their child's day, updated live as it's logged (summary and timeline)
- The last 30 days of history
- Low-supply alerts

### Admins

- Invite users by email and deactivate accounts
- Add and archive clients
- Assign RBTs and link parents to each client
- Manage each client's supply list

### Accounts

- Login, logout, and password reset
- Role-based access (RBT, Parent, Admin)
- Automatic logout after inactivity

Stretch goals: session photos, parent–RBT messaging, and two-factor authentication.

## Tech Stack

- [Next.js](https://nextjs.org) (React, TypeScript)
- [Tailwind CSS](https://tailwindcss.com)
- [Prisma](https://www.prisma.io) ORM
- SQLite for development (moving to PostgreSQL before deployment)

## Getting Started

You'll need Node.js 22 or newer.

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
cp .env.example .env

# 3. Create the database and generate the Prisma client
npx prisma migrate dev
npx prisma generate

# 4. Fill the database with fake test data
npx prisma db seed

# 5. Start the dev server
npm run dev
```

Then open <http://localhost:3000>.

### Test Accounts

For example, to sign in as an RBT:

- **Email:** `rbt@dailytrack.test`
- **Password:** `password123`

The seed creates these accounts:

| Email | Password | Role | Can see |
| --- | --- | --- | --- |
| `admin@dailytrack.test` | `password123` | Admin | Everything |
| `rbt@dailytrack.test` | `password123` | RBT | Sam, Mia |
| `rbt2@dailytrack.test` | `password123` | RBT | Leo |
| `parent@dailytrack.test` | `password123` | Parent | Sam, Mia |
| `parent2@dailytrack.test` | `password123` | Parent | Leo |

Running the seed again resets the database to this starting point, including any changed passwords.

In development, "Forgot password?" doesn't send an email. The reset link is printed in the terminal running `npm run dev`.

## Project Structure

```text
prisma/
  schema.prisma   Database models
  migrations/     SQL history of database changes
src/
  app/            Pages and routes
  lib/            Shared code (database client, auth helpers)
```

## Roadmap

- [x] Weeks 1–3: Project setup and database design
- [x] Weeks 1–3: Authentication and role-based views
- [x] Weeks 1–3: Admin tools (users, clients, assignments)
- [x] Weeks 4–6: MVP logging (toileting, meals, notes) and parent view
- [x] Weeks 7–9: Nap and supply tracking, testing
- [ ] Weeks 10–12: Polish and bug fixes
- [ ] Future: admin log viewer with corrections
- [ ] Stretch: Photo uploads and parent–RBT messaging

## A Note on Data

**This app is designed to hold sensitive information about children. Use made-up test data only. Never enter real client information into a development copy!!!!**
