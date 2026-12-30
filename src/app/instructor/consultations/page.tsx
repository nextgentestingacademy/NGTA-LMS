"use client";

import React, { useEffect, useState } from "react";
import { InstructorLayout } from "@/components/layout/instructor-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Plus, Send, Calendar, Edit3 } from "lucide-react";

interface OfferingItem {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  price: number;
  isFree: boolean;
  approvalStatus: string;
  reviewNotes: string | null;
  availabilityJson: string;
  timezone: string;
  _count?: { bookings: number };
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function InstructorConsultationsPage() {
  const { toast } = useToast();
  const [offerings, setOfferings] = useState<OfferingItem[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mentoringOffer, setMentoringOffer] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [yearsOfExperience, setYearsOfExperience] = useState("");
  const [availableFromDate, setAvailableFromDate] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
  );
  const [availableUntilDate, setAvailableUntilDate] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("45");
  const [breakMinutes, setBreakMinutes] = useState("15");
  const [price, setPrice] = useState("0");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("18:00");
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [specificDates, setSpecificDates] = useState("");

  const load = async () => {
    const res = await fetch("/api/v1/consultations/offerings?scope=instructor");
    const data = await res.json();
    if (data.success) setOfferings(data.data);
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setMentoringOffer("");
    setSkillsInput("");
    setYearsOfExperience("");
    setAvailableUntilDate("");
    setDurationMinutes("45");
    setBreakMinutes("15");
    setPrice("0");
    setSelectedDays([1, 2, 3, 4, 5]);
    setSpecificDates("");
    setShowCreate(false);
  };

  const openEdit = (o: OfferingItem) => {
    let meta: {
      mentoringOffer?: string;
      skills?: string[];
      yearsOfExperience?: number | null;
      availableFromDate?: string;
      availableUntilDate?: string | null;
      breakMinutes?: number;
      days?: number[];
    } = {};
    try {
      meta = JSON.parse(o.availabilityJson || "{}");
    } catch {
      meta = {};
    }
    setEditingId(o.id);
    setTitle(o.title);
    setDescription(o.description);
    setMentoringOffer(meta.mentoringOffer || o.description);
    setSkillsInput(Array.isArray(meta.skills) ? meta.skills.join(", ") : "");
    setYearsOfExperience(meta.yearsOfExperience != null ? String(meta.yearsOfExperience) : "");
    if (meta.availableFromDate) setAvailableFromDate(meta.availableFromDate);
    setAvailableUntilDate(meta.availableUntilDate || "");
    setDurationMinutes(String(o.durationMinutes));
    setBreakMinutes(String(meta.breakMinutes ?? 15));
    setPrice(String(o.price || 0));
    if (Array.isArray(meta.days) && meta.days.length) setSelectedDays(meta.days);
    setShowCreate(true);
  };

