import {
  BookCopy,
  BookDown,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCode2,
  FileText,
  GitBranch,
  Layers,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BOOK_FORMATS,
  compileBookPromptQueue,
  exportBookAsEpub,
  exportBookAsHtml,
  exportBookAsMarkdown,
  formatBookChapterBadge,
  openPrintableBookPdf,
  parseBulkChaptersFromText,
  PLOT_DIRECTIONS,
  type BookGenerationScope,
  type ExportBookOptions,
} from '../../engine/bookStudio';
import { estimateTokens } from '../../engine/promptCompiler';
import type {
  BookChapter,
  BookFormat,
  EpisodeRecord,
  PlotDirection,
  Story,
} from '../../types/story';

interface BookStudioTabProps {
  story: Story;
  episodes: EpisodeRecord[];
  onChange: (updater: (prev: Story) => Story) => void;
}

export function BookStudioTab({ story, episodes, onChange }: BookStudioTabProps) {
  const chapters = useMemo(
    () =>
      [...(story.bookChapters ?? [])].sort(
        (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
      ),
    [story.bookChapters]
  );

  const availableVolumes = useMemo(() => {
    const set = new Set<number>(chapters.map((c) => c.volumeNumber ?? 1));
    return [...set].sort((a, b) => a - b);
  }, [chapters]);

  // Scope & Adaptation Prompt Builder state
  const [scope, setScope] = useState<BookGenerationScope>('single-chapter');
  const [format, setFormat] = useState<BookFormat>('light-novel');
  const [plotDirection, setPlotDirection] = useState<PlotDirection>('canon-faithful');
  const [chapterNum, setChapterNum] = useState<number>(() =>
    chapters.length > 0 ? Math.max(...chapters.map((c) => c.chapterNumber)) + 1 : 1
  );
  const [totalVolumes, setTotalVolumes] = useState<number>(3);
  const [chaptersPerVolume, setChaptersPerVolume] = useState<number>(4);
  const [wordsPerChapter, setWordsPerChapter] = useState<number>(1500);
  const [includeBranchingPaths, setIncludeBranchingPaths] = useState<boolean>(false);
  const [branchingPaths, setBranchingPaths] = useState<string[]>([
    'True Ending — Sovereign’s Mercy (earned through high affinity & restraint)',
    'Dark Ending — Throne of Absolute Causality (unleashed power at steep cost)',
  ]);
  const [spotlightCharacter, setSpotlightCharacter] = useState('');
  const [customDivergence, setCustomDivergence] = useState('');
  const [chapterGoal, setChapterGoal] = useState('');
  const [continuityBridge, setContinuityBridge] = useState('');

  // Prompt queue UI state
  const [copiedPartIdx, setCopiedPartIdx] = useState<number | null>(null);
  const [completedParts, setCompletedParts] = useState<Record<number, boolean>>({});
  const [previewPartIdx, setPreviewPartIdx] = useState<number | null>(null);

  // Export state
  const [exportSource, setExportSource] = useState<ExportBookOptions['source']>(
    chapters.length > 0 ? 'chapters' : 'episodes'
  );
  const [volumeFilter, setVolumeFilter] = useState<'all' | number>('all');
  const [authorName, setAuthorName] = useState('');
  const [includeCastAppendix, setIncludeCastAppendix] = useState(true);
  const [includeCodexAppendix, setIncludeCodexAppendix] = useState(true);
  const [exportToast, setExportToast] = useState<string | null>(null);

  // Add / Bulk Import chapter box
  const [showAddChapter, setShowAddChapter] = useState(false);
  const [importVolumeNumber, setImportVolumeNumber] = useState<number>(1);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const promptQueue = useMemo(
    () =>
      compileBookPromptQueue(story, episodes, {
        scope,
        format,
        plotDirection,
        chapterNumber: chapterNum,
        totalVolumes,
        chaptersPerVolume,
        wordsPerChapter,
        maxWordsPerPrompt: 3600,
        includeBranchingPaths,
        branchingPaths,
        spotlightCharacter,
        customDivergence,
        chapterGoal,
        continuityBridge,
      }),
    [
      story,
      episodes,
      scope,
      format,
      plotDirection,
      chapterNum,
      totalVolumes,
      chaptersPerVolume,
      wordsPerChapter,
      includeBranchingPaths,
      branchingPaths,
      spotlightCharacter,
      customDivergence,
      chapterGoal,
      continuityBridge,
    ]
  );

  const firstPartTokens = useMemo(
    () => estimateTokens(promptQueue[0]?.prompt ?? ''),
    [promptQueue]
  );

  const totalBookWords = useMemo(
    () =>
      chapters.reduce((sum, ch) => {
        const w = ch.content.trim() ? ch.content.trim().split(/\s+/).length : 0;
        return sum + w;
      }, 0),
    [chapters]
  );

  const notifyExport = (msg: string) => {
    setExportToast(msg);
    window.setTimeout(() => setExportToast(null), 2600);
  };

  const copyPromptPart = async (partIndex: number, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedPartIdx(partIndex);
    setCompletedParts((prev) => ({ ...prev, [partIndex]: true }));
    window.setTimeout(() => setCopiedPartIdx(null), 2000);
  };

  const currentExportOptions: ExportBookOptions = {
    source: exportSource,
    volumeFilter,
    authorName,
    includeCastAppendix,
    includeCodexAppendix,
  };

  const savePastedChapters = () => {
    if (!draftContent.trim()) return;
    const volChapters = chapters.filter((c) => (c.volumeNumber ?? 1) === importVolumeNumber);
    const nextStartNum =
      volChapters.length > 0 ? Math.max(...volChapters.map((c) => c.chapterNumber)) + 1 : 1;

    const parsed = parseBulkChaptersFromText(draftContent, {
      volumeNumber: importVolumeNumber,
      startingChapterNumber: nextStartNum,
      format,
      plotDirection,
      divergenceNote: customDivergence.trim() || spotlightCharacter.trim() || undefined,
    });

    if (parsed.length === 1 && draftTitle.trim()) {
      parsed[0].title = draftTitle.trim();
    }

    onChange((prev) => ({
      ...prev,
      bookChapters: [...(prev.bookChapters ?? []), ...parsed],
    }));

    setDraftTitle('');
    setDraftContent('');
    setChapterNum(nextStartNum + parsed.length);
    setExportSource('chapters');
    setShowAddChapter(false);
    setImportNotice(
      parsed.length > 1
        ? `Smart-split and saved ${parsed.length} chapters/routes into Volume ${importVolumeNumber}!`
        : `Saved "${parsed[0]?.title}" into Volume ${importVolumeNumber}!`
    );
    window.setTimeout(() => setImportNotice(null), 3500);
  };

  const updateChapter = (id: string, patch: Partial<BookChapter>) => {
    onChange((prev) => ({
      ...prev,
      bookChapters: (prev.bookChapters ?? []).map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      ),
    }));
  };

  const deleteChapter = (id: string) => {
    onChange((prev) => ({
      ...prev,
      bookChapters: (prev.bookChapters ?? []).filter((c) => c.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Grid: Adaptation Prompt Compiler (7 cols) + Multi-Format Book Exporter (5 cols) */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
        {/* Left: Whole Book, Multi-Volume & Adaptation Studio */}
        <section className="min-w-0 space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-indigo-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Book &amp; Series Adaptation Studio
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Draft a single chapter, a complete finished book with alternate endings, or a
                multi-volume series auto-split into safe sequential prompts.
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-700">
              {promptQueue.length > 1
                ? `${promptQueue.length} prompts · ~${firstPartTokens.approxTokens.toLocaleString()} tok/ea`
                : `~${firstPartTokens.approxTokens.toLocaleString()} tokens`}
            </span>
          </div>

          {/* 0. Generation Scope Switcher */}
          <div>
            <span className="text-xs font-bold text-slate-700">1. Generation Scope</span>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {[
                {
                  id: 'single-chapter' as const,
                  label: 'Single Chapter',
                  desc: 'One focused chapter at a time',
                  icon: FileText,
                },
                {
                  id: 'whole-book' as const,
                  label: 'Whole Finished Book',
                  desc: 'Complete arc + optional alt endings',
                  icon: BookCopy,
                },
                {
                  id: 'multi-volume' as const,
                  label: 'Multi-Volume Series',
                  desc: '2–6 volumes split into prompt chain',
                  icon: Layers,
                },
              ].map(({ id, label, desc, icon: Icon }) => {
                const active = scope === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setScope(id);
                      setPreviewPartIdx(null);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-200'
                        : 'border-stone-200 bg-[#FAF9F6] hover:border-indigo-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Icon className="h-3.5 w-3.5 text-indigo-600" />
                      {label}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-500">{desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Format Picker */}
          <div>
            <span className="text-xs font-bold text-slate-700">2. Choose Book Format</span>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {BOOK_FORMATS.map((f) => {
                const active = format === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-200'
                        : 'border-stone-200 bg-[#FAF9F6] hover:border-indigo-200 hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{f.label}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {f.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Plot Direction Picker */}
          <div>
            <span className="text-xs font-bold text-slate-700">3. Choose Plot Direction</span>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {PLOT_DIRECTIONS.map((p) => {
                const active = plotDirection === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlotDirection(p.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-sky-400 bg-sky-50/70 ring-1 ring-sky-200'
                        : 'border-stone-200 bg-[#FAF9F6] hover:border-sky-200 hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{p.label}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {p.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Scope Parameters */}
          <div className="grid gap-3 sm:grid-cols-3">
            {scope === 'single-chapter' ? (
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Chapter #</span>
                <input
                  type="number"
                  min={1}
                  value={chapterNum}
                  onChange={(e) => setChapterNum(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs font-bold text-slate-800"
                />
              </label>
            ) : (
              <>
                {scope === 'multi-volume' && (
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Total Volumes (2–6)
                    </span>
                    <select
                      value={totalVolumes}
                      onChange={(e) => setTotalVolumes(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-bold text-slate-800"
                    >
                      {[2, 3, 4, 5, 6].map((v) => (
                        <option key={v} value={v}>
                          {v} Volumes
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Chapters {scope === 'multi-volume' ? '/ Volume' : 'in Book'}
                  </span>
                  <select
                    value={chaptersPerVolume}
                    onChange={(e) => setChaptersPerVolume(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-bold text-slate-800"
                  >
                    {[3, 4, 5, 6, 8, 10, 12].map((c) => (
                      <option key={c} value={c}>
                        {c} Chapters
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Words / Chapter</span>
              <select
                value={wordsPerChapter}
                onChange={(e) => setWordsPerChapter(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value={900}>~900 words (Snappy)</option>
                <option value={1500}>~1,500 words (LN Standard)</option>
                <option value={2200}>~2,200 words (Rich Novel)</option>
                <option value={3200}>~3,200 words (Long Chapter)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Spotlight / POV Character
              </span>
              <input
                type="text"
                list="arckeeper-cast-list"
                value={spotlightCharacter}
                onChange={(e) => setSpotlightCharacter(e.target.value)}
                placeholder="Optional character..."
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
              />
              <datalist id="arckeeper-cast-list">
                {story.characters.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </label>
          </div>

          {/* Alternate Paths / Multiple Endings Builder (for Whole Book & Multi-Volume) */}
          {scope !== 'single-chapter' && (
            <div className="rounded-2xl border border-violet-200/80 bg-violet-50/40 p-4">
              <label className="flex cursor-pointer items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <GitBranch className="h-3.5 w-3.5 text-violet-600" />
                  Include Branching Story Paths &amp; Alternate Endings
                </span>
                <input
                  type="checkbox"
                  checked={includeBranchingPaths}
                  onChange={(e) => setIncludeBranchingPaths(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
              </label>

              {includeBranchingPaths && (
                <div className="mt-3 space-y-2">
                  {branchingPaths.map((path, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="shrink-0 rounded-md bg-white px-2 py-1 font-mono text-[11px] font-bold text-violet-700 ring-1 ring-violet-200">
                        Path {String.fromCharCode(65 + idx)}
                      </span>
                      <input
                        type="text"
                        value={path}
                        onChange={(e) =>
                          setBranchingPaths((prev) =>
                            prev.map((p, i) => (i === idx ? e.target.value : p))
                          )
                        }
                        className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-slate-800"
                      />
                      {branchingPaths.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setBranchingPaths((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {branchingPaths.length < 4 && (
                    <button
                      type="button"
                      onClick={() =>
                        setBranchingPaths((prev) => [
                          ...prev,
                          `Secret Ending — Alternate Fate #${prev.length + 1}`,
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50"
                    >
                      <Plus className="h-3 w-3" /> Add Another Path / Ending
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Custom &ldquo;What-If&rdquo; Twist / Divergence (Optional)
              </span>
              <input
                type="text"
                value={customDivergence}
                onChange={(e) => setCustomDivergence(e.target.value)}
                placeholder="e.g., What if Ren rejected the 5th Authority?"
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                {scope === 'single-chapter'
                  ? 'Chapter Focus / Key Beats (Optional)'
                  : 'Overall Arc / Ending Notes (Optional)'}
              </span>
              <input
                type="text"
                value={chapterGoal}
                onChange={(e) => setChapterGoal(e.target.value)}
                placeholder="e.g., Build to the Skyport tournament & reveal the traitor"
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          {/* Multi-Part Continuity Bridge Input */}
          {promptQueue.length > 1 && (
            <label className="block rounded-2xl border border-sky-200/80 bg-sky-50/40 p-3.5">
              <span className="text-[11px] font-bold text-sky-900">
                Continuity Handoff Bridge (Optional — paste the previous part&rsquo;s [CONTINUITY
                HANDOFF] summary before copying the next prompt in a fresh chat)
              </span>
              <textarea
                rows={2}
                value={continuityBridge}
                onChange={(e) => setContinuityBridge(e.target.value)}
                placeholder="Paste the AI's [CONTINUITY HANDOFF] paragraph from the end of Part 1 / Volume 1 here so the next prompt inherits every plot twist seamlessly..."
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-sky-400 focus:outline-none"
              />
            </label>
          )}

          {/* Prompt Output / Multi-Volume Prompt Queue */}
          <div className="space-y-2.5 border-t border-stone-100 pt-4">
            {promptQueue.length > 1 && (
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  Auto-Split Prompt Queue ({promptQueue.length} Context-Safe Prompts)
                </span>
                <span className="text-[11px] text-slate-500">
                  Prevents chat output truncation!
                </span>
              </div>
            )}

            <div className="space-y-2">
              {promptQueue.map((part) => {
                const isCopied = copiedPartIdx === part.partIndex;
                const isDone = Boolean(completedParts[part.partIndex]);
                const isPreviewOpen = previewPartIdx === part.partIndex;

                return (
                  <div
                    key={part.partIndex}
                    className={`rounded-2xl border p-3 transition ${
                      isDone
                        ? 'border-emerald-200 bg-emerald-50/30'
                        : 'border-stone-200 bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            {promptQueue.length > 1
                              ? `Prompt ${part.partIndex}/${part.totalParts}`
                              : 'Ready'}
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            {part.volumeLabel}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            ({part.chapterRangeLabel} · ~{part.estOutputWords.toLocaleString()} words)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewPartIdx(isPreviewOpen ? null : part.partIndex)
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-stone-50"
                        >
                          {isPreviewOpen ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                          Preview
                        </button>

                        <button
                          type="button"
                          onClick={() => void copyPromptPart(part.partIndex, part.prompt)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition ${
                            isCopied
                              ? 'bg-emerald-600'
                              : 'bg-indigo-600 hover:bg-indigo-700'
                          }`}
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {isCopied
                            ? 'Copied!'
                            : promptQueue.length > 1
                            ? `Copy Prompt ${part.partIndex}`
                            : 'Copy Book Prompt'}
                        </button>
                      </div>
                    </div>

                    {isPreviewOpen && (
                      <pre className="mt-3 max-h-72 overflow-auto break-words whitespace-pre-wrap rounded-xl border border-stone-200 bg-white p-3.5 font-mono text-[11px] leading-relaxed text-slate-800">
                        {part.prompt}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Multi-Format Instant Book Exporter */}
        <section className="flex min-w-0 flex-col justify-between space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <BookDown className="h-4 w-4 text-sky-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Publish &amp; Export Book
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Export an individual Volume or the full Omnibus Series into a real e-book, printable
                PDF, Markdown manuscript, or shareable HTML reader — 100% client-side, \$0 cost.
              </p>
            </div>

            {exportToast && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                {exportToast}
              </div>
            )}

            <div className="space-y-3 rounded-2xl border border-stone-100 bg-[#FAF9F6] p-4">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Book Content Source
                </span>
                <select
                  value={exportSource}
                  onChange={(e) =>
                    setExportSource(e.target.value as ExportBookOptions['source'])
                  }
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="chapters">
                    Written Book Chapters ({chapters.length} saved)
                  </option>
                  <option value="episodes">
                    Episode Archive Chronicle ({episodes.length} episodes)
                  </option>
                  <option value="both">Both Book Chapters + Episode Archive</option>
                </select>
              </label>

              {availableVolumes.length > 1 && exportSource !== 'episodes' && (
                <label className="block">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Volume Selection
                  </span>
                  <select
                    value={volumeFilter}
                    onChange={(e) =>
                      setVolumeFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    <option value="all">
                      All Volumes Combined (Omnibus · {availableVolumes.length} Vols)
                    </option>
                    {availableVolumes.map((v) => (
                      <option key={v} value={v}>
                        Volume {v} Only (
                        {chapters.filter((c) => (c.volumeNumber ?? 1) === v).length} chapters)
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Author Credit (Title Page)
                </span>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={`${story.protagonist.name} / ArcKeeper Studio`}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-slate-800"
                />
              </label>

              <div className="flex flex-col gap-2 pt-1 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={includeCastAppendix}
                    onChange={(e) => setIncludeCastAppendix(e.target.checked)}
                    className="rounded accent-indigo-600"
                  />
                  Include Cast &amp; Protagonist Appendix
                </label>
                <label className="inline-flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={includeCodexAppendix}
                    onChange={(e) => setIncludeCodexAppendix(e.target.checked)}
                    className="rounded accent-indigo-600"
                  />
                  Include World Codex Glossary Appendix
                </label>
              </div>
            </div>

            {/* 4 Format Export Buttons */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  exportBookAsEpub(story, episodes, currentExportOptions);
                  notifyExport('Downloaded .epub e-book!');
                }}
                className="group flex flex-col items-start gap-1 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-left transition hover:bg-indigo-600 hover:text-white"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800 group-hover:text-white">
                  <BookOpenText className="h-4 w-4" />
                  EPUB 3 E-Book
                </span>
                <span className="text-[11px] text-indigo-700/80 group-hover:text-indigo-100">
                  Kindle, Apple Books, Calibre
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  openPrintableBookPdf(story, episodes, currentExportOptions);
                  notifyExport('Opened printable light-novel PDF view.');
                }}
                className="group flex flex-col items-start gap-1 rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-left transition hover:bg-sky-600 hover:text-white"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 group-hover:text-white">
                  <Printer className="h-4 w-4" />
                  Print / Save PDF
                </span>
                <span className="text-[11px] text-sky-700/80 group-hover:text-sky-100">
                  Typeset light-novel layout
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportBookAsHtml(story, episodes, currentExportOptions);
                  notifyExport('Downloaded standalone HTML Web Book!');
                }}
                className="flex flex-col items-start gap-1 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 text-left transition hover:border-indigo-300 hover:bg-white"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <FileCode2 className="h-4 w-4 text-indigo-600" />
                  Web Book (.html)
                </span>
                <span className="text-[11px] text-slate-500">
                  Offline reader with theme toggle
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportBookAsMarkdown(story, episodes, currentExportOptions);
                  notifyExport('Downloaded Markdown manuscript (.md)!');
                }}
                className="flex flex-col items-start gap-1 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 text-left transition hover:border-indigo-300 hover:bg-white"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <FileText className="h-4 w-4 text-sky-600" />
                  Markdown (.md)
                </span>
                <span className="text-[11px] text-slate-500">Obsidian, Notion, GitHub</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-[11px] leading-relaxed text-indigo-900">
            <strong className="inline-flex items-center gap-1 font-semibold">
              <Sparkles className="h-3 w-3" /> MCP Live Series Drafting:
            </strong>{' '}
            In Claude Pro or Gemini connected to ArcKeeper MCP, ask for a whole finished book or
            multi-volume series with multiple paths — it calls{' '}
            <code className="rounded bg-white px-1 py-0.5 font-mono">prepare_book_adaptation</code>{' '}
            &amp; <code className="rounded bg-white px-1 py-0.5 font-mono">save_book_chapter</code>{' '}
            per volume/chapter directly into Firestore!
          </div>
        </section>
      </div>

      {/* Bottom Section: Saved Book Chapters Manuscript */}
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Book Manuscript Shelf ({chapters.length} Chapters
              {availableVolumes.length > 1 ? ` · ${availableVolumes.length} Volumes` : ''})
            </h2>
            <p className="text-xs text-slate-500">
              {totalBookWords.toLocaleString()} total words drafted · Paste a single chapter OR a
              multi-chapter whole-book reply (auto-splits on <code className="font-mono">## Chapter</code>{' '}
              &amp; <code className="font-mono">## Path</code> headings!).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddChapter((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            {showAddChapter ? 'Cancel' : 'Paste / Bulk Import Chapters'}
          </button>
        </div>

        {importNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
            {importNotice}
          </div>
        )}

        {/* Add / Smart Bulk Import Chapter Form */}
        {showAddChapter && (
          <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/30 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Target Volume #</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={importVolumeNumber}
                  onChange={(e) => setImportVolumeNumber(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 font-mono text-xs font-bold text-slate-900"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-semibold text-slate-600">
                  Chapter Title (Optional — auto-detected when pasting multiple `## Chapter`
                  headings!)
                </span>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Leave blank for multi-chapter paste, or type a single chapter title..."
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-indigo-400 focus:outline-none"
                />
              </label>
            </div>
            <textarea
              rows={9}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              placeholder={
                'Paste one chapter OR an entire multi-chapter reply from Gemini/Claude!\n\nExample:\n## Chapter 1: The White Interval\n...\n\n## Chapter 2: Skyport Valen\n...\n\n## Path B: Throne of Absolute Causality\n...'
              }
              className="w-full rounded-xl border border-stone-200 bg-white p-3.5 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:outline-none sm:text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Automatically strips trailing <code className="font-mono">[CONTINUITY HANDOFF]</code>{' '}
                footers and splits multiple chapters/routes!
              </span>
              <button
                type="button"
                disabled={!draftContent.trim()}
                onClick={savePastedChapters}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                Import &amp; Save to Volume {importVolumeNumber}
              </button>
            </div>
          </div>
        )}

        {/* Saved Chapters List */}
        {chapters.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-[#FAF9F6] p-8 text-center text-sm text-slate-500 sm:p-10">
            No written book chapters saved yet. Pick a Scope (Single Chapter, Whole Finished Book,
            or Multi-Volume Series), copy a prompt for Gemini/Claude, click{' '}
            <strong>Paste / Bulk Import Chapters</strong>, or export your{' '}
            <strong>Episode Archive Chronicle</strong> directly!
          </div>
        ) : (
          <div className="space-y-4">
            {chapters.map((ch) => {
              const wordCount = ch.content.trim() ? ch.content.trim().split(/\s+/).length : 0;
              return (
                <article
                  key={ch.id}
                  className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:gap-2">
                      {(ch.volumeNumber ?? 1) > 1 || availableVolumes.length > 1 ? (
                        <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          Vol. {ch.volumeNumber ?? 1}
                        </span>
                      ) : null}
                      <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        {ch.routeLabel ? ch.routeLabel : `Ch. ${ch.chapterNumber}`}
                      </span>
                      <input
                        type="text"
                        value={ch.title}
                        onChange={(e) => updateChapter(ch.id, { title: e.target.value })}
                        className="min-w-[140px] flex-1 rounded-lg bg-transparent px-1 font-display text-sm font-bold text-slate-900 focus:bg-white focus:outline-none"
                      />
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
                        {formatBookChapterBadge(ch)}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {wordCount.toLocaleString()} words
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteChapter(ch.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {ch.divergenceNote && (
                    <div className="mt-1.5 text-[11px] font-medium text-sky-700">
                      Divergence / Focus: {ch.divergenceNote}
                    </div>
                  )}

                  <textarea
                    rows={7}
                    value={ch.content}
                    onChange={(e) => updateChapter(ch.id, { content: e.target.value })}
                    className="mt-2.5 w-full rounded-xl border border-stone-200 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:outline-none"
                  />
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
