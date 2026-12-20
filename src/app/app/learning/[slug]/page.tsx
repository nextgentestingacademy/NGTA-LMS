"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  PlayCircle,
  Award,
  FileText,
  Lock,
  ChevronRight,
  ChevronLeft,
  Download,
  MessageSquare,
  Bookmark,
  Sparkles,
  Zap,
  Check,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";

interface ClassroomPlayerPageProps {
  params: {
    slug: string;
  };
}

interface LessonItem {
  id: string;
  moduleTitle: string;
  title: string;
  duration: string;
  lessonType: "VIDEO" | "QUIZ" | "TEXT";
  videoUrl?: string;
  codeSnippet?: string;
  summary: string;
  quizId?: string;
  isCompleted: boolean;
  isLocked?: boolean;
}

export default function ClassroomPlayerPage({ params }: ClassroomPlayerPageProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [personalNotes, setPersonalNotes] = useState(
    "Key Takeaway: ThreadLocal<WebDriver> isolates instances per test thread to avoid race conditions in parallel execution."
  );

  const courseTitle = "Selenium with Java - AI Integrated Masterclass";

  const [lessons, setLessons] = useState<LessonItem[]>([
    {
      id: "lesson-1-1",
      moduleTitle: "Module 1 • Foundations & WebDriver Setup",
      title: "1.1: Setting Up JDK 21 & Maven Build Dependencies",
      duration: "12 min",
      lessonType: "VIDEO",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      summary:
        "Learn how to configure modern Java 21 LTS with Maven dependencies including Selenium 4.22, TestNG 7.10, and WebDriverManager for automatic binary resolution.",
      codeSnippet: `<dependency>
    <groupId>org.seleniumhq.selenium</groupId>
    <artifactId>selenium-java</artifactId>
    <version>4.22.0</version>
</dependency>`,
      isCompleted: true,
    },
    {
      id: "lesson-1-2",
      moduleTitle: "Module 1 • Foundations & WebDriver Setup",
      title: "1.2: WebDriver Architecture & Thread-Safe Browser Initialization",
      duration: "16 min",
      lessonType: "VIDEO",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      summary:
        "Dismantle the classic singleton WebDriver pitfall and establish a robust, thread-safe parallel architecture utilizing ThreadLocal<WebDriver>.",
      codeSnippet: `public class DriverFactory {
    private static ThreadLocal<WebDriver> driverThreadLocal = new ThreadLocal<>();

    public static WebDriver getDriver() {
        return driverThreadLocal.get();
    }

    public static void setDriver(WebDriver driver) {
        driverThreadLocal.set(driver);
    }

    public static void quitDriver() {
        if (driverThreadLocal.get() != null) {
            driverThreadLocal.get().quit();
            driverThreadLocal.remove();
        }
    }
}`,
      isCompleted: false,
    },
    {
      id: "lesson-1-3",
      moduleTitle: "Module 1 • Foundations & WebDriver Setup",
      title: "1.3: Selenium 4 Architecture & Thread Safety Quiz",
      duration: "10 min",
      lessonType: "QUIZ",
      quizId: "demo-quiz",
      summary: "Pass the module quiz with 70%+ score to test your comprehension and earn verifiable accreditation.",
      isCompleted: false,
    },
    {
      id: "lesson-2-1",
      moduleTitle: "Module 2 • Page Object Model Architecture",
      title: "2.1: Page Factory & Stale Element Mitigation",
      duration: "18 min",
      lessonType: "VIDEO",
      summary: "Advanced locator strategies, explicit fluent waits, and robust retry listeners.",
      isCompleted: false,
      isLocked: false,
    },
  ]);

  const [activeLessonIndex, setActiveLessonIndex] = useState(1);
  const currentLesson = lessons[activeLessonIndex];

  const completedCount = lessons.filter((l) => l.isCompleted).length;
  const progressPercentage = Math.round((completedCount / lessons.length) * 100);

  const handleMarkComplete = () => {
    const updated = [...lessons];
    updated[activeLessonIndex].isCompleted = true;
    setLessons(updated);

    toast({
      type: "success",
      title: "Lesson Completed! 🎉",
      message: "Progress recorded in your learner ledger (+25 XP awarded)",
    });

    if (activeLessonIndex < lessons.length - 1) {
      setActiveLessonIndex(activeLessonIndex + 1);
    }
  };

  const handlePrevLesson = () => {
    if (activeLessonIndex > 0) {
      setActiveLessonIndex(activeLessonIndex - 1);
    }
  };

  const handleNextLesson = () => {
    if (activeLessonIndex < lessons.length - 1) {
      setActiveLessonIndex(activeLessonIndex + 1);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 text-white flex flex-col selection:bg-brand-500 selection:text-white">
      {/* 1. DISTRACTION-FREE TOP CLASSROOM BAR */}
      <header className="h-16 border-b border-slate-800 bg-slate-900 px-4 sm:px-6 flex items-center justify-between gap-2 sticky top-16 z-20">
        <div className="flex items-center gap-3">
          <Link href="/app/dashboard">
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-300 hover:text-white hover:bg-slate-800"
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Dashboard
            </Button>
          </Link>
          <div className="h-5 w-px bg-slate-800 hidden sm:block" />
          <h2 className="font-heading text-xs sm:text-sm font-bold text-slate-200 truncate max-w-xs sm:max-w-md">
            {courseTitle}
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-3">
            <span className="text-xs text-slate-400 font-semibold">Course Progress:</span>
            <div className="w-28">
              <Progress value={progressPercentage} variant="cyan" size="sm" />
            </div>
            <span className="text-xs font-bold text-cyanAccent-400">{progressPercentage}%</span>
          </div>

          <Button
            onClick={handleMarkComplete}
            variant={currentLesson.isCompleted ? "outline" : "glow"}
            size="sm"
            className={
              currentLesson.isCompleted
                ? "bg-emerald-950 text-emerald-300 border-emerald-800"
                : "bg-brand-600 hover:bg-brand-700"
            }
            leftIcon={currentLesson.isCompleted ? <Check className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          >
            {currentLesson.isCompleted ? "Lesson Completed ✓" : "Mark Complete (+25 XP)"}
          </Button>
        </div>
      </header>

      {/* 2. MAIN CLASSROOM VIEWPORT & CURRICULUM SIDEBAR */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 text-left">
        {/* Central Stage & Interactive Tabs */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-slate-950">
          {/* Main Stage Display (Video, Quiz or Text) */}
          {currentLesson.lessonType === "VIDEO" ? (
            <div className="w-full bg-black aspect-video max-h-[65vh] flex items-center justify-center relative">
              <video
                key={currentLesson.id}
                src={currentLesson.videoUrl}
                controls
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-full bg-slate-900 border-b border-slate-800 p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/20">
                <Award className="w-8 h-8" />
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-white">
                {currentLesson.title}
              </h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {currentLesson.summary}
              </p>
              <div className="pt-2">
                <Link href={`/app/learning/${params.slug}/quiz/${currentLesson.quizId || "demo-quiz"}`}>
                  <Button variant="glow" size="lg" className="font-bold bg-amber-500 hover:bg-amber-600 text-slate-950">
                    Start Module Examination (10 Min)
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Lesson Header & Navigation Strip */}
          <div className="p-6 bg-slate-900 border-b border-slate-800">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-400">
                  {currentLesson.moduleTitle}
                </span>
                <h1 className="font-heading text-lg sm:text-xl font-bold text-white mt-1">
                  {currentLesson.title}
                </h1>
              </div>

              {/* Bottom Controls */}
              <div className="flex items-center gap-2">
                <Button
                  onClick={handlePrevLesson}
                  disabled={activeLessonIndex === 0}
                  variant="outline"
                  size="sm"
                  className="bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
                  leftIcon={<ChevronLeft className="w-4 h-4" />}
                >
                  Previous
                </Button>
                <Button
                  onClick={handleNextLesson}
                  disabled={activeLessonIndex === lessons.length - 1}
                  variant="primary"
                  size="sm"
                  className="bg-brand-600 hover:bg-brand-700 font-bold"
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                >
                  Next Lesson
                </Button>
              </div>
            </div>
          </div>

          {/* Tabbed Interactive Area */}
          <div className="p-6 max-w-4xl mx-auto w-full space-y-6">
            <Tabs
              activeTab={activeTab}
              onChange={setActiveTab}
              tabs={[
                { id: "overview", label: "Lesson Guide & Code", icon: <FileText className="w-4 h-4" /> },
                { id: "resources", label: "Downloadable Assets", count: 2, icon: <Download className="w-4 h-4" /> },
                { id: "qa", label: "Q&A Discussions", count: 3, icon: <MessageSquare className="w-4 h-4" /> },
                { id: "notes", label: "My Notes", icon: <Bookmark className="w-4 h-4" /> },
              ]}
              className="border-slate-800 text-slate-400"
            />

            {/* Tab 1: Overview */}
            {activeTab === "overview" && (
              <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-900/60 p-6 rounded-xl border border-slate-800">
                <h3 className="font-heading text-sm font-bold text-white">Lesson Summary & Technical Blueprint</h3>
                <p>{currentLesson.summary}</p>
                {currentLesson.codeSnippet && (
                  <div className="p-4 bg-black rounded-lg border border-slate-800 font-mono text-xs text-emerald-400 overflow-x-auto">
                    <pre>{currentLesson.codeSnippet}</pre>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Resources */}
            {activeTab === "resources" && (
              <div className="space-y-3">
                <Card className="p-4 bg-slate-900 border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-brand-900 text-brand-300 rounded-lg">
                      <Download className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white">Maven pom.xml with Selenium 4 & TestNG 7</h4>
                      <span className="text-slate-400">XML File • 4.2 KB</span>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700">
                    Download
                  </Button>
                </Card>

                <Card className="p-4 bg-slate-900 border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-cyanAccent-900 text-cyanAccent-300 rounded-lg">
                      <Download className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white">WebDriver ThreadLocal Architecture Cheatsheet</h4>
                      <span className="text-slate-400">PDF Guide • 1.8 MB</span>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700">
                    Download
                  </Button>
                </Card>
              </div>
            )}

            {/* Tab 3: Q&A */}
            {activeTab === "qa" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">Pooja Nair</span>
                    <span className="text-slate-500">2 hours ago</span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Will ThreadLocal prevent memory leaks if we forget to call driver.quit() in the @AfterMethod tearDown?
                  </p>
                  <div className="pl-4 border-l-2 border-brand-500 text-xs text-brand-200 bg-brand-950/40 p-2.5 rounded-r">
                    <span className="font-bold text-white block mb-0.5">Instructor Vikram Sharma:</span>
                    Always invoke <code className="font-mono text-cyanAccent-300">driverThreadLocal.remove()</code> in your teardown hook to allow the garbage collector to reclaim thread memory!
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Notes */}
            {activeTab === "notes" && (
              <div className="space-y-3">
                <textarea
                  rows={6}
                  value={personalNotes}
                  onChange={(e) => setPersonalNotes(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-brand-500"
                  placeholder="Type personal notes here..."
                />
                <Button
                  onClick={() => toast({ type: "success", title: "Saved!", message: "Notes saved to your account" })}
                  variant="primary"
                  size="sm"
                >
                  Save Notes
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Right Collapsible Curriculum Sidebar */}
        <aside className="w-full lg:w-80 bg-slate-900 border-l border-slate-800 flex flex-col shrink-0 overflow-y-auto max-h-[85vh] lg:max-h-none">
          <div className="p-4 border-b border-slate-800 bg-slate-900/90 sticky top-0 z-10 flex items-center justify-between">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-400">
              Curriculum Lessons
            </h3>
            <span className="text-[11px] text-cyanAccent-400 font-bold">{progressPercentage}% Complete</span>
          </div>

          <div className="divide-y divide-slate-800 text-xs">
            {lessons.map((lesson, idx) => {
              const isActive = idx === activeLessonIndex;

              return (
                <div
                  key={lesson.id}
                  onClick={() => setActiveLessonIndex(idx)}
                  className={`p-3.5 flex items-center justify-between transition-colors cursor-pointer ${
                    isActive
                      ? "bg-brand-950/70 border-l-4 border-brand-500 text-white font-semibold"
                      : "bg-slate-900 hover:bg-slate-800/80 text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {lesson.isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : lesson.lessonType === "QUIZ" ? (
                      <Award className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : isActive ? (
                      <PlayCircle className="w-4 h-4 text-cyanAccent-400 shrink-0 animate-pulse" />
                    ) : (
                      <PlayCircle className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span className="line-clamp-1">{lesson.title}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {lesson.lessonType === "QUIZ" ? (
                      <Badge variant="warning" size="sm">
                        Quiz
                      </Badge>
                    ) : (
                      <span className="text-[10px] text-slate-500">{lesson.duration}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
