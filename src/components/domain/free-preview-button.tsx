"use client";

import React, { useState } from "react";
import { PlayCircle, X, AlertCircle } from "lucide-react";

export const FreePreviewButton: React.FC<{
  title: string;
  videoUrl: string | null;
}> = ({ title, videoUrl }) => {
  const [open, setOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErrorMsg(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-200 hover:bg-cyan-200 transition-colors cursor-pointer"
      >
        <PlayCircle className="w-3 h-3" />
        <span>FREE PREVIEW</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 text-white">
              <div className="min-w-0 pr-4">
                <span className="text-[10px] uppercase tracking-wider text-cyan-400 font-bold block">
                  Free Preview Lesson
                </span>
                <h3 className="text-sm font-bold truncate">{title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close preview video"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-video bg-black flex items-center justify-center">
              {!videoUrl ? (
                <div className="text-center text-slate-400 space-y-2 p-6 text-xs">
                  <AlertCircle className="w-7 h-7 mx-auto text-amber-400" />
                  <p>No video file has been uploaded for this preview lesson yet.</p>
                </div>
              ) : errorMsg ? (
                <div className="text-center text-red-300 space-y-2 p-6 text-xs">
                  <AlertCircle className="w-7 h-7 mx-auto text-red-400" />
                  <p>{errorMsg}</p>
                </div>
              ) : (
                <video
                  src={videoUrl}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  onError={() =>
                    setErrorMsg("Unable to load or play this video. Please verify the file is available and authorized.")
                  }
                  className="w-full h-full object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
