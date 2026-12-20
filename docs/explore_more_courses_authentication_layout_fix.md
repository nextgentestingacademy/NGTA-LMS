# NGTA LMS — Explore More Courses Authentication & Layout Fix

**Document Version:** 1.0  
**Date:** December 20, 2026  

---

## 1. Root Cause

Clicking **Explore More Courses** on `/app/learning/my-courses` navigated learners to the public storefront route `/courses` (outside `src/app/app/layout.tsx`).

Three compounding factors created the appearance that the learner was logged out:

1. **Navigation exited `/app/*`:** Both the "Explore More Courses" button and the empty-state "Browse Course Catalog" CTA in `src/app/app/learning/my-courses/page.tsx` linked to `/courses`.
2. **Public layout rendered unconditionally:** `src/app/courses/page.tsx`, `src/app/courses/[slug]/page.tsx`, and `src/app/checkout/[type]/[id]/page.tsx` always rendered the public `<Navbar />` and `<Footer />` rather than the persistent `LearnerLayout`.
3. **Static public `Navbar`:** `src/components/layout/navbar.tsx` does not inspect authentication state and always renders a hardcoded **Log In** button linking to `/auth/login`.

### Authentication & Session Findings
- The HTTP-only `ngta_session` JWT cookie remained valid the entire time; no middleware rejection, cookie loss, or logout occurred.
- The perceived logout was strictly a layout/routing mismatch caused by transitioning from the authenticated `/app/*` shell into the public storefront shell.

---

## 2. Existing Route Architecture

- Authenticated learner shell: `src/app/app/layout.tsx` (server-side JWT validation via `getAuthenticatedLearnerShellData()` → `<LearnerLayout>`).
- Public storefront routes: `/courses`, `/courses/[slug]`, `/checkout/[type]/[id]`, `/checkout/success`.
- Shared learner routes: `/app/dashboard`, `/app/learning/my-courses`, `/app/learning/[slug]`, `/app/learning/[slug]/quiz/[quizId]`, `/app/notifications`, `/app/live-sessions`, `/app/community`, `/app/challenges`, `/app/leaderboard`, `/app/certificates`, `/app/settings`.

---

## 3. Routing Changes & Shared Layout Integration

To preserve a single source of truth with zero duplicated business logic:

1. **Extracted shared view components:**
   - `src/components/domain/course-catalog-view.tsx` — Reuses existing Prisma catalog queries, `CourseFilterSidebar`, `CourseCard`, and `EmptyState`; supports `basePath` (`"/courses"` vs `"/app/courses"`) and `embedded` mode (with "Back to My Courses" button).
   - `src/components/domain/course-detail-view.tsx` — Reuses existing Prisma course detail, entitlement check (`isEnrolled` / `hasVipAccess`), curriculum syllabus, instructor showcase, related courses, and enrollment/checkout CTA; supports `basePath` and `embedded` mode (with "Back to Course Catalogue" link and mobile CTA offset `bottom-[58px]` above `MobileNav`).
   - `src/components/domain/checkout-view.tsx` — Extracted client checkout form unchanged (preserves coupon validation, authoritative order creation, and payment verification API calls); supports `embedded` mode.
2. **Parameterized reusable components:**
   - `src/components/domain/course-card.tsx` — Added optional `basePath = "/courses"` prop so links point to `${basePath}/${slug}`.
   - `src/components/domain/course-filter-sidebar.tsx` — Added optional `basePath = "/courses"` prop so search/filter/reset navigation stays within the current shell.
3. **Added authenticated learner catalogue & detail routes (inside `src/app/app/layout.tsx`):**
   - `src/app/app/courses/page.tsx` → renders `<CourseCatalogView basePath="/app/courses" embedded />`.
   - `src/app/app/courses/[slug]/page.tsx` → renders `<CourseDetailView basePath="/app/courses" embedded />` with `generateMetadata`.
4. **Updated navigation links:**
   - `src/app/app/learning/my-courses/page.tsx` — Updated **Explore More Courses** and empty-state **Browse Course Catalog** from `/courses` to `/app/courses`.
   - `src/app/checkout/success/page.tsx` — Updated **Browse More Courses** to `/app/courses`.
5. **Made shared routes learner-aware without breaking public/staff views:**
   - `src/app/courses/page.tsx`, `src/app/courses/[slug]/page.tsx`, and `src/app/checkout/[type]/[id]/page.tsx` check `getAuthenticatedLearnerShellData()` and `isStaffRole()`.
   - Authenticated non-staff learners receive `<LearnerLayout>` hydrated with real user/gamification/unread data and zero **Log In** button.
   - Guests, instructors, and admins retain the existing `<Navbar />` + `<Footer />` layout unchanged.
