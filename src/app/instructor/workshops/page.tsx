"use client";

import React, { useEffect, useMemo, useState } from "react";
import { InstructorLayout } from "@/components/layout/instructor-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { Plus, Send, Video, Edit3 } from "lucide-react";
import { isWithinOneCalendarMonth, addCalendarMonths, toDateKeyInTimezone } from "@/lib/date-utils";

interface WorkshopItem {
  id: string;
  title: string;
  subtitle: string | null;
  description?: string;
  scheduledStart: string;
  scheduledEnd: string;
  maxCapacity: number;
  price: number;
  isFree: boolean;
  approvalStatus: string;
  reviewNotes: string | null;
  meetingPlatform: string;
  meetingUrl: string;
  seriesId: string | null;
  _count?: { attendees: number };
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function InstructorWorkshopsPage() {
  const { toast } = useToast();
  const [workshops, setWorkshops] = useState<WorkshopItem[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [start, setStart] = useState(() => {
    const d = new Date(Date.now() + 48 * 3600 * 1000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [end, setEnd] = useState(() => {
    const d = new Date(Date.now() + 50 * 3600 * 1000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [maxCapacity, setMaxCapacity] = useState("100");
  const [price, setPrice] = useState("0");
  const [platformChoice, setPlatformChoice] = useState("Google Meet");
  const [customPlatform, setCustomPlatform] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [recurrenceType, setRecurrenceType] = useState<"NONE" | "DAILY" | "WEEKLY" | "SELECTED_WEEKDAYS">("NONE");
  const [recurrenceEndDate, setRecurrenceEndDate] = useState("");
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1, 3, 5]);

  const minDateTime = useMemo(() => new Date().toISOString().slice(0, 16), []);
  const maxDateTime = useMemo(() => `${toDateKeyInTimezone(addCalendarMonths(new Date(), 1))}T23:59`, []);

  const load = async () => {
    const res = await fetch("/api/v1/workshops?scope=instructor");
    const data = await res.json();
    if (data.success) setWorkshops(data.data);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleWeekday = (d: number) => {
    setSelectedWeekdays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  const openEditWorkshop = (w: WorkshopItem) => {
    setEditingId(w.id);
    setTitle(w.title);
    setSubtitle(w.subtitle || "");
    setDescription(w.description || "");
    setStart(new Date(w.scheduledStart).toISOString().slice(0, 16));
    setEnd(new Date(w.scheduledEnd).toISOString().slice(0, 16));
    setMaxCapacity(String(w.maxCapacity));
    setPrice(String(w.price || 0));
    const known = ["Google Meet", "Zoom", "Microsoft Teams"];
    if (known.includes(w.meetingPlatform)) {
      setPlatformChoice(w.meetingPlatform);
      setCustomPlatform("");
    } else {
      setPlatformChoice("Other");
      setCustomPlatform(w.meetingPlatform);
    }
    setMeetingUrl(w.meetingUrl || "");
    setRecurrenceType("NONE");
    setShowCreate(true);
  };

  const handleCreate = async (e: React.FormEvent, submitImmediately = false) => {
    e.preventDefault();
    const startDt = new Date(start);
    const endDt = new Date(end);
    if (!editingId) {
      const check = isWithinOneCalendarMonth(startDt);
      if (!check.ok) {
        toast({ type: "error", title: "Invalid Date Range", message: check.reason || "Workshop must be within one calendar month." });
        return;
      }
    }
    if (endDt <= startDt) {
      toast({ type: "error", title: "Invalid Time Range", message: "End time must be after start time." });
      return;
    }
    const effectivePlatform =
      platformChoice === "Other" ? customPlatform.trim() || "Other" : platformChoice;

    const res = await fetch("/api/v1/workshops", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        editingId
          ? {
              id: editingId,
              action: "UPDATE_DRAFT",
              title,
              subtitle: subtitle || null,
              description,
              scheduledStart: startDt.toISOString(),
              scheduledEnd: endDt.toISOString(),
              maxCapacity: Number(maxCapacity),
              price: Number(price),
              isFree: Number(price) === 0,
              meetingPlatform: effectivePlatform,
              meetingUrl: meetingUrl.trim(),
            }
          : {
              title,
              subtitle,
              description,
              scheduledStart: startDt.toISOString(),
              scheduledEnd: endDt.toISOString(),
              maxCapacity: Number(maxCapacity),
              price: Number(price),
              isFree: Number(price) === 0,
              meetingPlatform: effectivePlatform,
              meetingUrl: meetingUrl.trim() || undefined,
              recurrenceType,
              recurrenceEndDate: recurrenceType !== "NONE" ? recurrenceEndDate || undefined : undefined,
              recurrenceWeekdays: recurrenceType === "SELECTED_WEEKDAYS" ? selectedWeekdays : undefined,
              timezone: "Asia/Kolkata",
            }
      ),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      const targetId = editingId || data.data?.id;
      if (submitImmediately && targetId) {
        await submitForReview(targetId);
      } else {
        toast({ type: "success", title: editingId ? "Draft Updated" : "Workshop Created", message: data.message });
      }
      setEditingId(null);
      setTitle("");
      setSubtitle("");
      setDescription("");
      setMeetingUrl("");
      setCustomPlatform("");
      setRecurrenceType("NONE");
      setRecurrenceEndDate("");
      setShowCreate(false);
      load();
    } else {
      toast({ type: "error", title: "Validation Error", message: data.error?.message });
    }
  };

  const submitForReview = async (id: string) => {
    const res = await fetch("/api/v1/workshops", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "SUBMIT_REVIEW" }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      toast({ type: "success", title: "Submitted", message: "Sent to Administrator for review." });
      load();
    }
  };

  return (
    <InstructorLayout>
      <div className="space-y-6 text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900">
              Live Workshops Studio
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Future-date validated workshops with platform selection, meeting links, recurrence, and Admin approval.
            </p>
          </div>
          <Button size="sm" variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setShowCreate(true)}>
            Create Workshop
          </Button>
        </div>

        {showCreate && (
          <Card className="p-6 border-brand-300 bg-brand-50/20">
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold block mb-1">Workshop Title *</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Subtitle</label>
                <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div className="md:col-span-2">
                <label className="font-bold block mb-1">Description *</label>
                <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Start Date & Time (IST, max 1 month ahead) *</label>
                <input type="datetime-local" min={minDateTime} max={maxDateTime} required value={start} onChange={(e) => setStart(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">End Date & Time (IST) *</label>
                <input type="datetime-local" min={start || minDateTime} required value={end} onChange={(e) => setEnd(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Meeting Platform *</label>
                <select value={platformChoice} onChange={(e) => setPlatformChoice(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                  <option value="Google Meet">Google Meet</option>
                  <option value="Zoom">Zoom</option>
                  <option value="Microsoft Teams">Microsoft Teams</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              {platformChoice === "Other" ? (
                <div>
                  <label className="font-bold block mb-1">Specify Platform *</label>
                  <input required value={customPlatform} onChange={(e) => setCustomPlatform(e.target.value)} placeholder="e.g. Webex" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
                </div>
              ) : (
                <div>
                  <label className="font-bold block mb-1">Meeting URL (https://...)</label>
                  <input type="url" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://meet.google.com/..." className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
                </div>
              )}
              {platformChoice === "Other" && (
                <div className="md:col-span-2">
                  <label className="font-bold block mb-1">Meeting URL (https://...)</label>
                  <input type="url" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
                </div>
              )}
              <div>
                <label className="font-bold block mb-1">Max Seats</label>
                <input type="number" min={1} value={maxCapacity} onChange={(e) => setMaxCapacity(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>
              <div>
                <label className="font-bold block mb-1">Price (₹, 0 = Free)</label>
                <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
              </div>

              <div>
                <label className="font-bold block mb-1">Recurrence</label>
                <select value={recurrenceType} onChange={(e) => setRecurrenceType(e.target.value as "NONE" | "DAILY" | "WEEKLY" | "SELECTED_WEEKDAYS")} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                  <option value="NONE">One-time Workshop</option>
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="SELECTED_WEEKDAYS">Selected Weekdays</option>
                </select>
              </div>
              {recurrenceType !== "NONE" && (
                <div>
                  <label className="font-bold block mb-1">Recurrence End Date (max 20 sessions)</label>
                  <input type="date" min={minDateTime.slice(0, 10)} required value={recurrenceEndDate} onChange={(e) => setRecurrenceEndDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white" />
                </div>
              )}
              {recurrenceType === "SELECTED_WEEKDAYS" && (
                <div className="md:col-span-2 flex flex-wrap gap-2 items-center">
                  <span className="font-bold text-slate-700 mr-1">Weekdays:</span>
                  {WEEKDAY_LABELS.map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => toggleWeekday(idx)}
                      className={`px-2.5 py-1 rounded border font-semibold ${
                        selectedWeekdays.includes(idx)
                          ? "bg-brand-600 text-white border-brand-600"
                          : "bg-white text-slate-600 border-slate-300"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}

              <div className="md:col-span-2 flex flex-wrap justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit" variant="outline" size="sm">Save Draft</Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                  onClick={(e) => handleCreate(e as unknown as React.FormEvent, true)}
                >
                  Submit for Review
                </Button>
              </div>
            </form>
          </Card>
        )}

        <div className="space-y-3">
          {workshops.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-400">
              <Video className="w-7 h-7 mx-auto mb-2 text-slate-300" />
              No workshops created yet.
            </Card>
          ) : (
            workshops.map((w) => (
              <Card key={w.id} className="p-5 border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={w.approvalStatus === "PUBLISHED" || w.approvalStatus === "APPROVED" ? "success" : "warning"} size="sm">
                      {w.approvalStatus}
                    </Badge>
                    {w.seriesId && <Badge variant="cyan" size="sm">Recurring</Badge>}
                    <span className="text-slate-400">{w.meetingPlatform} • {w.isFree ? "Free" : `₹${w.price}`}</span>
                  </div>
                  <h3 className="font-heading text-base font-bold text-slate-900">{w.title}</h3>
                  <p className="text-slate-500">
                    {new Date(w.scheduledStart).toLocaleString("en-IN")} • {w._count?.attendees || 0}/{w.maxCapacity} registered
                  </p>
                  {w.meetingUrl && (
                    <a href={w.meetingUrl} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline break-all">
                      {w.meetingUrl}
                    </a>
                  )}
                  {w.reviewNotes && (
                    <p className="text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                      <strong>Admin Feedback:</strong> {w.reviewNotes}
                    </p>
                  )}
                </div>
                {(w.approvalStatus === "DRAFT" || w.approvalStatus === "REVISION_REQUESTED" || w.approvalStatus === "REJECTED") && (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button size="sm" variant="outline" leftIcon={<Edit3 className="w-3.5 h-3.5" />} onClick={() => openEditWorkshop(w)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="primary" leftIcon={<Send className="w-3.5 h-3.5" />} onClick={() => submitForReview(w.id)}>
                      {w.approvalStatus === "REVISION_REQUESTED" || w.approvalStatus === "REJECTED" ? "Resubmit for Review" : "Submit for Review"}
                    </Button>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      </div>
    </InstructorLayout>
  );
}
