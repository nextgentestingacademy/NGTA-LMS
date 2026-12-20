# NGTA LMS — Persistent Learner Sidebar Implementation Status

**Document Version:** 1.0  
**Date:** December 20, 2026  

---

## 1. Existing Architecture Identified

- Next.js 14.2.35 App Router under `src/app/`.
- Learner pages live under `src/app/app/*` (11 routes):
  - `/app/dashboard`
  - `/app/learning/my-courses`
  - `/app/learning/[slug]`
  - `/app/learning/[slug]/quiz/[quizId]`
  - `/app/notifications`
  - `/app/live-sessions`
  - `/app/community`
  - `/app/challenges`
  - `/app/leaderboard`
  - `/app/certificates`
  - `/app/settings`
- 1-on-1 Mentorship links to the existing shared route `/consultations` (`src/app/consultations/page.tsx`), also referenced by the public navbar, footer, `robots.ts`, `sitemap.ts`, and `InstructorLayout`.
- Existing layout components:
  - `src/components/layout/learner-layout.tsx`
  - `src/components/layout/mobile-nav.tsx`
  - `src/components/layout/instructor-layout.tsx`
  - `src/components/layout/admin-layout.tsx`
- Existing UI drawer component: `src/components/ui/drawer.tsx`.
- Edge route guard: `src/middleware.ts` protects `/app/:path*`, `/instructor/:path*`, and `/admin/:path*`.

---

## 2. Root Cause of Inconsistent Sidebar Rendering

1. **No shared `src/app/app/layout.tsx` existed:** Nine individual learner pages manually imported and wrapped themselves in `<LearnerLayout>`, causing the sidebar and top header to unmount and remount on every route change (resetting state and re-fetching gamification data).
2. **Routes missing the learner sidebar completely:**
   - `/consultations` ("1-on-1 Mentorship" sidebar link) rendered only the public `<Navbar />` and `<Footer />`.
   - `/app/learning/[slug]` (Course Player) and `/app/learning/[slug]/quiz/[quizId]` (Quiz Assessment) omitted `<LearnerLayout>`.
3. **Active state mismatch on nested routes:** `pathname.startsWith(item.href)` did not match `/app/learning/[slug]` or `/app/learning/[slug]/quiz/[quizId]` against `/app/learning/my-courses`, and lacked `/` segment boundary checks.
4. **Missing mobile/tablet drawer:** Below `lg` (`< 1024px`), `<aside>` was hidden and only the 5-item bottom bar (`MobileNav`) was shown — leaving `Notifications`, `Live Classes`, `Leaderboard`, `1-on-1 Mentorship`, `Settings & Profile`, and `Sign Out` inaccessible on mobile/tablet.
5. **Hardcoded top header profile/unread indicators:** Avatar initials were hardcoded to `"SD"`, the notification dot was static, and the sidebar `<nav>` lacked independent vertical scrolling (`overflow-y-auto`).

---

## 3. Files Inspected

- `src/app/layout.tsx`
- `src/app/globals.css`
- `src/app/robots.ts`
- `src/middleware.ts`
- `src/components/layout/learner-layout.tsx`
- `src/components/layout/mobile-nav.tsx`
- `src/components/layout/instructor-layout.tsx`
- `src/components/layout/admin-layout.tsx`
- `src/components/ui/drawer.tsx`
- `src/app/api/v1/auth/me/route.ts`
- `src/app/api/v1/auth/logout/route.ts`
- `src/app/api/v1/gamification/profile/route.ts`
- `src/app/api/v1/notifications/route.ts`
- `src/app/consultations/page.tsx`
- All 11 `src/app/app/**/page.tsx` files
- `tests/ux-hardening.test.ts`

---

## 4. Files Created or Modified

### Created
- `src/lib/learner-nav.ts` — Shared active-route matcher (`isLearnerNavActive`), immersive route detector (`isImmersiveLearnerRoute`), and initials helper (`getLearnerInitials`).
- `src/lib/learner-session.ts` — Server helper (`getAuthenticatedLearnerShellData`) verifying the signed `ngta_session` JWT and loading active user info, gamification profile, and unread notification count.
- `src/app/app/layout.tsx` — Shared authenticated persistent layout for all `/app/*` routes.
- `tests/learner-persistent-sidebar.test.ts` — Unit and architecture tests for active navigation matching, nested routes, initials, single layout enforcement, and role isolation.
- `docs/learner_persistent_sidebar_implementation_status.md` — This report.

