import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  compileAiContinuityAuditPrompt,
  runContinuityAudit,
} from '../../engine/continuityChecker';
import type { BookChapter, Story } from '../../types/story';

interface ContinuityAuditModalProps {
  story: Story;
  chapters: BookChapter[];
  onClose: () => void;
}

export function ContinuityAuditModal({
  story,
  chapters,
  onClose,
}: ContinuityAuditModalProps) {
  const report = useMemo(() => runContinuityAudit(story, chapters), [story, chapters]);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleCopyAiAudit = async () => {
    const prompt = compileAiContinuityAuditPrompt(story, chapters, report);
    await navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 2400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2.5 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#FAF9F6] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">
                Cross-Chapter Continuity &amp; Lore Audit
              </h2>
              <p className="text-[11px] text-slate-500">
                Offline Codex check across {report.chaptersScanned} chapter
                {report.chaptersScanned === 1 ? '' : 's'} ({report.totalWords.toLocaleString()} words)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-stone-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Score Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Continuity Health Score
              </div>
              <div className="mt-0.5 font-display text-2xl font-extrabold text-slate-900">
                {report.healthScore} / 100
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyAiAudit()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedPrompt ? 'Copied Deep AI Audit Prompt!' : 'Copy Deep AI Continuity Audit Prompt'}
            </button>
          </div>

          {/* Findings List */}
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Findings ({report.findings.length})
            </h3>
            {report.findings.length === 0 ? (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                Zero name typos, numbering gaps, or leftover artifacts detected across your chapters!
              </div>
            ) : (
              <div className="space-y-2">
                {report.findings.map((f, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 rounded-2xl border p-3 text-xs ${
                      f.severity === 'warn'
                        ? 'border-amber-200 bg-amber-50/60 text-amber-950'
                        : 'border-sky-200/80 bg-sky-50/50 text-slate-800'
                    }`}
                  >
                    {f.severity === 'warn' ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold">{f.category}</span>
                        {f.chapterLabel && (
                          <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 ring-1 ring-stone-200">
                            {f.chapterLabel}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 leading-relaxed">{f.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cast Appearance Matrix */}
          {report.castMatrix.length > 0 && (
            <div>
              <h3 className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Users className="h-3.5 w-3.5 text-indigo-600" />
                Cast Appearance Tracker Across Chapters
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {report.castMatrix.map((row) => (
                  <div
                    key={row.name}
                    className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{row.name}</span>
                      <span className="font-mono text-[11px] font-semibold text-indigo-700">
                        {row.affinity > 0 ? `+${row.affinity}` : row.affinity}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">{row.role}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {row.chaptersPresent.length > 0 ? (
                        row.chaptersPresent.map((chLbl) => (
                          <span
                            key={chLbl}
                            className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700"
                          >
                            {chLbl}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] italic text-slate-400">
                          Not yet mentioned in drafted chapters
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
