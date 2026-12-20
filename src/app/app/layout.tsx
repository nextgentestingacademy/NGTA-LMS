import React from "react";
import { redirect } from "next/navigation";
import { LearnerLayout } from "@/components/layout/learner-layout";
import { getAuthenticatedLearnerShellData } from "@/lib/learner-session";

export const dynamic = "force-dynamic";

export default async function AppLearnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const shellData = await getAuthenticatedLearnerShellData();

  if (!shellData) {
    redirect("/auth/login?error=session_expired");
  }

  return (
    <LearnerLayout
      initialUser={shellData.user}
      initialProfile={shellData.profile}
      initialUnreadCount={shellData.unreadNotifications}
    >
      {children}
    </LearnerLayout>
  );
}