### Modified
- `src/components/ui/drawer.tsx` — Added ARIA dialog semantics (`role="dialog"`, `aria-modal`, `aria-label`), initial focus handling, focus restoration via `returnFocusRef`, optional `showHeader`, and customizable `bodyClassName`.
- `src/components/layout/learner-layout.tsx` — Refactored into reusable `LearnerSidebarContent` shared between the sticky desktop sidebar (`w-60 xl:w-64`, independently scrollable `<nav>`) and the accessible left-anchored mobile/tablet drawer; added hamburger button, close button, dynamic learner name/email/initials, real unread notification count badge/dot, non-shifting active `border-l-4` indicator, and immersive main-stage spacing for course player/quiz views.
- `src/components/layout/mobile-nav.tsx` — Reused `LEARNER_NAV_PATHS` and `isLearnerNavActive`, added `aria-label`, `aria-current="page"`, and focus-visible styling.
- Removed duplicate `<LearnerLayout>` imports and wrappers from:
  - `src/app/app/dashboard/page.tsx`
  - `src/app/app/learning/my-courses/page.tsx`
  - `src/app/app/notifications/page.tsx`
  - `src/app/app/live-sessions/page.tsx`
  - `src/app/app/community/page.tsx`
  - `src/app/app/challenges/page.tsx`
  - `src/app/app/leaderboard/page.tsx`
  - `src/app/app/certificates/page.tsx`
  - `src/app/app/settings/page.tsx`
- `src/app/app/learning/[slug]/page.tsx` — Updated inner classroom header to `sticky top-16 z-20` and outer container to `min-h-[calc(100vh-4rem)]` so it fits cleanly under the persistent top header without overlapping.
- `src/app/app/learning/[slug]/quiz/[quizId]/page.tsx` — Updated inner exam header to `sticky top-16 z-20` and outer container to `min-h-[calc(100vh-4rem)]`.
- `src/app/consultations/page.tsx` — Reuses `<LearnerLayout>` with server-hydrated shell data for authenticated non-staff learners (avoiding duplicate routes), while keeping the public `<Navbar />` + `<Footer />` layout unchanged for guests, instructors, and admins.

---

## 5. Shared Layout Implementation

- `src/app/app/layout.tsx` validates the signed JWT cookie via `getAuthenticatedLearnerShellData()`. Missing, expired, forged, or inactive sessions redirect to `/auth/login?error=session_expired`.
- Because `src/app/app/layout.tsx` wraps all routes under `/app/*`, navigating between any `/app/*` pages preserves the mounted `<LearnerLayout>` (sidebar + top header) without remounting.
- No child page under `src/app/app/` directly renders `<LearnerLayout>`.

---

## 6. Navigation Behaviour

All 10 existing sidebar items are preserved without duplicating routes:

1. Dashboard (`/app/dashboard`)
2. My Courses (`/app/learning/my-courses` — also active for `/app/learning/[slug]` and `/app/learning/[slug]/quiz/[quizId]`)
3. Notifications (`/app/notifications` — displays unread count badge when `> 0`)
4. Live Classes (`/app/live-sessions`)
5. Community (`/app/community`)
6. 30-Day Challenge (`/app/challenges`)
7. Leaderboard (`/app/leaderboard`)
8. My Certificates (`/app/certificates`)
9. 1-on-1 Mentorship (`/consultations`)
10. Settings & Profile (`/app/settings`)

Active item styling preserves the existing purple/indigo palette (`bg-brand-50`, `text-brand-700`, `text-brand-600` icon, `rounded-lg`, `border-l-4 border-brand-600`, `aria-current="page"`).

---

## 7. Responsive Behaviour

- **Desktop (`1024px`–`1440px+`):** Persistent sticky left sidebar (`w-60` at `lg`, `w-64` at `xl`), `h-screen`, independently scrollable `<nav>`, main stage fills remaining width with `min-w-0` and `overflow-x-clip`.
- **Tablet & Mobile (`360px`, `390px`, `412px`, `768px`):** Sidebar collapses into a left-anchored accessible `<Drawer>` opened via the `40×40px` hamburger menu button in the persistent top header. Closes on link click, close (`X`) button, backdrop click, `Escape` key, or route change; locks body scroll while open and restores focus to the trigger button. The compact bottom `MobileNav` bar remains available for quick access on `< lg` screens. Top header pills compact gracefully (`0d` on `< sm`, `0 Days` on `sm+`) to prevent horizontal overflow at `360px`.

