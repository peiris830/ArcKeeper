import {
  Check,
  Download,
  ImagePlus,
  Layers,
  Palette,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MediaAsset } from '../../storage/mediaVault';
import type { Story } from '../../types/story';

type CoverTemplate = 'light-novel' | 'manga' | 'web-novel' | 'literary';
type FontMood = 'display' | 'serif' | 'bold';
type TextPosition = 'top' | 'center' | 'bottom';

interface BackdropPreset {
  id: string;
  label: string;
  stops: [string, string, string];
  textColor: string;
}

const BACKDROP_PRESETS: BackdropPreset[] = [
  {
    id: 'astral-midnight',
    label: 'Astral Midnight',
    stops: ['#0f172a', '#1e1b4b', '#312e81'],
    textColor: '#f8fafc',
  },
  {
    id: 'alabaster-sky',
    label: 'White Void Gold',
    stops: ['#f8fafc', '#e0f2fe', '#fef3c7'],
    textColor: '#0f172a',
  },
  {
    id: 'sakura-dusk',
    label: 'Sakura Horizon',
    stops: ['#4c1d95', '#be185d', '#fb923c'],
    textColor: '#ffffff',
  },
  {
    id: 'neon-shinjuku',
    label: 'Neon Shinjuku',
    stops: ['#020617', '#0f172a', '#0369a1'],
    textColor: '#f8fafc',
  },
  {
    id: 'emerald-realm',
    label: 'Emerald Sanctuary',
    stops: ['#022c22', '#065f46', '#0d9488'],
    textColor: '#f8fafc',
  },
];

const ACCENT_SWATCHES = [
  { id: 'gold', label: 'Gold', hex: '#f59e0b' },
  { id: 'indigo', label: 'Indigo', hex: '#6366f1' },
  { id: 'rose', label: 'Crimson', hex: '#f43f5e' },
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'ivory', label: 'Ivory', hex: '#f8fafc' },
];

