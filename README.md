# 🎬 CineGo: Cinema Ticket Booking System

[![CI](https://github.com/Amm2049/CineGo/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Amm2049/CineGo/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/demo-live-brightgreen)](https://cinego-nu.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

CineGo is a full-stack web app for booking cinema tickets. Customers browse movies, pick a showtime, choose seats on a live seat map, pay with PromptPay, and get one QR ticket per seat. Staff scan the tickets at the door, and admins manage movies and showtimes.

**Live demo:** https://cinego-nu.vercel.app (Stripe **test mode**, so no real money is charged)

Built for the Software Engineering course at Rangsit University (RSU) and taken through the **full software development life cycle**: requirements, planning and risk management, UML design, incremental development, a four-level test plan, deployment and a final report. See [Software Engineering Process](#-software-engineering-process).

![CineGo home page](docs/screenshots/home.jpg)

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/movie-details.jpg" alt="Movie page with showtime picker"><br><sub><b>Movie page:</b> trailer, then pick a day and time (Bangkok time)</sub></td>
    <td width="50%"><img src="docs/screenshots/seat-map.jpg" alt="Live seat map"><br><sub><b>Live seat map:</b> seats are locked for you while you pay; amber seats are held by other customers</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/promptpay.jpg" alt="PromptPay payment"><br><sub><b>PromptPay:</b> scan the QR with any Thai banking app (Stripe test mode)</sub></td>
    <td width="50%"><img src="docs/screenshots/tickets.jpg" alt="QR tickets"><br><sub><b>Tickets:</b> one QR per seat, so each person shows their own at the door</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/admin-showtimes.jpg" alt="Admin showtimes"><br><sub><b>Admin:</b> schedule showtimes per theatre; clashes and past times are blocked</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/mobile-home.jpg" alt="Mobile home page" width="260"><br><sub><b>Mobile:</b> works on phones, with AI match badges on movie cards</sub></td>
  </tr>
</table>

---

## ✨ Features

**Customers**
- Browse **Now Showing** and **Coming Soon** movies (synced from TMDB with Thai release dates), with trailers
- Pick a day and time on the movie page, then choose seats on a **live seat map**
  - 4 theatres × 60 seats, three price tiers: Standard ฿150 (front), Premium ฿200, VIP ฿280 (back)
  - Seats are **held for you** while you pay, so two customers can never buy the same seat
- Pay with **PromptPay** through Stripe (QR code, confirmed by webhook)
- **One QR ticket per seat**, listed under *My Tickets*
- **AI match badges** (Google Gemini) based on favourite genres and booking history
- Sign up with email + password or **Continue with Google**

**Staff**
- **QR scanner** in the browser (webcam). One scan admits one seat, and a ticket can't be used twice or too early

**Admins**
- Manage movies: sync the latest releases from TMDB, hide or show a movie
- Manage showtimes: the server blocks clashes (25-minute cleaning buffer), past times, and shows before a movie's release day
- Dashboard with tickets sold

---

## 🛠️ Tech Stack

| Area | Tools |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL (Neon) + Prisma 7 |
| Auth | NextAuth (credentials + Google), bcrypt, role-based access (Customer / Staff / Admin) |
| Payments | Stripe PromptPay (test mode), with a simulated provider for local work and CI |
| External APIs | TMDB (movies, trailers), Google Gemini (recommendations) |
| Testing | Vitest + Testing Library (unit, integration), Playwright (end-to-end) |
| CI/CD | GitHub Actions, Vercel (region `sin1`, Singapore) |

---

## 📐 Software Engineering Process

CineGo is a software engineering project, not just an app. Each SDLC stage produced its own deliverable before or alongside the code.

| SDLC stage | What was produced |
|---|---|
| **Requirements** | Stakeholder analysis and a Software Requirements Specification with **19 functional requirements** (FR-01 to FR-19), each with an ID that carries into testing |
| **Planning** | **Incremental Development Model**: 10 phases, each ending in a verification checkpoint. Gantt chart planned at the start, then updated with real dates from the Git history |
| **Risk management** | Risk register of **13 risks** scored probability × impact (1–5), with mitigations. Two risks (one developer, short timeline) came true and were managed by rescheduling |
| **Design** | System architecture, ERD (13 tables), use case, class and sequence diagrams, and a structure chart |
| **Implementation** | One Git branch per phase (`phase/phase1-setup` … `phase/phase10-testing`); change requests (such as one ticket per booking → one ticket per seat) handled as new increments |
| **Testing** | Test plan at five levels with a **traceability matrix** linking every requirement to its test cases. All passed (see table below) |
| **Deployment** | CI on GitHub Actions, preview and production on Vercel, separate production database, safe dry-run-first setup scripts |
| **Documentation** | Final report (8 chapters), success indicators measured against targets, and a lessons-learned review |

### Test results

| Level | Tool | Tests | Result |
|---|---|---|---|
| Unit | Vitest | 90 | ✅ all passed |
| Functional (end-to-end) | Playwright | 17 | ✅ all passed |
| Concurrency | Script against real PostgreSQL | 17 checks | ✅ all passed (no seat sold twice) |
| Integration | Vitest + PostgreSQL, fake Stripe/TMDB | 26 | ✅ all passed |
| System | Manual, on the live website | 7 user journeys | ✅ all passed |

### Design diagrams

<table>
  <tr>
    <td width="50%"><a href="docs/diagrams/use-case-diagram.png"><img src="docs/diagrams/use-case-diagram.png" alt="Use case diagram"></a><br><sub><b>Use case diagram:</b> Guest, Customer, Staff, Admin and external systems</sub></td>
    <td width="50%"><a href="docs/diagrams/system-architecture.png"><img src="docs/diagrams/system-architecture.png" alt="System architecture"></a><br><sub><b>System architecture:</b> Next.js on Vercel, Neon PostgreSQL, Stripe, TMDB, Gemini</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="docs/diagrams/erd.png"><img src="docs/diagrams/erd.png" alt="Entity relationship diagram"></a><br><sub><b>ERD:</b> 13 tables, one ticket per booked seat</sub></td>
    <td width="50%"><a href="docs/diagrams/class-diagram.png"><img src="docs/diagrams/class-diagram.png" alt="Class diagram"></a><br><sub><b>Class diagram:</b> roles, movies, showtimes, bookings, payments</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="docs/diagrams/sequence-diagram.png"><img src="docs/diagrams/sequence-diagram.png" alt="Sequence diagram"></a><br><sub><b>Sequence diagram:</b> hold seats → pay with PromptPay → webhook issues tickets → staff scan at the door</sub></td>
    <td width="50%"><a href="docs/diagrams/structure-chart.png"><img src="docs/diagrams/structure-chart.png" alt="Structure chart"></a><br><sub><b>Structure chart:</b> modules and how they call each other</sub></td>
  </tr>
  <tr>
    <td colspan="2"><a href="docs/diagrams/gantt-chart.png"><img src="docs/diagrams/gantt-chart.png" alt="Gantt chart"></a><br><sub><b>Gantt chart:</b> planning, 10 development phases, testing, deployment and documentation (Sept–Nov 2026)</sub></td>
  </tr>
</table>

---

## 🚀 Getting Started

### Prerequisites
- Node.js 22+
- A PostgreSQL database (local, or a free [Neon](https://neon.tech) project)
- Optional keys: TMDB (live movies; without it the seed uses built-in movies), Gemini, Google sign-in, Stripe

### Setup

```bash
git clone https://github.com/Amm2049/CineGo.git
cd CineGo
npm install                      # also runs prisma generate

cp .env.example .env             # then fill in the values (see comments in the file)

npx prisma migrate deploy        # create the tables
npx prisma db seed               # demo cinema, seats, movies, showtimes and accounts
npm run dev                      # http://localhost:3000
```

> ⚠️ The seed **deletes all data** before it fills the database. Never run it against production.

### Demo accounts (local seed only)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@cinego.com` | `admin123` |
| Staff | `staff@cinego.com` | `staff123` |

Customers register on the site. Production uses different passwords.

### Payments

- Leave `PAYMENT_PROVIDER` empty to use the **simulated** payment (no Stripe needed).
- Set `PAYMENT_PROVIDER=stripe` plus test keys to use **Stripe PromptPay**. Run `npm run stripe:listen` to forward webhooks locally. Live keys are refused on purpose.

---

## 🧪 Testing

| Command | What it runs |
|---|---|
| `npm test` | Unit tests (Vitest) |
| `npm run test:integration` | Payment and booking services against a real database |
| `npm run test:concurrency` | Races seat holds and payments to prove no seat is sold twice |
| `npm run test:e2e` | End-to-end browser tests (Playwright) |
| `npm run lint` | ESLint |

CI (GitHub Actions) runs all of these on every push to `main`, `develop`, `phase/**` and `feature/**`, against a fresh Postgres 16 database.

---

## 📁 Project Structure

```
prisma/              schema, migrations, seed
scripts/             production setup, dev tools, Vercel build
src/
├── app/             pages and API routes (Next.js App Router)
│   ├── (auth)/          login, register
│   ├── (customer)/      movies, checkout (seat map), tickets, profile
│   ├── admin/           dashboard, movies, showtimes, scanner
│   └── api/             REST endpoints, Stripe webhook, cron
├── components/      UI by feature (seatmap, checkout, tickets, admin, …)
├── services/        business logic (booking, payment, seat, showtime, …)
├── lib/             auth, Prisma client, Stripe, TMDB, Gemini, helpers
└── tests/           unit and integration tests
e2e/                 Playwright tests
```

---

## ☁️ Deployment

- Every push to `main` deploys to Vercel. The build runs `prisma migrate deploy` first.
- Production has its own Neon database. Fill an empty one with `npm run setup:production` (a dry run that only shows what would change), then `npm run setup:production -- --apply` (only adds, never deletes).
- A weekly Vercel cron (`/api/cron/sync-movies`, Mondays) refreshes movies from TMDB.

---

## 🌿 Branches

`feature/*` → `phase/phaseN-*` → `develop` → `main`

The `phase/phase1-setup` … `phase/phase10-testing` branches keep the history of each development phase.

| Phase | Deliverable |
|---|---|
| 1 | Project setup |
| 2 | Database schema and seed data |
| 3 | Authentication and roles |
| 4 | Movie catalogue (TMDB) |
| 5 | AI recommendations (Gemini) |
| 6 | Live seat map and seat holds |
| 7 | Checkout and QR tickets |
| 8 | Admin panel, scanner, deployment |
| 9 | Stripe PromptPay payments |
| 10 | Testing and polish |

---

## 👤 My Role

CineGo was a three-person team project for the course (team: Grace, Billy and Kimmy). I ([**Billy**](https://github.com/Amm2049)) carried the whole project from start to finish:

- **Project management:** scope, phase plan, Gantt chart, risk register and progress tracking
- **Analysis:** stakeholders, requirements (SRS with 19 FRs) and success indicators
- **Design:** architecture, database (ERD) and all UML diagrams
- **Development:** the full stack, from the database and APIs to the UI, payments and AI features
- **Testing and QA:** the test plan, traceability matrix, and the unit, integration, concurrency, end-to-end and system tests
- **Deployment and documentation:** CI/CD, production setup and the final report

---

## 📄 License

[MIT](LICENSE). Built for educational purposes at Rangsit University.
