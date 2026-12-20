"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { ArrowLeft, Award, Clock, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

interface QuizPageProps {
  params: {
    slug: string;
    quizId: string;
  };
}

export default function QuizAssessmentPage({ params }: QuizPageProps) {
  const { toast } = useToast();

  const [answers, setAnswers] = useState<{ [key: string]: string }>({
    q1: "W3C WebDriver Protocol",
    q2: "ThreadLocal<WebDriver>",
  });

  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState<{
    scorePercentage: number;
    isPassed: boolean;
    correctCount: number;
    totalQuestions: number;
    certificate: { certificateNumber: string; qrVerificationUrl: string } | null;
  } | null>(null);

  useEffect(() => {
    if (timeLeft <= 0 || quizResult) return;
    const timer = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, quizResult]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/v1/quizzes/${params.quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });

      const data = await res.json();

      if (data.success) {
        setQuizResult(data.data);
        if (data.data.isPassed) {
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.5 } });
          toast({
            type: "success",
            title: "Quiz Passed with 100%! 🏆",
            message: "Official Certificate of SDET Mastery Issued!",
          });
        }
      }
    } catch {
      toast({ type: "error", title: "Submission Failed", message: "Error submitting quiz" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface-bg flex flex-col">
      {/* Top Header */}
      <header className="h-16 bg-white border-b border-surface-border px-4 sm:px-8 flex items-center justify-between gap-2 sticky top-16 z-20">
        <Link href={`/app/learning/${params.slug}`}>
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Classroom
          </Button>
        </Link>

        <div className="flex items-center gap-3">
          <Badge variant="brand" size="md" dot>
            Technical Examination
          </Badge>
          {!quizResult && (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 rounded-full border border-amber-200 text-amber-800 text-xs font-mono font-bold">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>
                {minutes.toString().padStart(2, "0")}:{seconds.toString().padStart(2, "0")}
              </span>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-10 w-full text-left">
        {quizResult ? (
          /* Result Summary Card */
          <Card className="p-8 border-slate-200 bg-white text-center space-y-6 shadow-card animate-in zoom-in-95 duration-300">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
                quizResult.isPassed ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
              }`}
            >
              {quizResult.isPassed ? <Award className="w-10 h-10" /> : <AlertCircle className="w-10 h-10" />}
            </div>

            <div className="space-y-1">
              <h2 className="font-heading text-2xl font-extrabold text-slate-900">
                {quizResult.isPassed ? "Congratulations! You Passed!" : "Assessment Incomplete"}
              </h2>
              <p className="text-xs text-slate-500">
                You scored {quizResult.scorePercentage}% ({quizResult.correctCount} of {quizResult.totalQuestions}{" "}
                correct). Passing mark: 70%.
              </p>
            </div>

            {quizResult.certificate && (
              <div className="p-6 bg-gradient-to-r from-brand-50 to-cyanAccent-50 rounded-2xl border-2 border-brand-200 text-left space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Official Certificate of SDET Mastery Issued
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Certificate Serial ID:{" "}
                  <span className="font-mono font-bold text-brand-700">
                    {quizResult.certificate.certificateNumber}
                  </span>
                </p>
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <Link
                    href={`/verify-certificate/${quizResult.certificate.certificateNumber}`}
                    className="flex-1"
                  >
                    <Button variant="glow" size="md" className="w-full">
                      View & Verify Public Certificate
                    </Button>
                  </Link>
                  <Link href="/app/certificates" className="flex-1">
                    <Button variant="outline" size="md" className="w-full">
                      Go to Certificate Gallery
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </Card>
        ) : (
          /* Quiz Questions Form */
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-1">
              <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
                Module 1 Examination
              </span>
              <h1 className="font-heading text-2xl font-extrabold text-slate-900">
                Selenium 4 Architecture & Thread Safety Quiz
              </h1>
              <p className="text-xs text-slate-500">
                Answer all questions carefully to demonstrate concept mastery and qualify for certification.
              </p>
            </div>

            {/* Question 1 */}
            <Card className="p-6 border-slate-200 bg-white space-y-4">
              <div className="flex items-start gap-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs font-bold shrink-0">
                  1
                </span>
                <h3 className="font-bold text-sm text-slate-900">
                  Which protocol is natively used in Selenium 4 for direct browser communication without JSON Wire Protocol encoding?
                </h3>
              </div>

              <div className="space-y-2.5 pl-9">
                {[
                  "W3C WebDriver Protocol",
                  "Legacy JSON Wire Protocol",
                  "SOAP XML Web Service",
                  "gRPC Protobuf Stream",
                ].map((opt, idx) => (
                  <label
                    key={idx}
                    className={`flex items-center gap-3 p-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      answers.q1 === opt
                        ? "border-brand-600 bg-brand-50/50 text-brand-900"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <input
                      type="radio"
                      name="q1"
                      checked={answers.q1 === opt}
                      onChange={() => setAnswers({ ...answers, q1: opt })}
                      className="w-4 h-4 text-brand-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </Card>

            {/* Question 2 */}
            <Card className="p-6 border-slate-200 bg-white space-y-4">
              <div className="flex items-start gap-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs font-bold shrink-0">
                  2
                </span>
                <h3 className="font-bold text-sm text-slate-900">
                  What is the recommended Java construct to ensure thread-safe WebDriver instances during parallel test execution?
                </h3>
              </div>

              <div className="space-y-2.5 pl-9">
                {[
                  "ThreadLocal<WebDriver>",
                  "Static Global Singleton WebDriver",
                  "Volatile Variable",
                  "Synchronized Block in every Test",
                ].map((opt, idx) => (
                  <label
                    key={idx}
                    className={`flex items-center gap-3 p-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      answers.q2 === opt
                        ? "border-brand-600 bg-brand-50/50 text-brand-900"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <input
                      type="radio"
                      name="q2"
                      checked={answers.q2 === opt}
                      onChange={() => setAnswers({ ...answers, q2: opt })}
                      className="w-4 h-4 text-brand-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </Card>

            <Button
              type="submit"
              variant="glow"
              size="lg"
              isLoading={isSubmitting}
              className="w-full font-bold"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Submit Examination & Evaluate Score
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