interface CoverDesignerModalProps {
  story: Story;
  mediaAssets: MediaAsset[];
  defaultTemplate?: CoverTemplate;
  defaultVolumeLabel?: string;
  primaryActionLabel?: string;
  onSaveCoverDataUrl: (dataUrl: string) => Promise<void>;
  onClose: () => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function CoverDesignerModal({
  story,
  mediaAssets,
  defaultTemplate = 'light-novel',
  defaultVolumeLabel = 'VOL. 01',
  primaryActionLabel = 'Save as Book / EPUB Cover',
  onSaveCoverDataUrl,
  onClose,
}: CoverDesignerModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [template, setTemplate] = useState<CoverTemplate>(defaultTemplate);
  const [fontMood, setFontMood] = useState<FontMood>('display');
  const [textPos, setTextPos] = useState<TextPosition>(defaultTemplate === 'manga' ? 'top' : 'bottom');
  const [backdropId, setBackdropId] = useState<string>(BACKDROP_PRESETS[0].id);
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [dimStrength, setDimStrength] = useState<number>(38);
  const [accentHex, setAccentHex] = useState<string>(ACCENT_SWATCHES[0].hex);

  const [titleText, setTitleText] = useState(story.blueprint.title);
  const [subtitleText, setSubtitleText] = useState(
    story.blueprint.genre.split('/')[0]?.trim() || 'Light Novel Edition'
  );
  const [volumeBadge, setVolumeBadge] = useState(defaultVolumeLabel);
  const [authorText, setAuthorText] = useState(story.protagonist.name || 'ArcKeeper Author');
  const [imprintText, setImprintText] = useState('ARCKEEPER STUDIO');

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  // Load selected background image cleanly
  useEffect(() => {
    if (!bgImageUrl) {
      setLoadedImg(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setLoadedImg(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedImg(null);
    };
    img.src = bgImageUrl;
    return () => {
      cancelled = true;
    };
  }, [bgImageUrl]);

  // Render high-res 1000x1500 cover onto Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1000;
    const H = 1500;
    const preset = BACKDROP_PRESETS.find((b) => b.id === backdropId) ?? BACKDROP_PRESETS[0];

    // 1. Base Backdrop Gradient
    const grad = ctx.createLinearGradient(0, 0, W * 0.4, H);
    grad.addColorStop(0, preset.stops[0]);
    grad.addColorStop(0.55, preset.stops[1]);
    grad.addColorStop(1, preset.stops[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative starlight / radial glow if no image
    if (!loadedImg) {
      const glow = ctx.createRadialGradient(W * 0.72, H * 0.28, 30, W * 0.72, H * 0.28, 520);
      glow.addColorStop(0, `${accentHex}55`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Uploaded Artwork (Cover Fit)
    if (loadedImg) {
      const scale = Math.max(W / loadedImg.naturalWidth, H / loadedImg.naturalHeight);
      const drawW = loadedImg.naturalWidth * scale;
      const drawH = loadedImg.naturalHeight * scale;
      const dx = (W - drawW) / 2;
      const dy = (H - drawH) / 2;
      ctx.drawImage(loadedImg, dx, dy, drawW, drawH);
    }

    // 3. Dimming & Editorial Scrim for crisp typography legibility
    const dimAlpha = dimStrength / 100;
    if (dimAlpha > 0) {
      ctx.fillStyle = `rgba(9, 13, 28, ${dimAlpha * 0.75})`;
      ctx.fillRect(0, 0, W, H);
    }

    const useLightText = loadedImg ? true : preset.textColor === '#ffffff' || preset.textColor === '#f8fafc';
    const primaryInk = useLightText ? '#ffffff' : '#0f172a';
    const secondaryInk = useLightText ? 'rgba(241, 245, 249, 0.88)' : 'rgba(30, 41, 59, 0.82)';

    // Directional scrim where the title sits
    if (textPos === 'bottom') {
      const scrim = ctx.createLinearGradient(0, H * 0.48, 0, H);
      scrim.addColorStop(0, 'rgba(8, 12, 26, 0)');
      scrim.addColorStop(0.55, useLightText ? 'rgba(8, 12, 26, 0.62)' : 'rgba(255, 255, 255, 0.72)');
      scrim.addColorStop(1, useLightText ? 'rgba(8, 12, 26, 0.9)' : 'rgba(255, 255, 255, 0.92)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, H * 0.48, W, H * 0.52);
    } else if (textPos === 'top') {
      const scrim = ctx.createLinearGradient(0, 0, 0, H * 0.55);
      scrim.addColorStop(0, useLightText ? 'rgba(8, 12, 26, 0.88)' : 'rgba(255, 255, 255, 0.9)');
      scrim.addColorStop(0.6, useLightText ? 'rgba(8, 12, 26, 0.52)' : 'rgba(255, 255, 255, 0.65)');
      scrim.addColorStop(1, 'rgba(8, 12, 26, 0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H * 0.55);
    } else {
      const scrim = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 620);
      scrim.addColorStop(0, useLightText ? 'rgba(8, 12, 26, 0.72)' : 'rgba(255, 255, 255, 0.82)');
      scrim.addColorStop(1, 'rgba(8, 12, 26, 0.12)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);
    }

    // 4. Template-Specific Framing Decorations
    if (template === 'manga') {
      // Crisp Tankōbon border + left spine accent stripe
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 26, H);
      ctx.strokeStyle = primaryInk;
      ctx.lineWidth = 6;
      ctx.strokeRect(46, 36, W - 82, H - 72);
    } else if (template === 'literary') {
      // Refined double hairline frame
      ctx.strokeStyle = `${accentHex}cc`;
      ctx.lineWidth = 3;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.strokeStyle = useLightText ? 'rgba(255,255,255,0.35)' : 'rgba(15,23,42,0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(62, 62, W - 124, H - 124);
    } else if (template === 'light-novel') {
      // Top & bottom thin accent rules
      ctx.fillStyle = accentHex;
      ctx.fillRect(72, 64, 140, 7);
      ctx.fillRect(72, H - 78, W - 144, 3);
    }

    // 5. Volume Badge + Imprint Tag
    const fontFamily =
      fontMood === 'serif'
        ? 'Georgia, "Times New Roman", serif'
        : fontMood === 'bold'
        ? 'Impact, "Arial Black", system-ui, sans-serif'
        : '"Plus Jakarta Sans", Inter, system-ui, sans-serif';

    ctx.textBaseline = 'middle';

    if (volumeBadge.trim()) {
      if (template === 'manga') {
        // Bold Manga Volume Circle Stamp top-right
        ctx.save();
        ctx.translate(W - 135, 130);
        ctx.rotate(-0.08);
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.arc(0, 0, 64, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 30px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(volumeBadge.trim().toUpperCase(), 0, 2);
        ctx.restore();
      } else {
        // Sleek Volume Pill
        ctx.font = '700 24px system-ui, sans-serif';
        const pillText = volumeBadge.trim().toUpperCase();
        const pillW = Math.max(130, ctx.measureText(pillText).width + 44);
        const pillX = template === 'literary' ? (W - pillW) / 2 : W - 72 - pillW;
        const pillY = 82;
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, 48, 24);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.fillText(pillText, pillX + pillW / 2, pillY + 25);
      }
    }

    if (imprintText.trim()) {
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillStyle = secondaryInk;
      ctx.textAlign = template === 'literary' ? 'center' : 'left';
      ctx.fillText(
        imprintText.trim().toUpperCase(),
        template === 'literary' ? W / 2 : 76,
        template === 'literary' ? 105 : 106
      );
    }

    // 6. Main Title + Subtitle Block
    const titleSize = titleText.length > 26 ? 70 : titleText.length > 16 ? 84 : 96;
    ctx.font = `800 ${titleSize}px ${fontFamily}`;
    const maxTextW = template === 'manga' ? W - 180 : W - 160;
    const titleLines = wrapCanvasText(ctx, titleText || 'Untitled Story', maxTextW).slice(0, 4);
    const lineHeight = Math.round(titleSize * 1.14);
    const totalTitleH = titleLines.length * lineHeight;

    const alignCenter = template === 'literary' || template === 'web-novel';
    const anchorX = alignCenter ? W / 2 : 76;
    ctx.textAlign = alignCenter ? 'center' : 'left';

    let titleStartY =
      textPos === 'top'
        ? 250
        : textPos === 'center'
        ? (H - totalTitleH) / 2
        : H - 230 - totalTitleH;

    if (template === 'manga' && textPos === 'top') {
      titleStartY = 230;
    }

    // Subtle shadow for crisp pop over complex anime backgrounds
    ctx.save();
    ctx.shadowColor = useLightText ? 'rgba(0, 0, 0, 0.55)' : 'rgba(255, 255, 255, 0.6)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = primaryInk;
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, anchorX, titleStartY + idx * lineHeight);
    });
    ctx.restore();

    // Accent bar + Subtitle
    const afterTitleY = titleStartY + totalTitleH + 14;
    ctx.fillStyle = accentHex;
    if (alignCenter) {
      ctx.fillRect(W / 2 - 70, afterTitleY - 18, 140, 6);
    } else {
      ctx.fillRect(anchorX, afterTitleY - 18, 120, 6);
    }

    if (subtitleText.trim()) {
      ctx.font = `600 30px ${fontMood === 'serif' ? 'Georgia, serif' : 'system-ui, sans-serif'}`;
      ctx.fillStyle = secondaryInk;
      const subLines = wrapCanvasText(ctx, subtitleText, maxTextW).slice(0, 2);
      subLines.forEach((line, idx) => {
        ctx.fillText(line, anchorX, afterTitleY + 22 + idx * 38);
      });
    }

    // 7. Author Credit Footer
    if (authorText.trim()) {
      ctx.font = '700 28px system-ui, sans-serif';
      ctx.fillStyle = primaryInk;
      ctx.textAlign = alignCenter ? 'center' : 'left';
      ctx.fillText(
        `BY ${authorText.trim().toUpperCase()}`,
        alignCenter ? W / 2 : 76,
        H - 118
      );
    }
  }, [
    template,
    fontMood,
    textPos,
    backdropId,
    loadedImg,
    dimStrength,
    accentHex,
    titleText,
    subtitleText,
    volumeBadge,
    authorText,
    imprintText,
  ]);

  const exportCanvasDataUrl = () => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.toDataURL('image/jpeg', 0.92);
  };

  const handleDownloadJpg = () => {
    const dataUrl = exportCanvasDataUrl();
    if (!dataUrl) return;
    const slug = (titleText || 'arckeeper-cover')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${slug}-cover.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSave = async () => {
    const dataUrl = exportCanvasDataUrl();
    if (!dataUrl) return;
    setSaving(true);
    try {
      await onSaveCoverDataUrl(dataUrl);
      setSavedToast(true);
      window.setTimeout(() => {
        setSavedToast(false);
        onClose();
      }, 900);
    } finally {
      setSaving(false);
    }
  };

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setBgImageUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-2.5 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#FAF9F6] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-xs">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">
                Book &amp; Manga Cover Designer Studio
              </h2>
              <p className="text-[11px] text-slate-500">
                1000×1500 print-ready canvas · Embeds straight into .EPUB, .CBZ, Web Book &amp; PDF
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

        {/* Main 2-Column Studio */}
        <div className="grid flex-1 gap-5 overflow-y-auto p-4 sm:p-6 lg:grid-cols-12">
          {/* Left: Live Cover Preview (5 cols) */}
          <div className="flex flex-col items-center justify-start gap-3 lg:col-span-5">
            <div className="w-full max-w-[320px] overflow-hidden rounded-2xl border border-stone-200 bg-slate-900 shadow-xl">
              <canvas
                ref={canvasRef}
                width={1000}
                height={1500}
                className="block h-auto w-full"
              />
            </div>
            <div className="flex w-full max-w-[320px] gap-2">
              <button
                type="button"
                onClick={handleDownloadJpg}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-100"
              >
                <Download className="h-3.5 w-3.5" />
                Download JPG
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-sky-700 disabled:opacity-50"
              >
                {savedToast ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                {savedToast ? 'Saved!' : saving ? 'Saving...' : primaryActionLabel}
              </button>
            </div>
          </div>

          {/* Right: Controls (7 cols) */}
          <div className="space-y-4 lg:col-span-7">
            {/* 1. Layout Template */}
            <div>
              <span className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                1. Cover Layout Style
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    { id: 'light-novel', label: 'Light Novel' },
                    { id: 'manga', label: 'Manga Vol.' },
                    { id: 'web-novel', label: 'Web Novel' },
                    { id: 'literary', label: 'Literary' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplate(t.id)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      template === t.id
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-2xs'
                        : 'border-stone-200 bg-[#FAF9F6] text-slate-700 hover:bg-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Background Artwork or Gradient */}
            <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  2. Cover Artwork / Backdrop
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Upload Art
                  </button>
                  {bgImageUrl && (
                    <button
                      type="button"
                      onClick={() => setBgImageUrl(null)}
                      className="rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-stone-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      Use Gradient
                    </button>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBg}
                  className="hidden"
                />
              </div>

              {/* Procedural Gradient Presets */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {BACKDROP_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setBackdropId(p.id);
                      setBgImageUrl(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      !bgImageUrl && backdropId === p.id
                        ? 'border-indigo-500 bg-white text-indigo-700 ring-1 ring-indigo-200'
                        : 'border-stone-200 bg-white text-slate-600 hover:border-indigo-200'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-stone-300"
                      style={{
                        background: `linear-gradient(135deg, ${p.stops[0]}, ${p.stops[2]})`,
                      }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Pick from Existing Local Art Vault */}
              {mediaAssets.length > 0 && (
                <div className="mt-3 border-t border-stone-200/70 pt-2.5">
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Or Pick From Your Story’s Art Vault
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {mediaAssets.slice(0, 10).map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => setBgImageUrl(asset.dataUrl)}
                        title={asset.caption || 'Use image'}
                        className={`h-14 w-11 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                          bgImageUrl === asset.dataUrl
                            ? 'border-indigo-600 ring-2 ring-indigo-200'
                            : 'border-stone-200 hover:border-indigo-300'
                        }`}
                      >
                        <img
                          src={asset.dataUrl}
                          alt={asset.caption || 'Vault image'}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Dimming Slider */}
              <div className="mt-3 flex items-center gap-3">
                <span className="shrink-0 text-[11px] font-semibold text-slate-600">
                  Artwork Dimming ({dimStrength}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={dimStrength}
                  onChange={(e) => setDimStrength(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            {/* 3. Typography & Text Fields */}
            <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Type className="h-3.5 w-3.5 text-indigo-600" />
                3. Typography, Titles &amp; Badges
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold text-slate-500">Cover Title</span>
                  <input
                    type="text"
                    value={titleText}
                    onChange={(e) => setTitleText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Subtitle / Tagline
                  </span>
                  <input
                    type="text"
                    value={subtitleText}
                    onChange={(e) => setSubtitleText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-500">Volume Badge</span>
                  <input
                    type="text"
                    value={volumeBadge}
                    onChange={(e) => setVolumeBadge(e.target.value)}
                    placeholder="VOL. 01"
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-500">Author Credit</span>
                  <input
                    type="text"
                    value={authorText}
                    onChange={(e) => setAuthorText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Imprint / Series Label
                  </span>
                  <input
                    type="text"
                    value={imprintText}
                    onChange={(e) => setImprintText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3 pt-1 sm:grid-cols-3">
                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-slate-500">
                    Font Style
                  </span>
                  <div className="flex gap-1">
                    {(
                      [
                        { id: 'display', label: 'Sans' },
                        { id: 'serif', label: 'Serif' },
                        { id: 'bold', label: 'Impact' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFontMood(f.id)}
                        className={`flex-1 rounded-lg py-1 text-[11px] font-semibold ${
                          fontMood === f.id
                            ? 'bg-indigo-600 text-white'
                            : 'bg-stone-100 text-slate-600'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-slate-500">
                    Title Position
                  </span>
                  <div className="flex gap-1">
                    {(['top', 'center', 'bottom'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setTextPos(pos)}
                        className={`flex-1 rounded-lg py-1 text-[11px] font-semibold capitalize ${
                          textPos === pos
                            ? 'bg-indigo-600 text-white'
                            : 'bg-stone-100 text-slate-600'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-slate-500">
                    Accent Color
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {ACCENT_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        title={sw.label}
                        onClick={() => setAccentHex(sw.hex)}
                        className={`h-6 w-6 rounded-full border-2 transition ${
                          accentHex === sw.hex
                            ? 'scale-110 border-slate-900'
                            : 'border-stone-300'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
