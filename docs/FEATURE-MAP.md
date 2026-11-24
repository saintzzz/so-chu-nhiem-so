# Feature Map - so-chu-nhiem (Sổ Chủ Nhiệm Số)

> School management system. Roles: GVCN, GVBM, BGH, CMHS, HS. RBAC `requireRoles` default-deny.
> Mined 2026-11-24 (intake brownfield rule). Covers route groups; detail blocks added per change.

## Public
- **Purpose:** landing, legal, enrollment apply + lookup
- **Route:** `/`, `/legal/terms`, `/legal/privacy`, `/apply/[id]`, `/apply/tra-cuu`
- **Code entry:** `src/app/page.tsx`, `src/app/apply/`
- **State owner:** apply/enrollment records
- **Updated:** 2026-11-24 | by intake FM mining

## Auth
- **Route:** `/login`
- **Code entry:** `src/app/login/page.tsx`
- **State owner:** Supabase session; `getProfile` role -> redirect to role home
- **Updated:** 2026-11-24 | by intake FM mining

## School ops (25 pages)
- **Purpose:** core admin - classes, students, teachers, year/term setup, announcements
- **Route:** `/(app)/school/**`
- **Code entry:** `src/app/(app)/school/` (25 pages)
- **State owner:** `classes`, `students`, `profiles`, `schools` tables
- **Preconditions:** BGH/admin roles
- **Updated:** 2026-11-24 | by intake FM mining

## Academics + records (15 pages)
- **Purpose:** subjects, grading (TT22 HK1/HK2/year), transcripts, report cards
- **Route:** `/(app)/academics/**`, `/(app)/records/**`
- **Code entry:** `src/app/(app)/academics/`, `src/app/(app)/records/`; grade math `src/lib/tt22.ts`
- **State owner:** grades/subjects (per-school scoped `.eq("school_id")`)
- **Preconditions:** GVCN/GVBM per ROLE-MATRIX
- **Updated:** 2026-11-24 | by intake FM mining

## Attendance + conduct + safety (13 pages)
- **Purpose:** daily + period-log attendance, conduct scores, safety incidents
- **Route:** `/(app)/attendance/**`, `/(app)/conduct/**`, `/(app)/safety/**`
- **Code entry:** `src/app/(app)/attendance/` (6), `/conduct/` (3), `/safety/` (4)
- **State owner:** `attendance_records` (sync w/ `period_absences`, source="period_log"), conduct, incident tables
- **Cross-module rule:** shared-fact writes must propagate (check-consistency.mjs enforces)
- **Updated:** 2026-11-24 | by intake FM mining

## Registration + enrollment (11 pages)
- **Purpose:** enrollment application processing, registration forms
- **Route:** `/(app)/register/**`
- **Code entry:** `src/app/(app)/register/` (11)
- **State owner:** enrollment/registration records
- **Updated:** 2026-11-24 | by intake FM mining

## Studio + LMS + library (14 pages)
- **Purpose:** content studio (AI-assisted), learning materials, library, print
- **Route:** `/(app)/studio/**`, `/(app)/lms/**`, `/(app)/library/**`, `/studio-print/[id]`
- **Code entry:** `src/app/(app)/studio/` (9), `/lms/` (2), `/library/` (3), `src/app/studio-print/`
- **State owner:** content/material tables; AI via `src/lib/ai.ts` multi-provider + `ai_jobs` fallback
- **Updated:** 2026-11-24 | by intake FM mining

## Department + team + schedule (19 pages)
- **Purpose:** dept organization, teacher teams, timetable management
- **Route:** `/(app)/dept/**`, `/(app)/team/**`, `/(app)/schedule/**`
- **Code entry:** `src/app/(app)/dept/` (9), `/team/` (5), `/schedule/` (5)
- **State owner:** dept/team membership + timetable tables
- **Updated:** 2026-11-24 | by intake FM mining

## Parents + finance + activities + counseling (17 pages)
- **Purpose:** parent comms (email announcements), fees, activities, counseling notes
- **Route:** `/(app)/parents/**`, `/(app)/finance/**`, `/(app)/activities/**`, `/(app)/counseling/**`
- **Code entry:** `src/app/(app)/parents/` (5), `/finance/` (5), `/activities/` (3), `/counseling/` (3)
- **State owner:** `parents` (email channel only - `sendAnnouncement` + Resend), finance, activities, counseling tables
- **Updated:** 2026-11-24 | by intake FM mining

## Emulation + competency (4 pages)
- **Purpose:** emulation scoring, student competency assessment
- **Route:** `/(app)/emulation/**`, `/(app)/competency/**`
- **Code entry:** `src/app/(app)/emulation/` (2), `/competency/` (2)
- **Updated:** 2026-11-24 | by intake FM mining

## Student + parent portal (5 pages)
- **Purpose:** student self-service (schedule, grades, attendance view), parent view
- **Route:** `/portal`, `/portal/student/**`, `/portal/parent/**`
- **Code entry:** `src/app/portal/`
- **Preconditions:** HS / CMHS role; role boundaries - no cross-role data leak
- **Updated:** 2026-11-24 | by intake FM mining

## Profile
- **Route:** `/(app)/profile`
- **Code entry:** `src/app/(app)/profile/`
- **Updated:** 2026-11-24 | by intake FM mining