  const toggleDay = (d: number) => {
    setSelectedDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  const generateSlots = () => {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const dur = Math.max(15, Number(durationMinutes) || 45);
    const brk = Math.max(0, Number(breakMinutes) || 0);
    const slots: string[] = [];
    for (let t = startMin; t + dur <= endMin; t += dur + brk) {
      const hh = String(Math.floor(t / 60)).padStart(2, "0");
      const mm = String(t % 60).padStart(2, "0");
      slots.push(`${hh}:${mm}`);
    }
    return slots;
  };

  const submitForReview = async (id: string) => {
    const res = await fetch("/api/v1/consultations/offerings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "SUBMIT_REVIEW" }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Submitted", message: "Sent to Admin for review." });
      load();
    }
  };

  const handleSave = async (e: React.FormEvent, submitImmediately = false) => {
    e.preventDefault();
    const slots = generateSlots();
    if (slots.length === 0) {
      toast({ type: "error", title: "Invalid Window", message: "End time must allow at least one slot." });
      return;
    }

    const payload = {
      ...(editingId ? { id: editingId, action: "UPDATE_DRAFT" } : {}),
      title,
      description,
      mentoringOffer: mentoringOffer.trim() || description,
      skills: skillsInput.split(",").map((s) => s.trim()).filter(Boolean),
      yearsOfExperience: yearsOfExperience ? Number(yearsOfExperience) : undefined,
      durationMinutes: Number(durationMinutes),
      breakMinutes: Number(breakMinutes),
      price: Number(price),
      isFree: Number(price) === 0,
      timezone: "Asia/Kolkata",
      availableFromDate,
      availableUntilDate: availableUntilDate || undefined,
      days: selectedDays,
      slots,
    };

    const res = await fetch("/api/v1/consultations/offerings", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      const targetId = editingId || data.data?.id;
      if (submitImmediately && targetId) {
        await submitForReview(targetId);
      } else {
        toast({
          type: "success",
          title: editingId ? "Draft Updated" : "Draft Created",
          message: `Configured ${slots.length} daily slot(s). Submit for Admin approval when ready.`,
        });
      }
      resetForm();
      load();
    } else {
      toast({ type: "error", title: "Error", message: data.error?.message });
    }
  };

  return (
    <InstructorLayout>
      <div className="space-y-6 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
              1-on-1 Consultation Availability & Offerings
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Configure recurring weekdays, slot durations, breaks, and pricing. Admin approval required before learner visibility.
            </p>
          </div>
          <Button size="sm" variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => { resetForm(); setShowCreate(true); }}>
            Create Offering & Availability
          </Button>
        </div>

        {showCreate && (
          <Card className="p-6 border-brand-300 bg-brand-50/20">
            <form onSubmit={(e) => handleSave(e, false)} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold block mb-1">Offering Title *</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold block mb-1">Duration (m)</label>
                  <input type="number" min={15} max={240} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} className="w-full px-2 py-2 border border-slate-300 rounded-lg bg-white" />
                </div>
                <div>
                  <label className="font-bold block mb-1">Break (m)</label>
                  <input type="number" min={0} max={120} value={breakMinutes} onChange={(e) => setBreakMinutes(e.target.value)} className="w-full px-2 py-2 border border-slate-300 rounded-lg bg-white" />
                </div>
                <div>
                  <label className="font-bold block mb-1">Fee (₹)</label>
                  <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-2 py-2 border border-slate-300 rounded-lg bg-white" />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="font-bold block mb-1">What mentoring do you offer? *</label>
                <textarea required rows={2} value={mentoringOffer} onChange={(e) => setMentoringOffer(e.target.value)} placeholder="e.g. Selenium Java Automation Mentoring, Playwright TypeScript, QA Career Guidance, Interview Prep..." className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Skills / Specialisations (comma-separated)</label>
                <input value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} placeholder="Selenium, Playwright, API Testing, CI/CD" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Years of Experience</label>
                <input type="number" min={0} max={60} value={yearsOfExperience} onChange={(e) => setYearsOfExperience(e.target.value)} placeholder="e.g. 10" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Available From Date (IST) *</label>
                <input type="date" required min={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())} value={availableFromDate} onChange={(e) => setAvailableFromDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Available Until Date (Optional)</label>
                <input type="date" min={availableFromDate} value={availableUntilDate} onChange={(e) => setAvailableUntilDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div className="md:col-span-2">
                <label className="font-bold block mb-1">Session Description *</label>
                <textarea required rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Available Start Time (IST)</label>
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Available End Time (IST)</label>
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div className="md:col-span-2 flex flex-wrap gap-2 items-center">
                <span className="font-bold text-slate-700 mr-1">Available Weekdays:</span>
                {WEEKDAYS.map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`px-2.5 py-1 rounded border font-semibold ${
                      selectedDays.includes(idx)
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-white text-slate-600 border-slate-300"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="md:col-span-2">
                <label className="font-bold block mb-1">Specific Extra Dates (optional, comma-separated YYYY-MM-DD)</label>
                <input value={specificDates} onChange={(e) => setSpecificDates(e.target.value)} placeholder="2026-12-28, 2026-12-30" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div className="md:col-span-2 flex flex-wrap justify-between items-center gap-2 pt-1">
                <span className="text-slate-500">
                  Generated slots preview: <strong>{generateSlots().join(", ") || "None"}</strong>
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={resetForm}>Cancel</Button>
                  <Button type="submit" variant="outline" size="sm">Save Draft</Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                    onClick={(e) => handleSave(e as unknown as React.FormEvent, true)}
                  >
                    Submit for Review
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        )}

        <div className="space-y-3">
          {offerings.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-400">
              <Calendar className="w-7 h-7 mx-auto mb-2 text-slate-300" />
              No consultation offerings configured yet.
            </Card>
          ) : (
            offerings.map((o) => {
              const canEdit =
                o.approvalStatus === "DRAFT" ||
                o.approvalStatus === "REVISION_REQUESTED" ||
                o.approvalStatus === "REJECTED";
              return (
                <Card key={o.id} className="p-5 border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={o.approvalStatus === "PUBLISHED" ? "success" : o.approvalStatus === "REJECTED" ? "neutral" : "warning"}
                        size="sm"
                      >
                        {o.approvalStatus}
                      </Badge>
                      <span className="text-slate-500">{o.durationMinutes} min • {o.isFree ? "Free" : `₹${o.price}`} • {o.timezone}</span>
                    </div>
                    <h3 className="font-heading text-base font-bold text-slate-900">{o.title}</h3>
                    <p className="text-slate-600">{o.description}</p>
                    {o.reviewNotes && (
                      <p className="text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                        <strong>Admin Feedback:</strong> {o.reviewNotes}
                      </p>
                    )}
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button size="sm" variant="outline" leftIcon={<Edit3 className="w-3.5 h-3.5" />} onClick={() => openEdit(o)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="primary" leftIcon={<Send className="w-3.5 h-3.5" />} onClick={() => submitForReview(o.id)}>
                        {o.approvalStatus === "REJECTED" || o.approvalStatus === "REVISION_REQUESTED" ? "Resubmit for Review" : "Submit for Review"}
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      </div>
    </InstructorLayout>
  );
}