---

## 8. Authentication & RBAC Validation

Verified live against the built Next.js server (`next start -p 3005`):
- Unauthenticated `/app/dashboard`, `/app/settings`, `/app/learning/my-courses` redirect (`307`) to `/auth/login`.
- Forged JWT cookie with valid expiry but invalid signature is rejected server-side by `src/app/app/layout.tsx` and redirected (`307`) to `/auth/login?error=session_expired`.
- Learner accessing `/admin/dashboard` or `/instructor/dashboard` redirects (`307`) to `/app/dashboard?error=unauthorized_role`.
- `LearnerLayout` exposes zero `/admin/*` or `/instructor/*` navigation items.
- Instructor dashboard (`/instructor/dashboard`) retains `InstructorLayout` (`Instructor Workbench`) with zero learner sidebar.
- Admin dashboard (`/admin/dashboard`) retains `AdminLayout` (`Ops & Governance`) with zero learner sidebar.
- Guest visiting `/consultations` retains the public `<Navbar />` + `<Footer />` layout.

---

## 9. Routes Tested (Live Production Server HTTP Verification)

| Route | HTTP | Sidebars | Hamburger | Active Link (`aria-current="page"`) | Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/app/dashboard` | 200 | 1 | 1 | `/app/dashboard` | PASS |
| `/app/learning/my-courses` | 200 | 1 | 1 | `/app/learning/my-courses` | PASS |
| `/app/learning/selenium-with-java-ai-masterclass` | 200 | 1 | 1 | `/app/learning/my-courses` | PASS |
| `/app/learning/selenium-with-java-ai-masterclass/quiz/demo-quiz` | 200 | 1 | 1 | `/app/learning/my-courses` | PASS |
| `/app/notifications` | 200 | 1 | 1 | `/app/notifications` | PASS |
| `/app/live-sessions` | 200 | 1 | 1 | `/app/live-sessions` | PASS |
| `/app/community` | 200 | 1 | 1 | `/app/community` | PASS |
| `/app/challenges` | 200 | 1 | 1 | `/app/challenges` | PASS |
| `/app/leaderboard` | 200 | 1 | 1 | `/app/leaderboard` | PASS |
| `/app/certificates` | 200 | 1 | 1 | `/app/certificates` | PASS |
| `/consultations` (learner) | 200 | 1 | 1 | `/consultations` | PASS |
| `/app/settings` | 200 | 1 | 1 | `/app/settings` | PASS |

---

## 10. Responsive Viewport Notes

- Static layout/CSS audit verified responsive breakpoints (`360px`, `390px`, `412px`, `768px`, `1024px`, `1280px`, `1440px`) for overflow prevention (`overflow-x-clip`, `min-w-0`), compact mobile top-bar pills, touch target sizing (`40×40px` hamburger trigger), and sticky header offsets (`top-16` for nested classroom/quiz bars).
- Interactive visual screenshot inspection across browser viewports was not executed in this environment because no headless browser automation package (e.g., Playwright/Puppeteer) is installed and no new dependencies were added.

---

## 11. Automated Test Results

```
npm test (vitest run)
Test Files  21 passed (21)
     Tests  98 passed (98)
```
Includes 6 new tests in `tests/learner-persistent-sidebar.test.ts`.

---

## 12. Production Build Results

```
npx next build
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Generating static pages (53/53)
```
All 11 `/app/*` routes are compiled cleanly as dynamic (`ƒ`) server-protected routes with reduced per-route First Load JS (shared layout bundle).

---

## 13. Known Limitations

- `/consultations` is shared between public visitors, instructors, admins, and learners outside `/app/*`. It displays the exact same hydrated `LearnerLayout` (sidebar, header, active state, zero visual flash) for authenticated non-staff learners without creating a duplicate route; however, transitioning across root layout boundaries (`/app/*` ↔ `/consultations`) cannot reuse the Next.js `/app/app/layout.tsx` subtree instance.
- No reference screenshot image was attached to the prompt; visual styling was preserved directly from the existing `src/components/layout/learner-layout.tsx` implementation.
- Manual interactive visual checks in a live browser at `360px`–`1440px` (drawer animation, Escape focus return, back/forward transitions) are recommended since no browser automation dependency is installed in the project.
