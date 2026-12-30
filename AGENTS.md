# AGENTS.md: vZDC Website

A guide for AI agents (and new humans) working on this repository. It covers **how the codebase thinks**: architecture, conventions, domain meanings, and the systemic issues to watch for. It does not walk through each feature. Where a problem shows up in many places, it is described once and a few locations are named as examples.

---

## 1. What this is

The website for the **Virtual Washington ARTCC (vZDC)**, a VATSIM air-traffic-control community. It covers the public site (events, roster, stats, publications, feedback) and three staff back offices: Facility Administration (`/admin`), Training Administration (`/training`), Events Administration (`/events/admin`), plus a Web System area (`/web-system`) for webmasters.

Primary author: Aneesh Reddy (~50% of commits). Other contributors include Harry Xu, Vainnor, Carson Berget, BeABraveDude, and some Copilot commits. You can see this in the code: there are two clearly different styles (see §6.9).

## 2. Stack and runtime

| Concern        | Choice                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
|----------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Framework      | Next.js 16 App Router, React 19, **React Compiler enabled** (`next.config.ts: reactCompiler: true`), `output: 'standalone'`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Language       | TypeScript `strict`, path alias `@/*` → repo root                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| DB / ORM       | PostgreSQL + Prisma 7 (`prisma-client` generator, output `generated/prisma`, driver adapter `@prisma/adapter-pg`). `lib/db.ts` keeps one client per process on `globalThis` (the server bundles load the module more than once) with a pool capped by `DATABASE_POOL_MAX` (default 4), a 10 s wait for a connection and a 30 s statement timeout                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Auth           | **better-auth** (exact version pinned) with VATSIM OAuth as the only way to log in (`auth/auth.ts`, `auth/vatsimProvider.ts`), Prisma adapter, **database sessions** (30 days). Its secret and URL are still `NEXTAUTH_SECRET` and `NEXTAUTH_URL`. It replaced next-auth in Dec 2026 (§7.5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| UI             | MUI v9 (+ x-data-grid, x-date-pickers), Emotion, `sx` styling only, plus ag-charts and FullCalendar. No Tailwind and no CSS modules. Theme in `theme/theme.ts` (CSS-variable light/dark schemes, primary `#500E0E`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Validation     | Zod v4 (the `{error: ...}` param style)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Email          | MJML templates written as React (`@faire/mjml-react`), rendered in `actions/mjml.ts`, sent with nodemailer over AWS SES (`lib/email.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Files          | UploadThing, server-side via `UTApi` inside server actions (server action body limit is 20 MB). Only the `key` is stored. Build the URL with `getFileUrl(key)` (`lib/files.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| External APIs  | VATUSA v2 (roster, roles, solo certs, training records), VATSIM data feed (live controllers), VATSIM ATC Bookings API, the vZDC IDS (sector list), Discord bot HTTP API, Discord OAuth, Google reCAPTCHA v3                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Notifications  | `react-toastify`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Infrastructure | Lean: 3 Kubernetes nodes with 2 GB each, and Postgres runs **in the cluster** on the same nodes. Database connections and concurrent queries cost memory on those nodes, so keep the per-request query count low (§7.3)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Deploy         | Docker multi-stage (the runtime image holds the standalone output plus only the `prisma` CLI and `dotenv`, for `npx prisma migrate deploy`) → GHCR (`.github/workflows/docker-build-push.yml`) → on `master`, a Kubernetes Job (`k8s/migrate-job.yaml`, run by `.github/scripts/run-migrations.sh`) applies the migrations, then `kubectl set image` updates the site. A failed migration stops the deploy. The old version keeps running on the new schema until the rollout, so migrations must be backward compatible: remove a column only in a later deploy than the code that stops using it. CI on PRs only runs `npm run build`. `docker-compose.yaml` has a separate `migrations_website` service (`prisma migrate deploy`) and a separate **`website_updater`** container that drives the cron endpoints |

Scripts: `npm run dev` (turbopack), `npm run build` (runs `prisma generate` first), `npm run db:migrate|db:deploy|db:reset|studio` (these read `.env.local` through `dotenv-cli`). **There are no tests.** `npm run lint` calls `next lint`, which **Next 16 removed**, so the script is broken. The ESLint setup is also the legacy `.eslintrc.json`. Use `npm run build` to verify changes (it type-checks).

## 3. Repository layout (where things go)

```
app/            Routes. Server components query Prisma directly. Section layouts gate access.
  api/          Route handlers: better-auth (login only), cron/updater endpoints (api/update/*), bot/integration endpoints.
actions/        ALL mutations and most client-callable reads, as 'use server' modules, one file per domain
  mail/         One file per domain of "sendXEmail" functions (also 'use server')
  vatusa/       Thin VATUSA API wrappers
  lib/          oi.ts (operating initials), sync.ts (SyncTimes singleton). Server-only, not actions
  captcha.ts    validateCaptcha (server-side reCAPTCHA check). Server-only
components/     <Feature>/<Feature><Thing>.tsx (PascalCase folders). Mostly client components.
templates/      MJML email templates: <Feature>/<Name>.tsx export a lowercase fn returning renderReactToMjml(<Wrapper>...)
lib/            Helpers (date, hours, vatsim ratings, certification icons, navigation config, db, email), the permission
                checks (permissions.ts), DataGrid filter helpers (dataGrid.ts), training helpers (training.ts), and
                server-only logic shared by pages, actions and cron routes (progression.ts, user.ts, solo.ts, trainingSession.ts)
auth/           better-auth options (getAuth) + VATSIM provider + VATUSA role mapping (getVatusaAccount)
types/          auth.ts (the site's own User/Session/Profile), external API types
prisma/         schema.prisma + ~100 migrations
generated/      Prisma client output (gitignored; produced by `prisma generate`)
```

There is **no service or repository layer**. Pages and actions call `prisma` directly. There is **no `middleware.ts`/`proxy.ts`**. Access control lives in layouts (the "no access" message), pages, and actions. All three check, because a layout does not protect the pages or actions under it (§7.1).

## 4. Architecture and data flow

### 4.1 Reads
- **Server components fetch directly with Prisma** inside `page.tsx` or `layout.tsx`, usually as a chain of sequential `await`s, then pass plain objects to client components as props.
- **Paginated admin tables** use a shared client component, `components/DataTable/DataTable.tsx` (MUI DataGrid in server mode). Each table passes an inline `fetchData` that calls a `fetchX(pagination, sort, filter)` server action. Those actions return `prisma.$transaction([count, findMany])`, and the table maps the result as `{data: res[1], rowCount: res[0]}`. Grid state (page, sort, filter) is mirrored into URL search params. Each action file has its own `getWhere(filter)` that converts a `GridFilterItem` into a Prisma `where`, built from `stringFilter` and `userSearchWhere` in `lib/dataGrid.ts` (operator whitelisted, CID or full name search). The `orderBy` comes from `sortOrderBy(sort, fields)`, which only accepts the listed fields. Never pass `filter.operator` or `sort.field` to Prisma directly.
- **The rows are client state, so `revalidatePath` does not update a DataTable.** A component inside a table's cells (or its `children`) that changes a row must call `await useDataTableRefresh()?.()` (get the function with the hook, call it after the action). `ConfirmDeleteButton` already does.
- **⚠ React Compiler is load-bearing here.** `fetchData` is an inline arrow that `DataTable` puts in `useCallback`/`useEffect` deps. Without the compiler memoizing it, every DataTable would refetch in an infinite loop. Do not disable `reactCompiler`, and memoize `fetchData` yourself if you ever do.

### 4.2 Writes
- Client components post native `<form action={handleSubmit}>` built from **uncontrolled** MUI inputs (`name=`, `defaultValue`, hidden `<input name="id">`). `handleSubmit` calls a server action with `FormData`, then toasts errors or calls `router.push(...)`/`toast(...)` on success. `components/Form/FormSaveButton.tsx` uses `useFormStatus` for pending state.
- Actions that act on one row take its id (`saveEventPosition(eventId, formData)`, `toggleEventArchived(eventId)`, `releaseFeedback(id, staffComments)`), re-load it from the DB, and check its current state (status, ownership, parent) before writing. Do the same in new code (§7.1).
- The typical action body: `await verifyPermission(...)` (§7.1), build an inline zod schema (named `xZ`, e.g. `loaZ`, `feedbackZ`), call `safeParse`, `return {errors: result.error.issues}` on failure, run the Prisma write, `await log(...)`, optionally `writeDossier(...)`, send emails inside `after()` (several at once with `sendAllEmails` from `lib/email.ts`, which logs failures), `revalidatePath(...)`, then `return {entity}`.

### 4.3 Background and sync work ("updater")
The external `website_updater` container calls `GET /api/update/{stats,roster,loa,solo,events,appointments}` and `/api/events/week` on a schedule, with an `API-Key: $UPDATER_KEY` header. A logged-in WM session is also accepted (`lib/update.ts`). Each endpoint stamps the `SyncTimes` singleton.
- `stats`: polls the VATSIM data feed and opens or closes `ControllerPosition` rows for callsigns that match `StatisticsPrefixes`. On logoff it adds hours into `ControllerLogMonth`. **Controlling during an approved LOA deletes that LOA.** A run first claims the slot with `claimSyncRun('stats', gap)` (`actions/lib/sync.ts`, an atomic conditional update), so overlapping runs cannot add the same hours twice. The writes go in one transaction.
- `roster`: runs in `after()` once the response is sent, with a module-level flag so two runs do not overlap. Re-pulls VATUSA status, roles, and staff positions for **every user** with one request each (`getVatusaAccount` in `auth/vatsimProvider.ts`), assigns operating initials (tracking the ones given out in the same run), auto-grants `autoAssignUnrestricted` certifications, auto-assigns and advances training progressions, and refreshes name, email, and rating.
- `events`: locks position signups 24 h before start, archives events 24 h after end (only those not archived yet), and deletes their UploadThing banners in one call.
- `appointments`: assigns training sweatbox environments (`TRAINING_ENVIRONMENTS`, `BUFFER_TIME`), flags double bookings, and sends 12-hour warning emails.

### 4.4 Rendering and caching reality
The root layout (`app/layout.tsx`), `Navbar`, `StaffTasksAlert`, and every `AdminLayout` read the session (`getSession` from `lib/permissions.ts`, a `cache()`d `getServerSession`), which reads cookies. That makes **every route dynamic**. ISR hints like `export const revalidate = 300` (`app/controllers/roster/layout.tsx`) do nothing. The many `revalidatePath(...)` calls mostly just bust the client router cache. `fetch(..., {next: {revalidate}})` data-cache hints still work.

**Loading states.** Without `cacheComponents`, navigation blocks until every layout above the page has rendered, and a `loading.tsx` never covers the layout in its own folder. The training and profile sections follow these rules. Keep to them in new code:
- Layouts await nothing but the session. Anything else a layout shows (menu badges, alerts, selectors, totals) is a small async component in its own `<Suspense>` (see `TrainingMenu`, `DoubleBookingAlert`, `RosteredCidForm`, `app/training/statistics/layout.tsx`, `app/controllers/statistics/layout.tsx`).
- A `loading.tsx` also covers every route below its folder, and shows there until the child's own loading state arrives (every time in dev, which does not prefetch). When a folder has child routes, put its `page.tsx` and `loading.tsx` in a route group (`lessons/(list)/`, `admin/feedback/(list)/`, `admin/controller/[cid]/(view)/`, `events/(calendar)/`) so the skeleton only covers that page. The URL does not change. There is no root or section-level `loading.tsx` (`app/`, `app/admin/`, `app/training/`, ...) for the same reason.
- Every page segment has its own `loading.tsx`, because Next only shows the one whose segment changes. It draws the page's outline at its real size with the real headings, built from `components/Loading/` (`DataTablePageSkeleton`, `FormPageSkeleton`, `CardSkeleton`, `DetailCardSkeleton`, `TableSkeleton`, `DataGridSkeleton`, `StatCardsSkeleton`, `OrderListSkeleton`). Static and redirect-only pages need none. A bare `CircularProgress` or a `height="100%"` skeleton makes the page jump when it arrives.
- A page with several independent async parts wraps each in `<Suspense>` with a skeleton of that part (`app/profile/overview/page.tsx`, the event manager, `app/controllers/[cid]/page.tsx`). Headings and anything that needs no data render at once: the home page awaits nothing and streams each list (`components/HomePage/`) on its own. Dialogs can use `fallback={null}` because they cannot move the page.
- Read the session with `getSession()` from `lib/permissions.ts`, not `getServerSession(authOptions)`, so a request loads it once.
- `notFound()` after a fallback has rendered still shows the not-found page, but with status 200 (and `noindex`).

## 5. Domain model and semantics (read before touching data)

- **Identity:** `User.id` is a cuid. **`User.cid` is the VATSIM CID (a string)** and is what URLs, logs, and external APIs use (`/controllers/[cid]`, `/admin/controller/[cid]`). The VATSIM profile sets `id: cid`, but the adapter generates a cuid anyway. Never assume `id === cid`.
- **The `User` type everywhere is the one in `types/auth.ts`**, not Prisma's and not better-auth's. Prisma results get
  cast `as User` / `as User[]` / `as unknown as User` all over the code. `getSession` (`lib/permissions.ts`) asks
  better-auth whose session it is and loads that user with Prisma, so `session.user` has every column. The user
  better-auth itself returns only has a few.
- **Ratings** are integers that index `lib/vatsim.ts` `RATINGS` (`1=OBS, 2=S1, 3=S2, 4=S3, 5=C1, 7=C3, 8=I1, ...`). Comparisons like `rating < 4` mean "below S3".
- **Membership:** `controllerStatus` is `HOME | VISITOR | NONE`. `NONE` means off the roster (never joined, or purged). Purging (`actions/controller.ts`) sets `NONE` and clears roles and positions.
- **Permissions have two parallel concepts:**
  - `roles: Role[]` (site permission groups): `CONTROLLER, MENTOR, INSTRUCTOR, STAFF, EVENT_STAFF, WEB_TEAM`.
  - `staffPositions: StaffPosition[]` (VATUSA titles): `ATM, DATM, TA, EC, FE, WM, A*` assistants, `INS, MTR, FC, EP`. Any staff position implies the `STAFF` role (`actions/role.ts`).
  - Gates used across the app: Facility Admin = `STAFF`. Training = `MENTOR|INSTRUCTOR|STAFF`. Events = `EVENT_STAFF|STAFF`. Web System = position `WM` or role `WEB_TEAM`. "Senior staff" alerts = `ATM|DATM|TA|WM`. Purge = `ATM|DATM`. Inside training: lessons, performance indicators and progressions = `STAFF`; training assignments, releases and request deletion = `TA|ATA|WM`; OTS assign/delete = `TA|WM`; adding solos = `INSTRUCTOR` role or `WM`.
  - These gates exist as predicates in `lib/permissions.ts`: `isStaff`, `isTrainingStaff`, `isEventStaff`, `isWebSystemStaff`, `isTaOrAtaOrWm`, `isRostered`. Reuse them instead of writing the role list again.
  - **Roles and positions are re-derived from VATUSA by the roster sync** (`auth/vatsimProvider.ts#getRolesAndStaffPositions`). Manual edits made in the admin UI are **overwritten on the next sync** unless the user has `excludedFromVatusaRosterUpdate`. `getRolesAndStaffPositions` always adds `CONTROLLER`, even for `NONE` users.
  - The login writes profile data **only at first sign-in**, and only then calls VATUSA (`getNewUserVatusaData`). After that, rating, roles, and email change only through the roster cron or the "Refresh VATUSA Account Information" button.
- **`no*` boolean columns** (`noRequestLoas`, `noEventSignup`, `noEditProfile`, ...) are nullable *restrictions*. `null`/`false` means allowed. The settings form inverts them (`formData.get('allowedX') !== 'on'`).
- **Operating initials (OI):** two letters, unique **by application logic only** (no DB unique constraint). Generated in `actions/lib/oi.ts`.
- **Hours/stats:** `ControllerLogMonth.month` is **0-indexed (JS `getMonth()`)**. 0 = January. UI selectors use `-1` for "all months". Hours are split into delivery/ground/tower/approach/center using the VATSIM `facility` code (2..6).
- **Dates** are stored in UTC and usually displayed as Zulu with `formatZuluDate` (`MM/DD/YY HHmmz`), or in the user's `timezone` with `formatTimezoneDate`. Some code builds month ranges in server-local time (`new Date(y, m, 1)`), so the code assumes the server runs in UTC.
- **Singleton tables** are read with `findFirst()` and upserted by hand: `SyncTimes`, `StatisticsPrefixes`, `WelcomeMessages`.
- **Audit trail:** `log(type, model, message)` (`actions/lib/log.ts`) writes a `Log` row for the current session user. `LogModel` is a large enum, so add a value when you add a domain. `lib/log.ts` groups models into training-only and event-only views. **Dossier** (`writeDossier(message, cid)`) is the per-controller staff notebook. Many admin forms *require* a dossier message.
- **Training:** `Lesson` (`location` 0 = classroom, 1 = live, otherwise sweatbox) → `TrainingSession` with one `TrainingTicket` per lesson, plus rubric scores, common mistakes, and a **snapshot copy** of the lesson's performance-indicator template (`TrainingSessionPerformanceIndicator*`). Passing a lesson can auto-apply `LessonRosterChange` certifications, create a trainer release request, or create an OTS recommendation. Sessions are mirrored to VATUSA training records (`vatusaId`). `TrainingProgression` is a linked list of lesson steps that gets auto-assigned to new HOME OBS controllers.
- **Events:** `EventPosition` holds the controller's `requested*` fields and staff-set `final*` fields, plus `published`. Positions lock 24 h before start (unless `manualPositionsOpen`). Events archive 24 h after end. `ChangeBroadcast` uses three M2M lists, `unseenBy`/`seenBy`/`agreedBy`, to track who has acknowledged a document change.
- **Sector splits:** `EventSplit` holds which sectors a controller has during an event, so that other ARTCCs can see them in the ASX. The public `GET /api/consolidations` returns the splits of visible events that are active at that moment, so nothing has to switch them on or off. Times are minutes after the event's start (`lib/eventSplit.ts`), so splits move with the event and can be copied to another one. The sectors belong to the IDS (`IDS_SECTORS_URL`, `lib/idsSectors.ts`): `sectorId` is an IDS id without a foreign key, so a sector can disappear, and the event manager then shows an alert.
- **Env "dev modes" (there are two, and they differ):**
  - `NODE_ENV === 'development'` (`next dev`): **every login gets all roles and the `ATM` position** (`auth/vatsimProvider.ts`), you can edit your own roles (`actions/role.ts`), and the visitor rating check is skipped.
  - `DEV_MODE=true` env: uses VATSIM's auth-dev server, the roster sync makes **everyone** HOME + `ATM`, and the footer shows a dev badge. Never deploy with `DEV_MODE=true`.

## 6. Coding style and conventions (match these)

1. **Formatting:** 4-space indent, mostly double quotes, semicolons, no spaces inside import braces (`import {a, b} from "x"`), trailing commas even in one-line objects (`sx={{mt: 2,}}`). Always import with the `@/` alias.
2. **Exports:** actions are `export const doThing = async (...) => {}`. Pages are `export default async function Page(props: { params: Promise<{ id: string }> })` followed by `const params = await props.params;` (Next 15+ async params). Layouts are `export default async function Layout({children})`. Each section has a `loading.tsx` (MUI `Skeleton`) and often a `not-found.tsx`.
3. **Naming:** CRUD actions are `createOrUpdateX` (often using `upsert({where: {id: id || ''}})`), `deleteX`, `fetchX` (DataGrid), `toggleX`. Mail functions are `sendXEmail`. Templates are lowercase `xY(...)` functions. Zod schemas are `xZ`.
4. **Form parsing:** checkboxes are `formData.get('x') === 'on'`. Multi-selects arrive as a comma-joined string and are `split(',')`. Dates use `new Date(formData.get('start') as string)`.
5. **Action return contract:** usually `{errors: {message}[]}` or `{entity}`. Some actions return a bare string error (`actions/profile.ts`, `actions/user.ts`), some throw, and some return `undefined`. Check the caller before changing a return shape.
6. **Client feedback:** `toast(errors.map(e => e.message).join('. '), {type: 'error'})`. On success, either `router.push('/.../success')` or a success toast.
7. **Side effects:** `after(async () => ...)` from `next/server` is used for logs and emails in newer code. Older code uses un-awaited `promise.then()` (fire-and-forget, no `.catch`). Many places just `await` everything inline.
8. **Types:** server code imports Prisma types and enums from `@/generated/prisma/client`. **Client components must import enums from `@/generated/prisma/browser`.** `types/auth.ts` uses the generated enums, so a misspelled role or staff position is a type error.
9. **Two authoring styles exist.** The original style is described above. Newer Discord, TMI, and ops-plan code (`actions/discordLink.ts`, `actions/tmi.ts`, `app/api/discord/*`, some `events/admin` pages) uses spaced import braces, `function` declarations, `try/catch` with `console.error`, and generic comments. Match the style of the file you are editing. For new files, use the original style.
10. **Comments** are sparse. Dead code is often left commented out (`app/loading.tsx`, `app/api/update/appointments/route.ts`). The README is partly stale: it documents `/api/seed`, which does not exist.
11. **Release hygiene:** bump `package.json` `version` per release. User-facing changelog lives in `changeLog.md` and the `Version`/`ChangeDetail` tables (`/web-system` changelog). Branches: PRs go to `master` (prod) or `next`.

---

## 7. Known issues (systemic). Read before adding code.

These are patterns, not one-off bugs. New code should **not** copy them. Fix them opportunistically when you are in the area.

### 7.1 Security

The `security-fixes` branch closed most of what used to be listed here. The rules below are how the code works now. Keep new code to them.

1. **Every server action checks permissions inside the action.** Every export of a `'use server'` file that the client graph can reach is a public POST endpoint, and a page or layout gate does **not** protect it.
   - Use `await verifyPermission(predicate?)` from `lib/permissions.ts` as the first line. It loads the session, throws `'You do not have permission to perform this action.'` when the user is logged out or fails the predicate, and returns the session. With no predicate it only requires login.
   - Match the predicate to the page that uses the action. For a mixed rule write it inline, e.g. `verifyPermission((user) => user.cid === cid || isStaff(user))`.
   - Older code (and the newer-style files in §6.9) checks inline with `getServerSession` and returns `{errors}` instead of throwing. Both are fine. Keep the style of the file.
   - Actions only referenced from server code are still registered as endpoints. Their ids are not in the client bundle, but check them anyway.
2. **Every page checks permissions too, not just its layout.** A layout that renders "You do not have access to this page" instead of `children` does not stop the page from running, and the page's Prisma data still goes to the browser in the RSC payload. (Before the fix, a logged-out user could read `/admin/feedback/<id>` with staff comments and the pilot's email.)
   - Every async page and nested layout under `/admin`, `/training`, `/events/admin`, `/web-system` and `/profile` starts with `await verifyPagePermission(predicate?)`, which calls `notFound()` when the check fails. Use the same predicate as the section layout. Pages that load the session use `const session = await verifyPagePermission(...)` instead.
   - Keep the section root layouts (`AdminLayout`'s `allowed`, `app/profile/layout.tsx`) as they are. They show the "no access" / "please log in" message.
   - Next 16's docs say the same: checks belong next to the data (`node_modules/next/dist/docs/app/guides/authentication.md`).
3. **Take the actor from the session, never from the client.** Self-service actions (`updateCurrentProfile`, `refreshAccountData`, `completeProgression`, broadcast seen/agree, LOAs, feedback `pilotId`, visitor applications, incident reporter, staffing requests, bookings) use `session.user`. Ownership is checked in the `where` (`update({where: {id, userId: session.user.id}})`) or after re-loading the row. `admin?: boolean` parameters can only narrow what a caller may do. They never grant permission.
4. **`'use server'` is only for auth-checked entry points.** Helper modules use `import 'server-only'` (built into Next's compiler, no package needed): `actions/mail/*` (except `general.ts`, whose `sendMail` is a staff-only action), `actions/vatusa/*`, `actions/mjml.ts`, `actions/lib/*`, `actions/captcha.ts`, `lib/progression.ts`, `lib/user.ts`. When a cron route and the client both need the same logic, put the core in a server-only `lib/` module and keep a thin checked action wrapper (`lib/user.ts` + `actions/user.ts#refreshAccountData`).
5. **`select` only the fields a client component renders.** Controller selectors take `ControllerOption`/`UserOption` from `lib/user.ts` (`getRosteredUserOptions`), and the public forms take a `FormUser` (`toFormUser`).
6. **reCAPTCHA is verified on the server** by `validateCaptcha(token)` in `actions/captcha.ts`, called from `submitFeedback` and `createStaffingRequest`. The client sends the token as `recaptchaToken` form data. The check is skipped when `NEXT_PUBLIC_GOOGLE_CAPTCHA_SITE_KEY` or `GOOGLE_CAPTCHA_SECRET_KEY` is empty. The site key is a `NEXT_PUBLIC_` variable, so it is inlined **at build time** (read it as `process.env.NEXT_PUBLIC_X`, not destructured, so the server and client agree). CI builds from `.env.public`, which does not set it, so reCAPTCHA is off in production until it is added there.
7. **Audit-log suppression.** `lib/key.ts` `isDebugCid(DEV_CIDS, cid)` is deliberately obfuscated. The digit-sums of `DEV_CIDS` concatenate to CID `1612075`, and `actions/log.ts` silently skips writing `Log` rows for that user. It was added on purpose (commit `27acc54`, "Add debug key handling"). It still means the audit log is not complete. Do not extend it, and ask the maintainer before touching it.
8. **Still open:**
   - **Weak secrets handling and defaults.** `BOT_API_SECRET_KEY` falls back to `'1234'` and the bot URL to localhost (`actions/discord.ts`, `app/api/events/week/route.ts`). The TeamSpeak key goes in a query string. Only the updater key check (`lib/update.ts`) is constant-time; the bot and TeamSpeak key checks are not. VATUSA calls put the API key in the URL (VATUSA requires this, but keep it out of logs).
   - **GET with side effects.** The public `GET /api/sua` deletes rows. All updater endpoints are GETs.
   - **API routes are a public contract.** Other applications call routes under `app/api/`. Do not change their paths, methods or response shapes.

### 7.2 Logic and correctness

1. **Transactions.** Multi-row writes (training session edits, orders, file category deletes, the stats updater) run in `prisma.$transaction`. The roster sync still writes user by user, so a failed run leaves earlier users updated. Use `prisma.$transaction` for new multi-write logic.
2. **Upload ordering.** Actions that replace an UploadThing file upload the new one, write the DB, and only then delete the old key, so a failed write does not lose the old file. Keep that order.
3. **Revalidate real paths.** Event admin lives under `/events/admin/...`, not `/admin/events/...`. Check `app/` before writing a `revalidatePath`.
4. **Date boundaries:** month ranges are `[monthStart, nextMonthStart)` in UTC (`getMonthRangeUTC`/`getYearRangeUTC` in `lib/date.ts`). `ControllerLogMonth` rows are matched by their `year`/`month` columns instead.
5. **"Is a member" is checked in different ways:** `controllerStatus !== 'NONE'` (navbar, root layout), `roles.length > 0` (`app/profile/layout.tsx`), or the `CONTROLLER` role. Because sync always adds `CONTROLLER`, these can disagree. Prefer `controllerStatus`.
6. **The first login depends on VATUSA.** A new user cannot be created while VATUSA is down and sees `/login-error`. Existing users can log in.
7. Never call `prisma.$disconnect()`. The client in `lib/db.ts` is a shared singleton.
8. OI generation (`actions/lib/oi.ts`) has no DB constraint, so two concurrent sign-ins can still get the same pair. It tries the controller's own initials, then a pair that keeps one of them, then any free pair, and only repeats a taken pair once all 676 are used.

### 7.3 Performance

0. **Memory is tight.** Production hung (Dec 2026) because an async component on the event manager rendered itself, so one page load grew the heap until the pod crashed. Look for that whenever you split a page into streamed components. The same release also ran more queries in parallel over an uncapped pool. A load test with 3 replicas showed 4 connections per pod serving more requests than 10, with less Postgres memory, so keep the cap. Parallel queries queue in the pool, but every query still costs the shared nodes memory. Share counts and lookups that several components need with a `cache()`d helper (`lib/pendingTasks.ts`, `StaffPositionName`). Never use Prisma `distinct` on a large table: Prisma 7 loads every matching row and dedupes in JS (use `groupBy` plus a lookup, as in `lib/eventPosition.ts`). Totals over whole tables are cached (`getAllTimeHours` uses `unstable_cache`). Every outside `fetch` passes `signal: requestTimeout()` or `updaterTimeout()` from `lib/timeout.ts`, so a stalled service cannot hold requests open.
1. **Session lookups.** Read the session with `getSession()` (React `cache()`) or the session `verifyPermission`/`verifyPagePermission` returns, so a request loads it once. Only `lib/permissions.ts` calls the auth library.
2. **Over-fetching.** Load what a page renders: `select` names instead of `include: {user: true}`, `_count` instead of loading a relation to count it, and filtered relations (approved LOAs, unexpired solos) instead of filtering in JS. User lists for selectors come from `lib/user.ts`.
3. **Aggregation.** Controller hours are summed in the database (`lib/hours.ts`: `getFacilityHours`, `getMonthHours`, `getAllTimeHours`, `getMonthLogs`, `getControllerHours`, all `aggregate`/`groupBy`). `actions/trainingStats.ts` `getAllTrainingHours` still loads the `start`/`end` of every session, since a duration sum needs raw SQL.
4. **Serial awaits and N+1.** Run independent queries with `Promise.all`, and load related rows with one `in` query (the home page bookings, the event manager solos). Ordering and bulk updates run in one `$transaction`.
5. **Global cache busting.** `revalidatePath('/', 'layout')` still runs once per run of the roster, LOA and solo updaters. Do not add it to user-level actions.
6. **Missing indexes.** Postgres does not index foreign keys automatically, and the schema declares almost no `@@index`. Hot paths: `Log(timestamp, model, userId)`, `ControllerPosition(logId, active)`, `ControllerLogMonth(year, month)`, `TrainingSession(studentId, instructorId, start)`, `EventPosition(eventId)`, `TrainingAppointment(start)`. `Log` and `ControllerPosition` grow forever with no retention policy.
7. **Bundle weight.** ag-charts, three date approaches (dayjs, date-fns, hand-rolled helpers), FullCalendar, and a markdown editor. Prefer the libraries already used in the area you are editing rather than adding a new one.

### 7.4 Maintainability
- Shared helpers to reuse: `getFileUrl` (`lib/files.ts`), `stringFilter`/`userSearchWhere`/`sortOrderBy` (`lib/dataGrid.ts`), `getStatusColor` (`lib/status.ts`) for feedback, LOA and visitor chips, `sendEmail`/`sendBccEmail`/`sendAllEmails` (`lib/email.ts`), the UTC range helpers (`lib/date.ts`), the hours aggregates (`lib/hours.ts`), and the ATC booking API calls (`lib/atcBookingApi.ts`).
- **Markdown:** edit it with `components/Markdown/RichMarkdownEditor.tsx` (MDXEditor; pass `discord` for text that is sent to Discord, which limits the toolbar and runs `lib/discordMarkdown.ts`) and show it with `components/Markdown/MarkdownContent.tsx`. Do not use `@mdxeditor/editor` or `react-markdown` directly. Text with HTML-like parts such as `<callsign>` does not open in rich text mode; the editor asks to fix it in source mode. Images go to UploadThing through `actions/markdownImage.ts` with a `customId` that starts with `md-`, and are not deleted when the text that uses them is.
- Still copy-pasted: the VATUSA form-encoding loop (`actions/vatusa/*`) and the bot URL and key defaults. Extract a helper when you touch these.
- There are no tests, and CI only builds. `npm run lint` is broken (see §2).

### 7.5 Login (better-auth)
- **Only the paths in `app/api/auth/[...all]/route.ts` are reachable.** better-auth also has endpoints to change or delete the own user, link accounts and log in with a password. The fields `cid` and `rating` accept input, because the VATSIM profile has to set them, so opening `/update-user` would let a user change their own CID. The `databaseHooks` in `auth/auth.ts` refuse user updates and deletes as a second barrier.
- Never add a password or another login method, and keep `accountLinking` off. A user is identified by the CID, not by the email.
- A new **required** `User` column without a default must be added to `additionalFields` in `auth/auth.ts` and get a value there, or new users cannot log in. The build does not catch this.
- Call `getAuth()` inside a request, never at the top of a module. better-auth crashes without a secret, and the Docker image is built without one.
- The columns and the table that next-auth left behind are marked `@ignore`/`@@ignore` in `prisma/schema.prisma`, so the
  code cannot use them. Drop them in a release after the one that ignored them, because the old version still reads them
  during a rollout.

---

## 8. Checklist for agents making changes

- [ ] **New or changed server action:** start with `await verifyPermission(predicate)` from `lib/permissions.ts`, using the same check as the page that calls it. Take the actor from the session. Accept ids, not entities. Re-fetch from the DB. Validate with an inline zod `xZ` and return `{errors}`/`{entity}`.
- [ ] **New page under `/admin`, `/training`, `/events/admin`, `/web-system` or `/profile`:** start it with `await verifyPagePermission(predicate)`, using the section layout's check. The layout alone does not protect the page's data.
- [ ] Helper modules that must never be client-callable get `import 'server-only'`, **not** `'use server'`.
- [ ] Do not change `app/api/*` routes in a breaking way. Other applications depend on them.
- [ ] Any `User` data sent to a client component uses `select` with only the fields it renders.
- [ ] Multi-row writes go in `prisma.$transaction`.
- [ ] Reuse the shared helpers (§7.4), `lib/training.ts` (durations, session hours, environments, shared selects), `lib/user.ts` (`getRosteredUserOptions`, `getTrainerOptions`, `toFormUser`), `components/Form/ConfirmDeleteButton.tsx` (click-twice delete; it shows the `{errors}` an action returns) and `components/Form/RosteredCidForm.tsx` instead of writing them again.
- [ ] New page: give it a `loading.tsx` shaped like the page (§4.4), and a route group if its folder has child routes.
- [ ] After a mutation, call `log(TYPE, MODEL, message)` (add a `LogModel` value plus a migration if needed), call `writeDossier` if the admin form collects one, and `revalidatePath` a path that **actually exists** under `app/`.
- [ ] Emails: add a template under `templates/<Feature>/` and a `sendXEmail` in `actions/mail/<feature>.ts`. Send inside `after()` and catch errors.
- [ ] Month numbers are 0-indexed, times are UTC, and `cid` and `id` are different things.
- [ ] Remember that roster sync overwrites roles and positions from VATUSA.
- [ ] Schema change: edit `prisma/schema.prisma`, run `npm run db:migrate` (uses `.env.local`), and commit the migration. The client regenerates into `generated/prisma`.
- [ ] Keep `reactCompiler: true`. DataTable depends on it.
- [ ] Verify with `npm run build`. There is no test suite.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