6. **Updated active navigation & role helper:**
   - `src/lib/learner-nav.ts` — Added `isStaffRole()` (reused by `consultations`, `courses`, `courses/[slug]`, and `checkout/[type]/[id]`) and extended `isLearnerNavActive()` so **My Courses** remains highlighted on `/app/courses`, `/app/courses/*`, `/courses`, `/courses/*`, and `/checkout/course/*`.

---

## 4. Public vs Authenticated Behaviour

| Visitor Type | `/app/courses*` | `/courses*` | `/checkout/course/[id]` |
| :--- | :--- | :--- | :--- |
| Unauthenticated Guest | Redirects (`307`) to `/auth/login` | Public `<Navbar />` + `<Footer />`, **Log In** button visible | Public `<Navbar />` + `<Footer />` (existing behavior) |
| Authenticated Learner | Shared `src/app/app/layout.tsx` (zero remount), **My Courses** active, no **Log In** button | Renders inside hydrated `<LearnerLayout>`, no **Log In** button | Renders inside hydrated `<LearnerLayout>`, no **Log In** button |
| Instructor | Existing RBAC / shared app layout rules | Public `<Navbar />` + `<Footer />` (no learner-only sidebar) | Public `<Navbar />` + `<Footer />` |
| Admin / Super Admin | Existing RBAC / shared app layout rules | Public `<Navbar />` + `<Footer />` (no learner-only sidebar) | Public `<Navbar />` + `<Footer />` |

---

## 5. Files Created & Modified

### Created
- `src/components/domain/course-catalog-view.tsx`
- `src/components/domain/course-detail-view.tsx`
- `src/components/domain/checkout-view.tsx`
- `src/app/app/courses/page.tsx`
- `src/app/app/courses/[slug]/page.tsx`
- `tests/explore-more-courses.test.ts`
- `docs/explore_more_courses_authentication_layout_fix.md`

### Modified
- `src/components/domain/course-card.tsx`
- `src/components/domain/course-filter-sidebar.tsx`
- `src/app/app/learning/my-courses/page.tsx`
- `src/app/courses/page.tsx`
- `src/app/courses/[slug]/page.tsx`
- `src/app/checkout/[type]/[id]/page.tsx`
- `src/app/checkout/success/page.tsx`
- `src/app/consultations/page.tsx`
- `src/lib/learner-nav.ts`

---

## 6. Verification Results

### Automated Tests (`npm test`)
- **22/22 test files passed — 103/103 tests passed** (includes 5 new regression tests in `tests/explore-more-courses.test.ts`).

### Production Build (`npx next build`)
- Clean build after deleting `.next`: **54/54 routes compiled with 0 errors**, including `/app/courses`, `/app/courses/[slug]`, `/courses`, `/courses/[slug]`, and `/checkout/[type]/[id]`.

### Live Server Route & Auth Verification (`next start -p 3006`)
- Guest `/courses` & `/courses/selenium-with-java-ai-masterclass`: HTTP 200, public layout with **Log In** button, 0 learner sidebars.
- Guest `/app/courses` & `/app/courses/selenium-with-java-ai-masterclass`: HTTP 307 redirect to `/auth/login`.
- Learner `/app/learning/my-courses`: HTTP 200, **Explore More Courses** targets `/app/courses`, **My Courses** active.
- Learner `/app/courses`: HTTP 200, 1 learner sidebar, 0 **Log In** buttons, cards link to `/app/courses/[slug]`, **Back to My Courses** visible, **My Courses** active.
- Learner `/app/courses/selenium-with-java-ai-masterclass`: HTTP 200, 1 learner sidebar, 0 **Log In** buttons, **Back to Course Catalogue** visible, **My Courses** active.
- Learner direct `/courses` & `/courses/selenium-with-java-ai-masterclass`: HTTP 200, 1 learner sidebar, 0 **Log In** buttons, **My Courses** active.
- Learner `/checkout/course/[id]`: HTTP 200, 1 learner sidebar, 0 **Log In** buttons, **My Courses** active.
- Instructor `/courses` & `/instructor/dashboard`: isolated from learner sidebar; `InstructorLayout` preserved.
- Admin `/courses` & `/admin/dashboard`: isolated from learner sidebar; `AdminLayout` preserved.

---

## 7. Known Limitations

- The existing checkout API route (`src/app/api/v1/commerce/order/checkout/route.ts`) retains its pre-existing demo-learner fallback when unauthenticated; per scope rules, payment/commerce API logic was not modified.
- `/courses`, `/courses/[slug]`, and `/checkout/[type]/[id]` reside outside `/app/*`, so when a learner arrives directly on those URLs they render the exact hydrated `LearnerLayout` without redirecting, though transitioning from `/courses` to `/app/courses` switches root layout subtrees once. Navigating from My Courses → **Explore More Courses** (`/app/courses`) → **Course Details** (`/app/courses/[slug]`) stays entirely inside `src/app/app/layout.tsx` with zero remounting.
- Automated headless browser interaction testing (real click, back/forward history stack, and visual screenshots) was not executed because no browser automation package is installed in the project.
