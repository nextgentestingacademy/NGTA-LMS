import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { LearnerLayout } from "@/components/layout/learner-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Star, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedLearnerShellData } from "@/lib/learner-session";
import { isStaffRole } from "@/lib/learner-nav";

export const dynamic = "force-dynamic";

export default async function ConsultationsPage() {
  const [instructors, shellData] = await Promise.all([
    prisma.user.findMany({
      where: {
        roles: {
          contains: "INSTRUCTOR",
        },
      },
    }),
    getAuthenticatedLearnerShellData(),
  ]);

  const useLearnerShell = Boolean(shellData && !isStaffRole(shellData.user.roles));

  const cardsGrid = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
      {instructors.map((inst) => (
        <Card key={inst.id} className="p-6 flex flex-col justify-between border-slate-200 shadow-subtle hover:shadow-card">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={inst.avatarUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"}
                alt={inst.fullName}
                className="w-16 h-16 rounded-full border-2 border-brand-500 object-cover"
              />
              <div>
                <h3 className="font-heading text-lg font-bold text-slate-900">{inst.fullName}</h3>
                <p className="text-xs text-brand-600 font-semibold">Principal SDET & Framework Lead</p>
                <div className="flex items-center gap-1 text-xs text-amber-500 font-bold mt-1">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>5.0 (120+ sessions)</span>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{inst.bio}</p>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>45-Minute Private Video Consultation via Google Meet / Zoom</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Framework Architecture Review & Custom Career Roadmap</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Free Session Recording & Written Action Plan</span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 mt-6 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 block">Consultation Fee</span>
              <span className="font-heading text-2xl font-extrabold text-slate-900">₹1,999</span>
            </div>
            <Link href={`/checkout/consultation/${inst.id}`}>
              <Button variant="primary" size="md">
                Schedule Slot
              </Button>
            </Link>
          </div>
        </Card>
      ))}
    </div>
  );

  if (useLearnerShell && shellData) {
    return (
      <LearnerLayout
        initialUser={shellData.user}
        initialProfile={shellData.profile}
        initialUnreadCount={shellData.unreadNotifications}
      >
        <div className="space-y-6 text-left max-w-5xl mx-auto">
          <div>
            <Badge variant="cyan" size="md" className="mb-2">
              1-on-1 Mentorship
            </Badge>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Book a 1-on-1 SDET Career & Technical Consultation
            </h1>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Get personalized framework code reviews, architecture guidance, and resume/interview preparation from Principal SDETs.
            </p>
          </div>

          {cardsGrid}
        </div>
      </LearnerLayout>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />

      <div className="bg-white border-b border-surface-border py-12 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Badge variant="cyan" size="md" className="mb-2">
            1-on-1 Mentorship
          </Badge>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900">
            Book a 1-on-1 SDET Career & Technical Consultation
          </h1>
          <p className="text-sm text-slate-500 mt-2 max-w-xl mx-auto">
            Get personalized framework code reviews, architecture guidance, and resume/interview preparation from Principal SDETs.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        {cardsGrid}
      </main>

      <Footer />
    </div>
  );
}
