@AGENTS.md

# CineGo project notes

Specs live in `CiniGo_Scope.md` (requirements, FR-xx) and `CiniGo_Phase_Plan.md` (phase checklist). The old step-by-step `Phase*_Guide.md` files and `Phase10_Testing_Checklist.md` (manual test run) were removed (still in Git history). Check them before deciding whether behavior is intended.

## Git workflow
- `feature/*` → `phase/phaseN-*` → `develop`. Phase branches are kept on GitHub after merging.
- Merges into `develop` have been fast-forwards (no merge commits).
- `main` has not received any phase work yet — diff against `develop` or the previous phase, not `main`, when reviewing a phase.

## Seat holds (Phase 6) — invariants to keep
- `holdShowtimeSeats()` in `src/services/seat.service.ts` runs at `RepeatableRead` isolation so concurrent holds on the same seat fail instead of overwriting another customer's hold (FR-06). `@@unique([showtimeId, seatId])` covers concurrent inserts.
- Held seats must belong to the showtime's screen (`seat.screenId === showtime.screenId`); prices come from the DB, never the client.
- Deselecting a held seat releases it on the server; newly added seats must be re-locked before "Proceed to Payment". Expiry releases all of the user's held seats.
- `SeatHoldTimer` keeps `onExpire` in a ref — don't put callbacks in its effect deps.
- The legacy single-seat helpers `holdSeat()`/`releaseSeat()` were removed (2026-11-13): unused, and unsafe (no conflict check / no owner check). Use `holdShowtimeSeats()` and `releaseShowtimeSeats()`.

## Checkout & tickets (Phase 7)
- Simulated payment: `confirmBookingPayment()` in `src/services/booking.service.ts` requires an active hold, re-prices from `Seat`, and writes Booking/Payment/Ticket in one `RepeatableRead` transaction. With Stripe, the only path to `PAID` is `settleSucceededPayment()` (Phase 9).
- One ticket per seat (2026-11-10, `feature/per-seat-tickets`, migration `20261110120000_one_ticket_per_seat`): `Ticket.bookingSeatId` is unique, `Booking.tickets` is a list. `createTicketsForBooking()` issues them inside the payment transaction (simulated and Stripe settle). `/tickets/[id]` takes the **booking** id and shows a QR per seat; payment responses return `bookingId` (no `ticketId`). The scanner admits ONE seat per scan (`VerifyTicketResult.seat`, "n of N admitted"). Delete tickets before booking seats (FK).
- Ticket QR payload is `CINEGO:<ticketCode>` (UUID). Use `parseQrPayload()` from `ticket.service.ts` in the Phase 8 scanner — it also accepts a bare code typed manually.
- `npm run test:concurrency` races holds/payments against the real DB (needs a future showtime; cleans up its own test users).
- `npm run dev:ticket -- <customer email> [--seats N] [--within MIN]` (DEV ONLY, refuses in production): books a paid ticket for the next show starting within 60 min via the real hold → simulated-payment flow, and prints the ticket URL and code for scanner testing.
- Seed creates `admin@cinego.com` / `admin123`. Re-running the seed wipes ALL data, including users.

