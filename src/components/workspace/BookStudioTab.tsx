import {
  AlertTriangle,
  BookCopy,
  BookDown,
  BookOpenText,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCode2,
  FileText,
  Gamepad2,
  GitBranch,
  Headphones,
  Image,
  ImagePlus,
  Layers,
  Palette,
  PlugZap,
  Plus,
  Printer,
  ShieldCheck,
  Sparkles,
  SpellCheck2,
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
import { exportPlayableCyoaHtml } from '../../engine/cyoaExporter';
import { buildMcpBookCommandPrompt } from '../../engine/mcpPromptGenerator';
import { estimateTokens } from '../../engine/promptCompiler';
import {
  analyzeChapterProse,
  autoPolishTypography,
  compileChapterProofreadPrompt,
  EDITORIAL_PASS_MODES,
  type EditorialPassMode,
} from '../../engine/proofreader';
import type { MediaAsset } from '../../storage/mediaVault';
import type {
  BookChapter,
  BookFormat,
  EpisodeRecord,
  PlotDirection,
  Story,
} from '../../types/story';
import { BookReaderModal } from '../modals/BookReaderModal';
import { ContinuityAuditModal } from '../modals/ContinuityAuditModal';
import { CoverDesignerModal } from '../modals/CoverDesignerModal';
import { MangaStudioPanel } from './MangaStudioPanel';

interface BookStudioTabProps {
  story: Story;
  episodes: EpisodeRecord[];
  chapters: BookChapter[];
  mediaAssets?: MediaAsset[];
  resolveMediaSrc?: (ref?: string | null) => string | null;
  onUploadCover?: (file: File) => Promise<void>;
  onSaveDesignedCover?: (dataUrl: string) => Promise<void>;
  onRemoveCover?: () => Promise<void>;
  onUploadChapterIllustration?: (chapter: BookChapter, file: File) => Promise<void>;
  onRemoveChapterIllustration?: (chapter: BookChapter) => Promise<void>;
  onSaveChapter: (chapter: BookChapter) => Promise<void>;
  onDeleteChapter: (chapterId: string) => Promise<void>;
}

export function BookStudioTab({
  story,
  episodes,
  chapters,
  mediaAssets = [],
  resolveMediaSrc,
  onUploadCover,
  onSaveDesignedCover,
  onRemoveCover,
  onUploadChapterIllustration,
  onRemoveChapterIllustration,
  onSaveChapter,
  onDeleteChapter,
}: BookStudioTabProps) {
  const [studioMode, setStudioMode] = useState<'prose' | 'manga'>('prose');
  const [showCoverDesigner, setShowCoverDesigner] = useState(false);
  const [showContinuityAudit, setShowContinuityAudit] = useState(false);
  const [readerInitialChapterId, setReaderInitialChapterId] = useState<string | null | undefined>(
    undefined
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

  // Per-chapter Editorial & Proofreader Inspector state
  const [proofreadChapterId, setProofreadChapterId] = useState<string | null>(null);
  const [editorialPassMode, setEditorialPassMode] = useState<EditorialPassMode>(
    'pro-polish-imagination'
  );
  const [copiedEditorChId, setCopiedEditorChId] = useState<string | null>(null);

  // Prompt queue UI state
  const [copiedPartIdx, setCopiedPartIdx] = useState<number | null>(null);
  const [completedParts, setCompletedParts] = useState<Record<number, boolean>>({});
  const [previewPartIdx, setPreviewPartIdx] = useState<number | null>(null);
  const [copiedMcpBook, setCopiedMcpBook] = useState(false);
  const [showMcpBookPreview, setShowMcpBookPreview] = useState(false);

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
        existingChaptersOverride: chapters,
        editorialQualityPass: true,
      }),
    [
      story,
      episodes,
      chapters,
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

  // Live estimated book length & standard book page math
  const plannedBookEstimate = useMemo(() => {
    const vols = scope === 'multi-volume' ? totalVolumes : 1;
    const chTotal = scope === 'single-chapter' ? 1 : vols * chaptersPerVolume;
    const totalWords = chTotal * wordsPerChapter;
    const lnPages = Math.max(1, Math.round(totalWords / 240));
    const novelPages = Math.max(1, Math.round(totalWords / 280));
    return { chTotal, totalWords, lnPages, novelPages };
  }, [scope, totalVolumes, chaptersPerVolume, wordsPerChapter]);

  const firstPartTokens = useMemo(
    () => estimateTokens(promptQueue[0]?.prompt ?? ''),
    [promptQueue]
  );

  const mcpBookPrompt = useMemo(
    () =>
      buildMcpBookCommandPrompt(story, {
        scope,
        format,
        plotDirection,
        chapterNumber: chapterNum,
        totalVolumes,
        chaptersPerVolume,
        wordsPerChapter,
        includeBranchingPaths,
        branchingPaths,
        spotlightCharacter,
        customDivergence,
        chapterGoal,
      }),
    [
      story,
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
    ]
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
    chaptersOverride: chapters,
  };

  const savePastedChapters = async () => {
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

    for (const ch of parsed) {
      await onSaveChapter(ch);
    }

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

  const updateChapter = (ch: BookChapter, patch: Partial<BookChapter>) => {
    void onSaveChapter({ ...ch, ...patch, updatedAt: new Date().toISOString() });
  };

  const deleteChapter = (id: string) => {
    void onDeleteChapter(id);
  };

  return (
    <div className="space-y-6">
      {/* Studio Mode Switcher: Novel/Script Studio vs. Illustrated Manga Mini-Volume Studio */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-2xs">
        <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto">
          <button
            type="button"
            onClick={() => setStudioMode('prose')}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              studioMode === 'prose'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-stone-100'
            }`}
          >
            <BookOpenText className="h-4 w-4 shrink-0" />
            <span>Books, Novels &amp; Scripts</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('manga')}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              studioMode === 'manga'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:bg-stone-100'
            }`}
          >
            <Image className="h-4 w-4 shrink-0" />
            <span>Illustrated Manga Studio (.CBZ / PDF)</span>
          </button>
        </div>

        <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">
          Unlimited Cloud Chapters · \$0 Client-Side Export
        </span>
      </div>

      {studioMode === 'manga' ? (
        <MangaStudioPanel story={story} episodes={episodes} mediaAssets={mediaAssets} />
      ) : (
        <>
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
                      Total Volumes (2–12)
                    </span>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={totalVolumes}
                      onChange={(e) =>
                        setTotalVolumes(Math.max(2, Math.min(12, Number(e.target.value) || 2)))
                      }
                      className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs font-bold text-slate-800"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Chapters {scope === 'multi-volume' ? '/ Volume' : 'in Book'} (1–60)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={chaptersPerVolume}
                    onChange={(e) =>
                      setChaptersPerVolume(Math.max(1, Math.min(60, Number(e.target.value) || 1)))
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs font-bold text-slate-800"
                  />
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

          {/* Live Estimated Book Page Count Bar + Editorial Quality Standard Toggle */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3.5 py-2 text-xs text-indigo-900">
              <span className="font-semibold">
                Estimated Length: ~{plannedBookEstimate.totalWords.toLocaleString()} words (
                {plannedBookEstimate.chTotal} chapter{plannedBookEstimate.chTotal > 1 ? 's' : ''})
              </span>
              <span className="font-mono text-[11px] font-bold text-indigo-700">
                ≈ {plannedBookEstimate.lnPages} Light-Novel pages · ≈{' '}
                {plannedBookEstimate.novelPages} Paperback pages
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-3.5 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                <SpellCheck2 className="h-4 w-4 shrink-0 text-emerald-600" />
                Pro Proofreading &amp; Imaginative Craft Standard Active Across All Formats
              </span>
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Always On
              </span>
            </div>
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

          {/* 1-Click Compact MCP Action Prompt (For Claude / Gemini connected to ArcKeeper MCP) */}
          <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/45 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <PlugZap className="h-3.5 w-3.5 text-emerald-600" />
                  Connected to ArcKeeper MCP? Use Compact Action Prompt
                </div>
                <p className="mt-0.5 text-[11px] text-emerald-800/80">
                  Tells Claude/Gemini to call <code className="font-mono">prepare_book_adaptation</code>{' '}
                  &amp; auto-save every chapter via <code className="font-mono">save_book_chapter</code>!
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowMcpBookPreview((v) => !v)}
                  className="rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  {showMcpBookPreview ? 'Hide' : 'Preview'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(mcpBookPrompt);
                    setCopiedMcpBook(true);
                    window.setTimeout(() => setCopiedMcpBook(false), 2200);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-700"
                >
                  {copiedMcpBook ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedMcpBook ? 'Copied MCP Command!' : 'Copy MCP Book Command'}
                </button>
              </div>
            </div>
            {showMcpBookPreview && (
              <pre className="mt-2.5 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl border border-emerald-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                {mcpBookPrompt}
              </pre>
            )}
          </div>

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

              {/* Embedded Book Cover Art Picker */}
              {onUploadCover && (() => {
                const coverSrc = resolveMediaSrc?.(story.blueprint.coverImageUrl) ?? null;
                return (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {coverSrc ? (
                        <img
                          src={coverSrc}
                          alt="Book Cover"
                          className="h-14 w-10 shrink-0 rounded-lg border border-stone-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-stone-300 bg-[#FAF9F6] text-slate-400">
                          <Image className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800">
                          Book Cover Art {coverSrc ? '✓' : '(Optional)'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Auto-embeds into .EPUB, Web Book &amp; PDF
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {onSaveDesignedCover && (
                        <button
                          type="button"
                          onClick={() => setShowCoverDesigner(true)}
                          className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-600 to-sky-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:from-indigo-700 hover:to-sky-700"
                        >
                          <Palette className="h-3 w-3" />
                          Design Cover
                        </button>
                      )}
                      <label className="cursor-pointer rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100">
                        {coverSrc ? 'Change' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void onUploadCover(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {coverSrc && onRemoveCover && (
                        <button
                          type="button"
                          onClick={() => void onRemoveCover()}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Remove cover"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 4 Format Export Buttons */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={async () => {
                  await exportBookAsEpub(story, episodes, currentExportOptions);
                  notifyExport('Downloaded .epub e-book with embedded art!');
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
                onClick={async () => {
                  await openPrintableBookPdf(story, episodes, currentExportOptions);
                  notifyExport('Opened printable illustrated light-novel PDF view.');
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
                onClick={async () => {
                  await exportBookAsHtml(story, episodes, currentExportOptions);
                  notifyExport('Downloaded standalone illustrated HTML Web Book!');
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

              <button
                type="button"
                onClick={async () => {
                  const res = await exportPlayableCyoaHtml(story, chapters, episodes);
                  notifyExport(
                    `Downloaded Playable CYOA Game (${res.nodeCount} nodes · ${res.endingCount} ending${res.endingCount === 1 ? '' : 's'})!`
                  );
                }}
                className="group col-span-full flex items-center justify-between gap-2 rounded-2xl border border-violet-200 bg-violet-50/70 p-3.5 text-left transition hover:bg-violet-600 hover:text-white"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-900 group-hover:text-white">
                    <Gamepad2 className="h-4 w-4" />
                    Playable CYOA Web Game (.html)
                  </span>
                  <div className="mt-0.5 text-[11px] text-violet-700/85 group-hover:text-violet-100">
                    Clickable choices, built-in d20 dice, HP/inventory &amp; unlockable endings
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-bold text-violet-700 group-hover:bg-white/20 group-hover:text-white">
                  Shareable
                </span>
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
          <div className="flex flex-wrap items-center gap-2">
            {chapters.length > 0 && (
              <button
                type="button"
                onClick={() => setShowContinuityAudit(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Continuity Audit
              </button>
            )}
            <button
              type="button"
              onClick={() => setReaderInitialChapterId(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Headphones className="h-3.5 w-3.5" />
              Cozy Reader &amp; Audiobook
            </button>
            <button
              type="button"
              onClick={() => setShowAddChapter((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddChapter ? 'Cancel' : 'Paste / Bulk Import Chapters'}
            </button>
          </div>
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
                onClick={() => void savePastedChapters()}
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
              const isInspecting = proofreadChapterId === ch.id;
              const report = isInspecting ? analyzeChapterProse(ch.content) : null;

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
                        onChange={(e) => updateChapter(ch, { title: e.target.value })}
                        className="min-w-[140px] flex-1 rounded-lg bg-transparent px-1 font-display text-sm font-bold text-slate-900 focus:bg-white focus:outline-none"
                      />
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
                        {formatBookChapterBadge(ch)}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {wordCount.toLocaleString()} words
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReaderInitialChapterId(ch.id)}
                        title="Open this chapter in Cozy Reader & Audiobook Mode"
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
                      >
                        <Headphones className="h-3.5 w-3.5" />
                        Read / Listen
                      </button>
                      {onUploadChapterIllustration && (
                        <label
                          title="Attach Light-Novel illustration plate (auto-embeds in EPUB & HTML)"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>{ch.illustrationUrl ? 'Change Art' : 'Add Art'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void onUploadChapterIllustration(ch, f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => setProofreadChapterId(isInspecting ? null : ch.id)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                          isInspecting
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-stone-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-700'
                        }`}
                      >
                        <SpellCheck2 className="h-3.5 w-3.5" />
                        Proofread &amp; Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteChapter(ch.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const chImg = resolveMediaSrc?.(ch.illustrationUrl);
                    return chImg ? (
                      <div className="mt-2.5 flex flex-col gap-2.5 rounded-xl border border-indigo-100 bg-white p-2.5 sm:flex-row sm:items-center">
                        <img
                          src={chImg}
                          alt={ch.illustrationCaption || ch.title}
                          className="h-24 w-36 shrink-0 rounded-lg border border-stone-200 object-cover"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[10px] font-bold uppercase text-indigo-700">
                            Embedded Chapter Illustration Plate (EPUB / HTML / PDF)
                          </div>
                          <input
                            type="text"
                            value={ch.illustrationCaption ?? ''}
                            onChange={(e) =>
                              updateChapter(ch, { illustrationCaption: e.target.value })
                            }
                            placeholder="Optional caption below illustration..."
                            className="w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs text-slate-700 focus:bg-white focus:outline-none"
                          />
                        </div>
                        {onRemoveChapterIllustration && (
                          <button
                            type="button"
                            onClick={() => void onRemoveChapterIllustration(ch)}
                            className="self-start rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ) : null;
                  })()}

                  {ch.divergenceNote && (
                    <div className="mt-1.5 text-[11px] font-medium text-sky-700">
                      Divergence / Focus: {ch.divergenceNote}
                    </div>
                  )}

                  {/* Editorial & Proofreader Inspector Drawer */}
                  {isInspecting && report && (
                    <div className="mt-3 space-y-3 rounded-2xl border border-emerald-200/80 bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                            {report.pacingLabel}
                          </span>
                          <span className="font-medium text-slate-600">
                            {report.readingMinutes} min read · {report.paragraphs} paragraphs · avg{' '}
                            {report.avgWordsPerSentence} w/sentence · {report.dialoguePct}% dialogue
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const polished = autoPolishTypography(ch.content);
                            updateChapter(ch, { content: polished });
                            setImportNotice(
                              `Auto-polished spacing, em-dashes, and duplicate words in "${ch.title}"!`
                            );
                            window.setTimeout(() => setImportNotice(null), 2600);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <Sparkles className="h-3 w-3" />
                          Auto-Polish Typography
                        </button>
                      </div>

                      {report.issues.length === 0 ? (
                        <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-800">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          Clean bill of health! Zero duplicate words, balanced quotes, and crisp
                          web-novel paragraph sizing.
                        </div>
                      ) : (
                        <ul className="space-y-1.5">
                          {report.issues.map((issue, idx) => (
                            <li
                              key={idx}
                              className={`flex items-start gap-2 rounded-xl px-3 py-1.5 text-xs ${
                                issue.severity === 'warn'
                                  ? 'bg-amber-50 text-amber-900'
                                  : 'bg-sky-50/70 text-slate-700'
                              }`}
                            >
                              <AlertTriangle
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                  issue.severity === 'warn' ? 'text-amber-600' : 'text-sky-600'
                                }`}
                              />
                              <span>
                                <strong>{issue.category}:</strong> {issue.message}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* 1-Click AI Senior Editor & Proofreader Prompt */}
                      <div className="flex flex-col gap-2 border-t border-stone-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-600">
                            AI Editor Pass:
                          </span>
                          <select
                            value={editorialPassMode}
                            onChange={(e) =>
                              setEditorialPassMode(e.target.value as EditorialPassMode)
                            }
                            className="rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold text-slate-800"
                          >
                            {EDITORIAL_PASS_MODES.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const prompt = compileChapterProofreadPrompt(
                              story,
                              ch,
                              editorialPassMode
                            );
                            await navigator.clipboard.writeText(prompt);
                            setCopiedEditorChId(ch.id);
                            window.setTimeout(() => setCopiedEditorChId(null), 2000);
                          }}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition ${
                            copiedEditorChId === ch.id
                              ? 'bg-emerald-600'
                              : 'bg-indigo-600 hover:bg-indigo-700'
                          }`}
                        >
                          {copiedEditorChId === ch.id ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedEditorChId === ch.id
                            ? 'Copied Editor Prompt!'
                            : 'Copy AI Proofreader Prompt'}
                        </button>
                      </div>
                    </div>
                  )}

                  <textarea
                    rows={7}
                    value={ch.content}
                    onChange={(e) => updateChapter(ch, { content: e.target.value })}
                    className="mt-2.5 w-full rounded-xl border border-stone-200 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:outline-none"
                  />
                </article>
              );
            })}
          </div>
        )}
      </section>
        </>
      )}

      {/* Book & Manga Cover Designer Studio Modal */}
      {showCoverDesigner && onSaveDesignedCover && (
        <CoverDesignerModal
          story={story}
          mediaAssets={mediaAssets}
          defaultTemplate={format === 'web-novel' ? 'web-novel' : format === 'epic-novel' ? 'literary' : 'light-novel'}
          defaultVolumeLabel={volumeFilter === 'all' ? 'VOL. 01' : `VOL. 0${volumeFilter}`}
          onSaveCoverDataUrl={onSaveDesignedCover}
          onClose={() => setShowCoverDesigner(false)}
        />
      )}

      {/* Cozy In-App Book Reader & Free Audiobook Modal */}
      {readerInitialChapterId !== undefined && (
        <BookReaderModal
          story={story}
          chapters={chapters}
          episodes={episodes}
          initialChapterId={readerInitialChapterId}
          resolveMediaSrc={resolveMediaSrc}
          onClose={() => setReaderInitialChapterId(undefined)}
        />
      )}

      {/* Cross-Chapter Continuity & Lore Audit Modal */}
      {showContinuityAudit && (
        <ContinuityAuditModal
          story={story}
          chapters={chapters}
          onClose={() => setShowContinuityAudit(false)}
        />
      )}
    </div>
  );
}
