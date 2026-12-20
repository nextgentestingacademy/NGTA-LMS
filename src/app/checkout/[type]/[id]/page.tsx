import React from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LearnerLayout } from "@/components/layout/learner-layout";
import { CheckoutView } from "@/components/domain/checkout-view";
import { getAuthenticatedLearnerShellData } from "@/lib/learner-session";
import { isStaffRole } from "@/lib/learner-nav";

export const dynamic = "force-dynamic";

interface CheckoutPageProps {
  params: {
    type: string;
    id: string;
  };
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const shellData = await getAuthenticatedLearnerShellData();
  const useLearnerShell = Boolean(shellData && !isStaffRole(shellData.user.roles));

  if (useLearnerShell && shellData) {
    return (
      <LearnerLayout
        initialUser={shellData.user}
        initialProfile={shellData.profile}
        initialUnreadCount={shellData.unreadNotifications}
      >
        <CheckoutView productType={params.type} productId={params.id} embedded />
      </LearnerLayout>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <CheckoutView productType={params.type} productId={params.id} />
      <Footer />
    </div>
  );
}