## Navbar / layout
- The root layout reads the session on the server (`getServerSession`) and passes it to `SessionProvider`, so the navbar's first paint is already logged-in/out correctly. Without it, every reload drew the logged-out bar, then re-drew it after `/api/auth/session` (links popped in, the pill jumped). This makes every page dynamic; that is intended.
- After a successful login, navigate with `window.location.assign()`, not `router.push()` + `router.refresh()`: the client router keeps links prefetched while logged out (a showtime's `/checkout` → redirect to `/login`) and push replays that stale redirect, so the user stays on /login (caught by `e2e/showtimes.spec.ts`).
- Desktop navbar (lg, 1024px+) is a `1fr | auto | 1fr` grid so the link pill stays centred whatever the right side holds. Below lg the links move into a menu button (`#mobile-menu`); below sm Sign In / Sign Out move into it too (2026-11-29, `feature/responsive-ui`). Add new nav links to BOTH the pill and `menuLinks` in `Navbar.tsx`.
- Responsive check: `npm run audit:responsive` (dev server running) opens every page at 320–1920px as guest, customer and admin, lists anything wider than the screen, and saves screenshots to `test-results/responsive/`. `e2e/responsive.spec.ts` guards public pages + the logged-in navbar at 320/375/768. Wide admin tables scroll sideways on purpose (`overflow-x-auto` + `min-w-`); the seat map does too at 320px.
- Tab icon = `src/app/icon.svg` (no `favicon.ico`).

## Browsing → booking (Phase 10)
- Movie cards and the hero open `/movies/[id]` (showtime picker: `getMovieWithShowtimes()`), never a checkout directly. Group showtimes by Bangkok day with `cinemaDayOf()`; always `orderBy: { startsAt: "asc" }` when picking a "next" showtime.
- Home hero = `getHeroMovies()`: top 5 active upcoming movies by `Movie.popularity` (TMDB popularity, refreshed by every sync), falling back to Now Showing. Upcoming slides say "Opens <date>" and "View Details", with no format chips.
- The seat map's "Change showtime" link is hidden while a PromptPay payment is open and releases held seats on click.
- Hidden (inactive) movies are off sale: `holdShowtimeSeats()`, `confirmBookingPayment()` and a NEW `startStripePayment()` refuse with `MOVIE_NOT_ON_SALE` (`src/lib/movie-sales.ts`); a PromptPay payment already open may still finish; sold tickets stay valid and scannable. The admin table shows tickets sold for upcoming shows and asks before deactivating a movie that has any.
- AI match badges need a taste signal: `getMovieRecommendationsMap()` returns `{}` (no badges, no Gemini call) for a customer with no favourite genres and no PAID booking. Saving genres or paying clears the cached scores, so badges appear on the next visit.
- `(customer)/loading.tsx` streams pages, so `notFound()` there renders the 404 page with HTTP 200; test the visible content, not the status.

## Screens / theatres
- `Screen.name` is the theatre ("Theatre 1"), `Screen.number` its number (unique per cinema), `Screen.format` the projection format ("IMAX Laser"). Format badges on movie cards read `screen.format`, never `screen.name`.
- Seat map row order (2026-11-18, `fix/seatmap-row-order`): `SeatMap.tsx` draws rows in REVERSE (F nearest the screen, A at the back), so Standard ฿150 is at the front and VIP ฿280 (rows A–B) at the back, like a real cinema. Display only: tiers/prices per row are unchanged (`getRowTier()`, seed, setup script). Guarded by `src/tests/unit/seat-map.test.tsx`.

## Admin & deployment (Phase 8)
- Every `/api/admin/*` route must call `requireAdmin()` or `requireStaff()` (`src/lib/admin-guard.ts`); `proxy.ts` does not cover APIs.
- Roles: CUSTOMER, STAFF (scanner + verify-ticket only), ADMIN. Admin-only pages call `requireAdminPage()`. Seed creates `staff@cinego.com` / `staff123`.
- Only CUSTOMER accounts book (Phase 10): booking/payment/interests APIs call `requireCustomer()` (`admin-guard.ts`); `/tickets` and `/profile` send ADMIN/STAFF to `homePathForRole()`; `/checkout` shows a "customer accounts only" message. Role rules and post-login redirects live in `src/lib/roles.ts` (`postLoginPath()` follows `callbackUrl` only for local paths the role may use). Admin lands on `/admin`, staff on `/admin/scanner`.
- "Continue with Google" (2026-11-09, `feature/google-sign-in`): NextAuth Google provider, registered only when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are set (the button checks `getProviders()`, so CI/previews show none). Rules in `src/lib/google-sign-in.ts` (`decideGoogleSignIn`): verified email required; CUSTOMER only (an ADMIN/STAFF email is refused → `/login?error=StaffUsePassword`); an existing customer with the same email (case-insensitive) is logged into that account; otherwise a CUSTOMER is created with `passwordHash = null`. The `jwt` callback swaps Google's id for our `User.id`/role. Password login on a Google-only account throws `USE_GOOGLE`. Tests: `src/tests/unit/google-sign-in.test.ts`, `src/tests/integration/google-sign-in.test.ts`.
- `/api/cron/sync-movies` is protected by `Bearer CRON_SECRET` (fails closed if unset). Schedule in `vercel.json`.
- TMDB lists use `region=TH`; `Movie.releaseDate` is the Thai theatrical date from `release_dates`. Never fake dates.
- The bulk sync keeps English-language films only (`original_language === "en"`, `collectEnglishTitles()` in `movie-sync.service.ts`), with Thai dates: up to 20 from Thai now playing, and up to 40 upcoming from TMDB Discover (`discoverUpcomingInThailand()`: Thai theatrical/limited release from tomorrow to +183 days). Upcoming titles whose earliest Thai cinema date is already past (re-releases) are skipped (`summary.skipped`), never re-dated. It reads up to 5 pages per list and never pads with other languages. `prisma/seed.ts` still has its own older 10/20 TMDB selection. Single admin imports are not filtered. `npm run movies:hide-non-english [-- --apply]` was the one-time cleanup (2026-11-08: hid 17).
- Sync never overwrites `Movie.title/description/isActive` (admin-owned). Inactive movies are hidden, not deleted.
- Trailers (2026-11-13, `feature/movie-trailer`, migration `20261113120000_movie_trailer_key`): `getMovieDetails()` appends `videos`; `pickTrailerKey()` in `movie-sync.service.ts` picks a YouTube Trailer (else Teaser; official first, then newest) and only accepts plain YouTube ids. Some owners block playback on other sites, so `withPlayableTrailer()` checks candidates best-first with YouTube oEmbed (`src/lib/youtube.ts`: 401 = blocked; a failed check counts as playable) and keeps the first playable one. `Movie.trailerKey` is TMDB-owned and overwritten by every sync (null = none playable). `/movies/[id]` shows `TrailerButton` (native `<dialog>`, `youtube-nocookie.com` embed mounted only while open) when `trailerKey` is set. Movies imported before this need one sync ("Sync Latest Releases" or the weekly cron) to get a trailer; `npm run movies:backfill-trailers [-- --apply]` does it for every imported movie in the local DB.
- Admin Showtimes form (Phase 10): the form date IS the schedule date (`?date=`); times are hour/minute selects (24 h, Bangkok); the default start comes from `nextFreeStart()` in `schedule.ts`; a clash, a past time or a past day disables Create (red error, "Use next free time"). The client pre-check only sees that day's shows; the server transaction stays the rule. The Movie list shows only movies out on the form date (`isReleasedOn()` in `schedule.ts`, Bangkok calendar days); `createShowtime()` refuses a start before the release day with the same helper. Date = `CinemaDatePicker` (themed month grid; e2e reads the hidden `input[name="date"]`); selects use the `.cine-select` class in `globals.css`.
- Showtime creation runs at Serializable (overlap = write skew), retried up to 3x on P2034, backed by `@@index([screenId, startsAt])`. 25-min cleaning buffer lives in `src/lib/schedule.ts`.
- Scanner UI (Phase 10): the result covers the paused camera; labels and next steps per outcome live in `OUTCOMES` in `ScannerClient.tsx`. `QrScanner` restarts the camera on "Try again" by bumping an `attempt` key (fresh element + effect). Headless Chrome can't flip a denied camera to allowed; to test the retry, make the first `getUserMedia` call reject via an init script.
- Ticket scan uses `updateMany WHERE status=ACTIVE` (compare-and-set); never read-then-update. It records `usedAt` and `scannedById` (from the session, never the body).
- Server components must format times with `timeZone: Asia/Bangkok` (Vercel runs in UTC). Use helpers in `src/lib/schedule.ts`.
- Known warning, not ours: pg 8.23 prints "Calling client.query() when the client is already executing a query" during transactions. Prisma 7.10's query interpreter runs a nested `include`'s child queries with `Promise.all` on the transaction's single connection; pg 8 queues them, so results are correct. Keep `pg` on `^8` until Prisma fixes this (pg 9 will make it an error). Don't hide the warning.
- Images (Next 16): `priority` is deprecated; mark the LCP image with `loading="eager"` + `fetchPriority="high"` (MovieCard `priority` prop does this). Fixed-size thumbnails in flex rows need both dimensions in CSS plus `shrink-0`. `<html>` has `data-scroll-behavior="smooth"` because globals.css sets smooth scrolling.
- Prisma 7: `migrate dev` does not regenerate the client — run `npx prisma generate` after schema changes.
- Production deploys run `prisma migrate deploy` automatically (`scripts/vercel-build.mjs`, `DIRECT_URL`). Never run the seed against production.
- Production = Vercel project `cinego` (https://cinego-nu.vercel.app, region sin1) on its own Neon DB (`PROD_DATABASE_URL`/`PROD_DIRECT_URL` in local `.env`). Fill an empty production DB with `npm run setup:production [-- --apply]` (never deletes; accounts use `PROD_ADMIN_PASSWORD`/`PROD_STAFF_PASSWORD`). Preview deployments use the dev DB and simulated payments.

## Payments: Stripe PromptPay (Phase 9)
- `PAYMENT_PROVIDER=stripe` switches `/api/payments` to Stripe PromptPay; unset/anything else = simulated (CI sets `simulated`). `src/lib/stripe.ts` refuses non-test keys.
- Stripe API 2026-10 uses `allowed_payment_method_types` (not `payment_method_types`) on PaymentIntent create.
- Starting a payment extends the hold ONCE: `expiresAt` = now + 10 min (shown to the customer), `heldUntil` = expiresAt + 2 min grace (`src/lib/payment-config.ts`). A second "Pay" reuses the open PaymentIntent and never extends again.
- While a Payment is PENDING, the booking's seats are locked: `holdShowtimeSeats()` refuses changes and `releaseShowtimeSeats()` is a no-op. Only `closePayment()` releases them.
- Only a `succeeded` PaymentIntent can create a ticket, via `settleSucceededPayment()` in `src/services/payment.service.ts` (webhook, 3-s status poll, and the cancel race all call it; idempotent). It confirms if `sum(BookingSeat.priceAtPurchase) == Payment.amount`, otherwise refunds (`decideSettlement()`); never compare against live `Seat.price`.
- `closePayment()` cancels the PaymentIntent first; if Stripe refuses because it already succeeded, it settles instead. Closing deletes the BookingSeats and sets the booking EXPIRED/CANCELLED (Payment.bookingId is unique, so a new attempt needs a new booking).
- No cron for expiry (Vercel Hobby crons are daily): the customer's countdown, the status poll, and `closeExpiredPaymentsForSeats()` in the hold route close expired payments.
- Stripe calls never run inside a Prisma transaction: reserve in the DB, call Stripe, then link `transactionReference` (`PENDING-…` → `pi_…`) with a compare-and-set.
- Webhook: `/api/webhooks/stripe`, signature checked against the raw body with `STRIPE_WEBHOOK_SECRET`; handler errors return 500 so Stripe retries.
- `npm run test:integration` (`vitest.integration.config.ts`, `src/tests/integration/`) runs the payment services against the real DB with an in-memory fake Stripe; time passing = moving `expiresAt`/`heldUntil` into the past. Excluded from `npm test`; CI runs it after the seed.
