import React from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LearnerLayout } from "@/components/layout/learner-layout";
import {
  CourseCatalogView,
  type CourseCatalogSearchParams,
} from "@/components/domain/course-catalog-view";
import { getAuthenticatedLearnerShellData } from "@/lib/learner-session";
import { isStaffRole } from "@/lib/learner-nav";

export const dynamic = "force-dynamic";

interface CoursesPageProps {
  searchParams: CourseCatalogSearchParams;
}

export default async function CoursesPage({ searchParams }: CoursesPageProps) {
  const shellData = await getAuthenticatedLearnerShellData();
  const useLearnerShell = Boolean(shellData && !isStaffRole(shellData.user.roles));

  if (useLearnerShell && shellData) {
    return (
      <LearnerLayout
        initialUser={shellData.user}
        initialProfile={shellData.profile}
        initialUnreadCount={shellData.unreadNotifications}
      >
        <CourseCatalogView
          searchParams={searchParams}
          basePath="/app/courses"
          embedded
        />
      </LearnerLayout>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-surface-bg text-slate-900">
      <Navbar />
      <CourseCatalogView searchParams={searchParams} basePath="/courses" />
      <Footer />
    </div>
  );
}
