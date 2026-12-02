# ShikshaSarthi — agent notes

Offline-first school learning/assessment platform (NMMS prep, classes 6–12, EN/HI). Runs on a school LAN server; optional AWS cloud sync.

## Rules
- NEVER `git push` / open PRs unless the user explicitly says so. Commit only when asked.
- Read only what the task needs. Skip: `public/`, `fees1dd/` (PDFs), `question_bank/*_bilingual.js` (huge data), `docs/*.tex`, `package-lock.json`, `src/components/ui/*` (stock shadcn).
- Many pages have duplicate variants (`*Fixed.tsx`, `*New.tsx`, `*Final.tsx`). Check `src/App.tsx` to see which one is actually routed before editing.

## Stack / run
- Frontend: Vite + React 18 + TS + Tailwind + shadcn, react-router v6, Redux toolkit (`src/store`), axios. Alias `@` → `src/`. Dev port 6091.
- Backend: `backend/` Express 5 + Mongoose 8, CommonJS, port `PORT` (default 5000; prod 6050). Mongo URI from `MONGO_URI_LOCAL`/`MONGO_URI` (`backend/config/appConfig.js`).
- Commands: root `npm run dev | build | lint`; `cd backend && npm run dev` (nodemon). `./start.sh` starts mongod + backend + frontend. No test suite (CI = lint + build only).
- API base in frontend: `import.meta.env.VITE_API_URL` (prod `/.` = same origin; backend serves the built frontend via `FRONTEND_DIST_DIR`).
- `QuestionGenerator/VQG` is a git submodule (video question generator, proxied at `/vqg`).

## Backend layout
- `backend/index.js`: registers all routes. Mounts: `/questions /quizzes /students /teachers /reports /schools /vocab /superadmin /schooladmin /classes /video-questions /audio-questions /puzzles /sync /media /notifications`, `/api/{mat,mat-test,experiments,feedback-forms,feedback-responses,auth,updates}`, superadmin-only `/api/{update,backup,aws}`.
- `routes/<x>.js` ↔ `models/<X>.js`. IDs are mostly string fields (`classId`, `teacherId`, `schoolId`), not ObjectId refs.
- Auth: `middleware/auth.js` `requireAuth(...roles)` — JWT bearer (`signAuthToken`); **loopback requests are trusted implicitly**. Only some routes enforce it; most routes are open.
- `utils/syncMetadataPlugin.js` is a global mongoose plugin (adds `updatedAt/isDeleted/synced`, soft-delete filtering). Must be registered before models compile — keep it at the top of `index.js`. Deletes are soft.
- New model that should sync → add to `sync/modelRegistry.js` `SYNC_MODELS`.
- Sync: `sync/` (legacy Mongo→Mongo) and `aws/` (API Gateway/Lambda/S3, `infra/aws/` SAM template). Startup migrations: `utils/dataMigrations.js`.
- Adaptive test engine: `services/marsAdaptiveEngine.js`.

## Frontend layout
- Roles: superadmin → schooladmin → teacher → student. Pages in `src/pages/<role>/`.
- Session: localStorage keys (`authToken`, `currentUser`, role keys); clear via `src/lib/session.ts`. `src/lib/axiosAuth.ts` attaches the bearer token. `AuthContext.tsx` is legacy mock — not the real auth.
- i18n: `src/locales/index.ts` dictionary + `useLanguage()` `t()`; default language Hindi (`localStorage.appLanguage`). Content fields use `*Hindi` suffixes on records.

## Deploy
Docker (`Dockerfile`, `docker-compose.yml`), Windows installer (`installer/windows`), Electron launcher (`shikshasarthi-launcher/`), k8s (`k8s/`). Env templates: `.env.*.example`.

## Counselling module (ported Counselling-Tutor)
- UI: `src/counselling/` = original Counselling-Tutor components/pages, nearly verbatim. Next.js imports go through `shims/next-link.tsx` and `shims/next-navigation.ts`; theme is `counselling-theme.css` scoped to `.ct-theme`; `CounsellingShell`/`StudentSessionGate` wrap the routes in `App.tsx`.
- API: `backend/routes/counsellingCompat.js` at `/api/counselling/ct`, with the original response shapes. Identity comes from the login token (`readAuthToken`); a teacher's students = students in their classes. Pages call it via `src/counselling/lib/api.ts` `ctFetch`.
- Analytics run the original engine: `src/counselling/lib/analytics-engine.ts` → bundled to `backend/data/counsellingAnalytics.cjs`. The answer key goes to `backend/data/counsellingKey.json`. After editing `src/data/counselling/*` or the engine, run `node backend/scripts/build_counselling_key.mjs`.
- Marks: `backend/utils/examCalculations.js` is the single calculator (API + Excel import).

## Sibling project: ~/desktop/Counselling-Tutor
Career counselling app (separate repo, separate stack), the source of `src/counselling/`. Its committed `globals.css` is the real theme; the working-tree one is an unfinished re-theme.
- Next.js 16 App Router (breaking changes vs. older Next — check `node_modules/next/dist/docs/`), React 19, Tailwind v4, Zod 4, TS.
- Data: `src/lib/db.ts` returns Prisma (Postgres, `prisma/schema.prisma`) or, when `DATA_SOURCE=local`/no `DATABASE_URL`, a Prisma-like JSON shim `db/index.ts` over `db/*.json`.
- Models: Teacher, Student (8-char `accessCode`, status fields), QuestionnaireResponse, AssessmentResponse, TeacherFeedback (one each per student, JSON `responses`).
- Auth: `src/lib/auth.ts` jose JWT in HTTP-only cookies `teacher-token` / `student-token`; students log in by access code.
- Flow: student Part 1 questionnaire (`lib/data/questionnaire.ts`), Part 2 15-Q assessment (`lib/data/assessment.ts`), teacher Part 3 feedback, 16 items (`lib/data/teacher-feedback.ts`). Analytics: `lib/utils/academic-insights.ts`, `profile-formatter.ts`. Roadmap: `lib/data/career-roadmap-data.ts` (large).
- API: `src/app/api/{auth,students,student,analytics}/…/route.ts`.
