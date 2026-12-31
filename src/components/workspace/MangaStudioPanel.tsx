import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileArchive,
  FileCode2,
  ImagePlus,
  Palette,
  PlugZap,
  Printer,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { PLOT_DIRECTIONS } from '../../engine/bookStudio';
import {
  compileMangaMiniVolumeQueue,
  exportMangaAsCbz,
  exportMangaAsHtmlReader,
  openPrintableMangaPdf,
  type MangaArtFinish,
  type MangaReadingDirection,
  type MangaUploadedPage,
} from '../../engine/mangaStudio';
import { buildMcpMangaCommandPrompt } from '../../engine/mcpPromptGenerator';
import { dataUrlToBinary, type MediaAsset } from '../../storage/mediaVault';
import { createId, type EpisodeRecord, type PlotDirection, type Story } from '../../types/story';
import { CoverDesignerModal } from '../modals/CoverDesignerModal';

interface MangaStudioPanelProps {
  story: Story;
  episodes: EpisodeRecord[];
  mediaAssets?: MediaAsset[];
}

export function MangaStudioPanel({
  story,
  episodes,
  mediaAssets = [],
}: MangaStudioPanelProps) {
  const [volumeNumber, setVolumeNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(10);
  const [batchSize, setBatchSize] = useState<2 | 3>(3);
  const [artFinish, setArtFinish] = useState<MangaArtFinish>('full-color');
  const [readingDirection, setReadingDirection] = useState<MangaReadingDirection>('rtl');
  const [plotDirection, setPlotDirection] = useState<PlotDirection>('canon-faithful');
  const [spotlightCharacter, setSpotlightCharacter] = useState('');
  const [customDivergence, setCustomDivergence] = useState('');
  const [volumeFocus, setVolumeFocus] = useState('');

  const [copiedTurn, setCopiedTurn] = useState<number | null>(null);
  const [doneTurns, setDoneTurns] = useState<Record<number, boolean>>({});
  const [previewTurn, setPreviewTurn] = useState<number | null>(null);
  const [copiedMcpManga, setCopiedMcpManga] = useState(false);
  const [showMcpMangaPreview, setShowMcpMangaPreview] = useState(false);

  // Local browser-only page images ($0 cloud storage cost!)
  const [pages, setPages] = useState<MangaUploadedPage[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [showCoverDesigner, setShowCoverDesigner] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const turns = useMemo(
    () =>
      compileMangaMiniVolumeQueue(story, episodes, {
        volumeNumber,
        totalPages,
        batchSize,
        artFinish,
        readingDirection,
        plotDirection,
        spotlightCharacter,
        customDivergence,
        volumeFocus,
      }),
    [
      story,
      episodes,
      volumeNumber,
      totalPages,
      batchSize,
      artFinish,
      readingDirection,
      plotDirection,
      spotlightCharacter,
      customDivergence,
      volumeFocus,
    ]
  );

  const mcpMangaPrompt = useMemo(
    () =>
      buildMcpMangaCommandPrompt(story, {
        volumeNumber,
        totalPages,
        batchSize,
        artFinish,
        readingDirection,
        plotDirection,
        spotlightCharacter,
        customDivergence,
        volumeFocus,
      }),
    [
      story,
      volumeNumber,
      totalPages,
      batchSize,
      artFinish,
      readingDirection,
      plotDirection,
      spotlightCharacter,
      customDivergence,
      volumeFocus,
    ]
  );

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const copyTurnPrompt = async (turnIndex: number, prompt: string) => {
    await navigator.clipboard.writeText(prompt);
    setCopiedTurn(turnIndex);
    setDoneTurns((prev) => ({ ...prev, [turnIndex]: true }));
    window.setTimeout(() => setCopiedTurn(null), 2000);
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).sort((a, b) => a.name.localeCompare(b.name));
    const added: MangaUploadedPage[] = [];

    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      const isCoverHint =
        pages.length === 0 &&
        added.length === 0 &&
        (file.name.toLowerCase().includes('cover') || files.length > 1);
      added.push({
        id: createId('pg'),
        name: file.name,
        isCover: isCoverHint,
        dataUrl,
        mimeType: file.type || 'image/png',
        bytes,
      });
    }

    if (added.length > 0) {
      setPages((prev) => [...prev, ...added]);
      notify(`Loaded ${added.length} manga page image${added.length > 1 ? 's' : ''} locally!`);
    }
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const toggleCover = (id: string) => {
    setPages((prev) =>
      prev.map((p) => ({
        ...p,
        isCover: p.id === id ? !p.isCover : false,
      }))
    );
  };

  const removePage = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
      {/* Left: Gemini Illustrated Manga Batch Prompt Pipeline (7 cols) */}
      <section className="min-w-0 space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Illustrated Manga Mini-Volume Pipeline (Gemini Ready)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Turn 1 locks your storyboard, Character Reference Sheet, and Cover — then Turns
              2–{turns.length} generate 2–3 crisp illustrated pages per batch with zero face or
              outfit drift.
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-700">
            {totalPages} pages · {turns.length} turns
          </span>
        </div>

        {/* Manga Parameters */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Volume #</span>
            <input
              type="number"
              min={1}
              max={50}
              value={volumeNumber}
              onChange={(e) => setVolumeNumber(Math.max(1, Number(e.target.value) || 1))}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs font-bold text-slate-800"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Pages in Volume</span>
            <select
              value={totalPages}
              onChange={(e) => setTotalPages(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-bold text-slate-800"
            >
              <option value={6}>6 Pages (Quick Short)</option>
              <option value={10}>10 Pages (Sweet Spot)</option>
              <option value={12}>12 Pages (Mini-Volume)</option>
              <option value={16}>16 Pages (Full Chapter)</option>
              <option value={20}>20 Pages (Magazine Ep.)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Pages / Batch</span>
            <select
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value) as 2 | 3)}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-bold text-slate-800"
            >
              <option value={2}>2 pages / turn (Max consistency)</option>
              <option value={3}>3 pages / turn (Faster)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Reading Flow</span>
            <select
              value={readingDirection}
              onChange={(e) => setReadingDirection(e.target.value as MangaReadingDirection)}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="rtl">Right-to-Left (Manga)</option>
              <option value="ltr">Left-to-Right (Comic)</option>
            </select>
          </label>
        </div>

        {/* Art Finish + Plot Direction */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Art Finish</span>
            <select
              value={artFinish}
              onChange={(e) => setArtFinish(e.target.value as MangaArtFinish)}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <option value="full-color">Full-Color Anime Manga</option>
              <option value="bw-screentone">Black-and-White Screentone Manga</option>
              <option value="vertical-webtoon">Full-Color Vertical Webtoon</option>
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Plot Direction</span>
            <select
              value={plotDirection}
              onChange={(e) => setPlotDirection(e.target.value as PlotDirection)}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              {PLOT_DIRECTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Spotlight Character</span>
            <input
              type="text"
              value={spotlightCharacter}
              onChange={(e) => setSpotlightCharacter(e.target.value)}
              placeholder="Optional lead..."
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">What-If Twist</span>
            <input
              type="text"
              value={customDivergence}
              onChange={(e) => setCustomDivergence(e.target.value)}
              placeholder="Optional divergence..."
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-slate-600">Volume Focus</span>
            <input
              type="text"
              value={volumeFocus}
              onChange={(e) => setVolumeFocus(e.target.value)}
              placeholder="e.g., Skyport Awakening"
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
            />
          </label>
        </div>

        {/* 1-Click Compact MCP Manga Command */}
        <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/45 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <PlugZap className="h-3.5 w-3.5 text-emerald-600" />
                Using ArcKeeper MCP? Copy 1-Click Manga Command
              </div>
              <p className="mt-0.5 text-[11px] text-emerald-800/80">
                Invokes <code className="font-mono">prepare_manga_volume</code> with your exact
                settings for Vol. {volumeNumber} ({totalPages} pages).
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowMcpMangaPreview((v) => !v)}
                className="rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                {showMcpMangaPreview ? 'Hide' : 'Preview'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(mcpMangaPrompt);
                  setCopiedMcpManga(true);
                  window.setTimeout(() => setCopiedMcpManga(false), 2200);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {copiedMcpManga ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedMcpManga ? 'Copied!' : 'Copy MCP Command'}
              </button>
            </div>
          </div>
          {showMcpMangaPreview && (
            <pre className="mt-2.5 max-h-52 overflow-auto whitespace-pre-wrap rounded-xl border border-emerald-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800">
              {mcpMangaPrompt}
            </pre>
          )}
        </div>

        {/* Turn-by-Turn Batch Queue */}
        <div className="space-y-2 border-t border-stone-100 pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">
              Turn-by-Turn Illustrated Manga Queue ({turns.length} Turns)
            </span>
            <span className="text-[11px] text-slate-500">Run in order inside one Gemini chat</span>
          </div>

          {turns.map((t) => {
            const isCopied = copiedTurn === t.turnIndex;
            const isDone = Boolean(doneTurns[t.turnIndex]);
            const isOpen = previewTurn === t.turnIndex;

            return (
              <div
                key={t.turnIndex}
                className={`rounded-2xl border p-3 transition ${
                  isDone
                    ? 'border-emerald-200 bg-emerald-50/30'
                    : 'border-stone-200 bg-[#FAF9F6]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold text-white ${
                          t.turnIndex === 1 ? 'bg-indigo-600' : 'bg-sky-600'
                        }`}
                      >
                        Turn {t.turnIndex}/{t.totalTurns}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{t.label}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewTurn(isOpen ? null : t.turnIndex)}
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-stone-50"
                    >
                      {isOpen ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyTurnPrompt(t.turnIndex, t.prompt)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition ${
                        isCopied ? 'bg-emerald-600' : 'bg-indigo-600 hover:bg-indigo-700'
                      }`}
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {isCopied ? 'Copied!' : `Copy Turn ${t.turnIndex}`}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <pre className="mt-3 max-h-64 overflow-auto break-words whitespace-pre-wrap rounded-xl border border-stone-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-800">
                    {t.prompt}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Right: 100% Client-Side Manga Page Assembler & Exporter (5 cols) */}
      <section className="flex min-w-0 flex-col justify-between space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6 lg:col-span-5">
        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-sky-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Manga Volume Assembler ({pages.length} Images)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Drop your downloaded Gemini Cover &amp; Manga pages here — stays 100% in your browser
              (\$0 cloud storage) and compiles into `.cbz`, Manga PDF, or an Interactive Reader.
            </p>
          </div>

          {toast && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              {toast}
            </div>
          )}

          {/* Upload Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFilesSelected(e.dataTransfer.files);
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/30 p-5 text-center transition hover:border-indigo-400"
          >
            <ImagePlus className="h-7 w-7 text-indigo-500" />
            <p className="mt-2 text-xs font-semibold text-slate-800">
              Drop Cover &amp; Manga Page Images Here
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              PNG, JPG, or WebP · Reorder pages below before exporting
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Select Images
              </button>
              <button
                type="button"
                onClick={() => setShowCoverDesigner(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                <Palette className="h-3.5 w-3.5" />
                Design Manga Cover
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>

          {/* Page Thumbnail Reorder List */}
          {pages.length > 0 && (
            <div className="max-h-72 space-y-2 overflow-auto pr-1">
              {pages.map((pg, idx) => (
                <div
                  key={pg.id}
                  className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-[#FAF9F6] p-2"
                >
                  <img
                    src={pg.dataUrl}
                    alt={pg.name}
                    className="h-14 w-11 shrink-0 rounded-lg border border-stone-200 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          pg.isCover
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {pg.isCover ? 'COVER' : `Pg ${idx + 1}`}
                      </span>
                      <span className="truncate text-xs font-medium text-slate-700">{pg.name}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleCover(pg.id)}
                      title="Mark as Volume Cover"
                      className={`rounded-lg p-1 ${
                        pg.isCover
                          ? 'bg-amber-100 text-amber-700'
                          : 'text-slate-400 hover:bg-stone-200'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePage(idx, -1)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-stone-200 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pages.length - 1}
                      onClick={() => movePage(idx, 1)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-stone-200 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePage(pg.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Export Buttons */}
          <div className="grid gap-2 sm:grid-cols-1">
            <button
              type="button"
              disabled={pages.length === 0}
              onClick={() => {
                exportMangaAsCbz(story, pages, { volumeNumber, readingDirection });
                notify('Downloaded .cbz manga archive!');
              }}
              className="flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-left transition hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 group"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-800 group-hover:text-white">
                  <FileArchive className="h-4 w-4" />
                  Export .CBZ Manga Archive
                </div>
                <div className="text-[11px] text-indigo-700/80 group-hover:text-indigo-100">
                  Opens in Mihon, Panels, Calibre &amp; YACReader (includes ComicInfo.xml)
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={pages.length === 0}
              onClick={() => {
                openPrintableMangaPdf(story, pages, { volumeNumber, readingDirection });
                notify('Opened full-bleed printable Manga PDF view.');
              }}
              className="flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-left transition hover:bg-sky-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 group"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800 group-hover:text-white">
                  <Printer className="h-4 w-4" />
                  Print / Save Full-Bleed Manga PDF
                </div>
                <div className="text-[11px] text-sky-700/80 group-hover:text-sky-100">
                  1 crisp full-page manga sheet per PDF page
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={pages.length === 0}
              onClick={() => {
                exportMangaAsHtmlReader(story, pages, { volumeNumber, readingDirection });
                notify('Downloaded standalone Interactive Manga Reader (.html)!');
              }}
              className="flex items-center justify-between rounded-2xl border border-stone-200 bg-[#FAF9F6] px-4 py-3 text-left transition hover:border-indigo-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <FileCode2 className="h-4 w-4 text-indigo-600" />
                  Export Interactive Manga Reader (.html)
                </div>
                <div className="text-[11px] text-slate-500">
                  Offline web manga reader with keyboard arrows, RTL/LTR &amp; 2-page spread
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {showCoverDesigner && (
        <CoverDesignerModal
          story={story}
          mediaAssets={mediaAssets}
          defaultTemplate="manga"
          defaultVolumeLabel={`VOL. ${String(volumeNumber).padStart(2, '0')}`}
          primaryActionLabel="Add as Manga Volume Cover"
          onSaveCoverDataUrl={async (dataUrl) => {
            const bin = dataUrlToBinary(dataUrl);
            if (!bin) return;
            const coverPage: MangaUploadedPage = {
              id: createId('pg'),
              name: `vol${volumeNumber}-designed-cover.${bin.ext}`,
              isCover: true,
              dataUrl,
              mimeType: bin.mimeType,
              bytes: bin.bytes,
            };
            setPages((prev) => [
              coverPage,
              ...prev.map((p) => ({ ...p, isCover: false })),
            ]);
            notify(`Added designed Manga Volume ${volumeNumber} Cover!`);
          }}
          onClose={() => setShowCoverDesigner(false)}
        />
      )}
    </div>
  );
}
