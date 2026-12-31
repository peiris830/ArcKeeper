import {
  Check,
  Compass,
  Copy,
  Crosshair,
  ImagePlus,
  Link2,
  MapPin,
  Move,
  Navigation,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  createId,
  type MapPinType,
  type Story,
  type WorldMapData,
  type WorldMapPin,
} from '../../types/story';

interface WorldMapPanelProps {
  story: Story;
  resolveMediaSrc?: (ref?: string | null) => string | null;
  onUploadMapImage?: (file: File) => Promise<void>;
  onRemoveMapImage?: () => Promise<void>;
  onChangeWorldMap: (nextMap: WorldMapData) => void;
  onTravelToLocation: (locationName: string) => void;
}

const PIN_STYLES: Record<
  MapPinType,
  { label: string; bg: string; ring: string; dot: string }
> = {
  city: {
    label: 'City / Hub',
    bg: 'bg-indigo-600 text-white',
    ring: 'ring-indigo-300',
    dot: '#4f46e5',
  },
  academy: {
    label: 'Academy / Guild',
    bg: 'bg-sky-600 text-white',
    ring: 'ring-sky-300',
    dot: '#0284c7',
  },
  tavern: {
    label: 'Market / Tavern',
    bg: 'bg-amber-500 text-white',
    ring: 'ring-amber-300',
    dot: '#f59e0b',
  },
  dungeon: {
    label: 'Dungeon / Ruin',
    bg: 'bg-violet-600 text-white',
    ring: 'ring-violet-300',
    dot: '#7c3aed',
  },
  landmark: {
    label: 'Landmark',
    bg: 'bg-emerald-600 text-white',
    ring: 'ring-emerald-300',
    dot: '#059669',
  },
  danger: {
    label: 'Danger / Anomaly',
    bg: 'bg-rose-600 text-white',
    ring: 'ring-rose-300',
    dot: '#e11d48',
  },
};

function guessPinType(title: string, summary: string): MapPinType {
  const hay = `${title} ${summary}`.toLowerCase();
  if (/dungeon|ruin|spire|grotto|subway|graveyard|labyrinth|anomaly/.test(hay)) return 'dungeon';
  if (/tavern|inn|café|cafe|market|bazaar|teahouse|diner|cantina/.test(hay)) return 'tavern';
  if (/academy|guild|shrine|school|citadel|station/.test(hay)) return 'academy';
  if (/danger|calamity|boss|war|rift/.test(hay)) return 'danger';
  if (/lighthouse|overlook|bridge|tower|gate/.test(hay)) return 'landmark';
  return 'city';
}

export function WorldMapPanel({
  story,
  resolveMediaSrc,
  onUploadMapImage,
  onRemoveMapImage,
  onChangeWorldMap,
  onTravelToLocation,
}: WorldMapPanelProps) {
  const mapData: WorldMapData = story.worldMap ?? {
    title: `${story.blueprint.title} — World Map`,
    pins: [],
  };
  const mapSrc = resolveMediaSrc?.(mapData.imageUrl) ?? null;

  const [interactionMode, setInteractionMode] = useState<'inspect' | 'place' | 'move'>('inspect');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(
    () => mapData.pins[0]?.id ?? null
  );
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const locationCodex = useMemo(
    () => story.codex.filter((c) => c.category === 'Location'),
    [story.codex]
  );

  const selectedPin = mapData.pins.find((p) => p.id === selectedPinId) ?? null;
  const linkedCodex = selectedPin?.codexId
    ? story.codex.find((c) => c.id === selectedPin.codexId) ?? null
    : null;

  const isHeroHere = (pin: WorldMapPin): boolean => {
    const cur = story.location.trim().toLowerCase();
    const lbl = pin.label.trim().toLowerCase();
    if (!cur || !lbl) return false;
    return cur === lbl || cur.includes(lbl) || lbl.includes(cur);
  };

  const updatePin = (id: string, patch: Partial<WorldMapPin>) => {
    onChangeWorldMap({
      ...mapData,
      pins: mapData.pins.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const deletePin = (id: string) => {
    const remaining = mapData.pins.filter((p) => p.id !== id);
    onChangeWorldMap({ ...mapData, pins: remaining });
    if (selectedPinId === id) {
      setSelectedPinId(remaining[0]?.id ?? null);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (interactionMode === 'inspect') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10));
    const y = Math.max(5, Math.min(95, Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10));

    if (interactionMode === 'move' && selectedPin) {
      updatePin(selectedPin.id, { x, y });
      setInteractionMode('inspect');
      return;
    }

    if (interactionMode === 'place') {
      const nextPin: WorldMapPin = {
        id: createId('pin'),
        label: `Location ${mapData.pins.length + 1}`,
        x,
        y,
        pinType: 'city',
        notes: '',
      };
      onChangeWorldMap({
        ...mapData,
        pins: [...mapData.pins, nextPin],
      });
      setSelectedPinId(nextPin.id);
      setInteractionMode('inspect');
    }
  };

  const handleAutoPinFromCodex = () => {
    const existingCodexIds = new Set(mapData.pins.map((p) => p.codexId).filter(Boolean));
    const existingLabels = new Set(mapData.pins.map((p) => p.label.trim().toLowerCase()));
    const newPins: WorldMapPin[] = [];

    // Include current story.location if no location codex covers it yet
    const candidates: { label: string; summary: string; codexId?: string }[] = locationCodex.map(
      (c) => ({
        label: c.title.replace(/\s*\(Starting Hub\)$/i, '').trim(),
        summary: c.summary,
        codexId: c.id,
      })
    );
    if (candidates.length === 0 && story.location.trim()) {
      candidates.push({ label: story.location.trim(), summary: 'Current starting location.' });
    }

    // Nice balanced scatter coordinates across map canvas
    const presetCoords: [number, number][] = [
      [50, 48],
      [26, 32],
      [74, 34],
      [30, 68],
      [72, 66],
      [50, 22],
      [50, 76],
      [18, 52],
      [82, 52],
    ];

    candidates.forEach((cand) => {
      if (cand.codexId && existingCodexIds.has(cand.codexId)) return;
      if (existingLabels.has(cand.label.toLowerCase())) return;
      const slot = presetCoords[(mapData.pins.length + newPins.length) % presetCoords.length];
      newPins.push({
        id: createId('pin'),
        label: cand.label,
        x: slot[0],
        y: slot[1],
        pinType: guessPinType(cand.label, cand.summary),
        codexId: cand.codexId,
        notes: cand.summary.slice(0, 140),
      });
    });

    if (newPins.length > 0) {
      onChangeWorldMap({
        ...mapData,
        pins: [...mapData.pins, ...newPins],
      });
      setSelectedPinId(newPins[0].id);
    }
  };

  const copyMapIllustrationPrompt = async () => {
    const locList =
      locationCodex.length > 0
        ? locationCodex.map((c) => `- ${c.title}: ${c.summary.slice(0, 120)}`).join('\n')
        : `- ${story.location}`;
    const prompt = [
      `Generate a high-resolution, vibrant illustrated fantasy/anime world map for "${story.blueprint.title}" (${story.blueprint.genre}).`,
      `Visual Style: ${story.blueprint.visualStyle}`,
      `Cartography Style: Crisp sunlit illustrated light-novel atlas map, clean landmarks, subtle compass rose, readable ocean/sky routes, no messy illegible tiny text blocks.`,
      `Key Regions & Landmarks to feature spatially:`,
      locList,
    ].join('\n');
    await navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 2400);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !onUploadMapImage) return;
    setUploading(true);
    try {
      await onUploadMapImage(f);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <Compass className="h-4 w-4 text-indigo-600" />
            World Map Pinboard
          </span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
            {mapData.pins.length} Pin{mapData.pins.length === 1 ? '' : 's'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
            <Navigation className="h-3 w-3" />
            Hero at: {story.location}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setInteractionMode((m) => (m === 'place' ? 'inspect' : 'place'))
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              interactionMode === 'place'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            {interactionMode === 'place' ? 'Click Map to Drop Pin…' : 'Drop New Pin'}
          </button>

          <button
            type="button"
            onClick={handleAutoPinFromCodex}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            Auto-Pin Locations ({locationCodex.length})
          </button>

          <button
            type="button"
            onClick={() => void copyMapIllustrationPrompt()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700"
          >
            {copiedPrompt ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedPrompt ? 'Copied Map Prompt!' : 'Copy Gemini Map Prompt'}
          </button>

          {onUploadMapImage && (
            <>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {uploading ? 'Saving…' : mapSrc ? 'Change Map Image' : 'Upload Map Image'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleUploadFile(e)}
                className="hidden"
              />
            </>
          )}
        </div>
      </div>

      {/* Main Map Canvas + Pin Inspector */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Interactive Map Stage (8 cols) */}
        <div className="rounded-3xl border border-stone-200 bg-white p-3 shadow-2xs lg:col-span-8">
          <div
            onClick={handleCanvasClick}
            className={`relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-stone-200 select-none ${
              interactionMode === 'place' || interactionMode === 'move'
                ? 'cursor-crosshair ring-2 ring-indigo-400'
                : 'cursor-default'
            }`}
          >
            {mapSrc ? (
              <img
                src={mapSrc}
                alt="World Map"
                className="h-full w-full object-cover"
                draggable={false}
              />
            ) : (
              /* Built-in luminous cartographic parchment canvas when no image is uploaded yet */
              <div
                className="relative flex h-full w-full items-center justify-center"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, #fffdf8 0%, #f5efe2 58%, #e8dcc6 100%)',
                }}
              >
                <svg
                  viewBox="0 0 800 500"
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
                >
                  {/* Subtle cartographic lat/long grid */}
                  {[100, 200, 300, 400, 500, 600, 700].map((gx) => (
                    <line key={gx} x1={gx} y1={0} x2={gx} y2={500} stroke="#b8a586" strokeWidth="0.8" strokeDasharray="4 6" />
                  ))}
                  {[100, 200, 300, 400].map((gy) => (
                    <line key={gy} x1={0} y1={gy} x2={800} y2={gy} stroke="#b8a586" strokeWidth="0.8" strokeDasharray="4 6" />
                  ))}
                  {/* Stylized continent / sky-archipelago silhouette */}
                  <path
                    d="M140,210 Q220,120 360,150 T580,170 Q690,220 650,330 Q540,410 380,375 T170,340 Q100,280 140,210 Z"
                    fill="#ede2ce"
                    stroke="#b59d79"
                    strokeWidth="2"
                  />
                  <circle cx="715" cy="90" r="38" fill="none" stroke="#9f8662" strokeWidth="1.5" />
                  <text x="715" y="64" textAnchor="middle" fontSize="12" fontWeight="700" fill="#7c6646">N</text>
                  <line x1="715" y1="68" x2="715" y2="112" stroke="#9f8662" strokeWidth="1.5" />
                  <line x1="693" y1="90" x2="737" y2="90" stroke="#9f8662" strokeWidth="1.5" />
                </svg>
                {mapData.pins.length === 0 && (
                  <div className="relative z-10 max-w-sm rounded-2xl border border-amber-200/80 bg-white/85 px-4 py-3 text-center text-xs text-slate-700 shadow-xs backdrop-blur-xs">
                    <strong className="text-slate-900">Your Realm Atlas Awaits!</strong>
                    <p className="mt-1 text-[11px] text-slate-600">
                      Click <strong>Auto-Pin Locations</strong> to plot your Codex hubs,{' '}
                      <strong>Drop New Pin</strong> to mark spots, or upload a Gemini-generated
                      world map image above.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Mode Helper Pill */}
            {(interactionMode === 'place' || interactionMode === 'move') && (
              <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-indigo-600 px-3.5 py-1 text-xs font-bold text-white shadow-lg">
                {interactionMode === 'place'
                  ? 'Click anywhere on the map to drop a new location pin'
                  : `Click the new spot on the map to move "${selectedPin?.label}"`}
              </div>
            )}

            {/* Rendered Interactive Pins */}
            {mapData.pins.map((pin) => {
              const style = PIN_STYLES[pin.pinType] ?? PIN_STYLES.city;
              const isSelected = pin.id === selectedPinId;
              const heroHere = isHeroHere(pin);

              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPinId(pin.id);
                    if (interactionMode === 'move') setInteractionMode('inspect');
                  }}
                  style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                  className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                >
                  {heroHere && (
                    <span className="absolute -inset-2 animate-ping rounded-full bg-amber-400/60" />
                  )}
                  <span
                    className={`relative flex h-8 w-8 items-center justify-center rounded-full shadow-md ring-2 transition group-hover:scale-110 ${
                      style.bg
                    } ${isSelected ? 'scale-115 ring-4 ring-white' : style.ring}`}
                  >
                    <MapPin className="h-4 w-4" />
                  </span>
                  <span
                    className={`mt-1 block max-w-[130px] truncate rounded-lg px-2 py-0.5 text-[10px] font-bold shadow-sm ${
                      heroHere
                        ? 'bg-amber-500 text-white'
                        : isSelected
                        ? 'bg-slate-900 text-white'
                        : 'bg-white/95 text-slate-800 ring-1 ring-stone-200'
                    }`}
                  >
                    {heroHere ? `★ ${pin.label}` : pin.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-3">
              {Object.entries(PIN_STYLES).map(([k, v]) => (
                <span key={k} className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: v.dot }} />
                  {v.label}
                </span>
              ))}
            </div>
            {mapSrc && onRemoveMapImage && (
              <button
                type="button"
                onClick={() => void onRemoveMapImage()}
                className="font-semibold text-rose-600 hover:underline"
              >
                Remove Map Image
              </button>
            )}
          </div>
        </div>

        {/* Right: Pin Inspector & Travel Controls (4 cols) */}
        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs lg:col-span-4">
          {selectedPin ? (
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                    {isHeroHere(selectedPin) ? '★ Hero Current Location' : 'Map Pin Inspector'}
                  </span>
                  <h3 className="mt-1 font-display text-base font-extrabold text-slate-900">
                    {selectedPin.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => deletePin(selectedPin.id)}
                  title="Delete pin"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onTravelToLocation(selectedPin.label)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:from-indigo-700 hover:to-sky-700"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Move Hero Here
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setInteractionMode((m) => (m === 'move' ? 'inspect' : 'move'))
                  }
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    interactionMode === 'move'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-stone-200 bg-[#FAF9F6] text-slate-700 hover:bg-stone-100'
                  }`}
                >
                  <Move className="h-3.5 w-3.5" />
                  {interactionMode === 'move' ? 'Click Map' : 'Reposition'}
                </button>
              </div>

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-500">Location Name</span>
                <input
                  type="text"
                  value={selectedPin.label}
                  onChange={(e) => updatePin(selectedPin.id, { label: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-500">Pin Type</span>
                  <select
                    value={selectedPin.pinType}
                    onChange={(e) =>
                      updatePin(selectedPin.id, { pinType: e.target.value as MapPinType })
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    {Object.entries(PIN_STYLES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Link2 className="h-3 w-3" /> Link Codex Card
                  </span>
                  <select
                    value={selectedPin.codexId ?? ''}
                    onChange={(e) => {
                      const cid = e.target.value || undefined;
                      const found = story.codex.find((c) => c.id === cid);
                      updatePin(selectedPin.id, {
                        codexId: cid,
                        label: found
                          ? found.title.replace(/\s*\(Starting Hub\)$/i, '').trim()
                          : selectedPin.label,
                      });
                    }}
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    <option value="">(Unlinked)</option>
                    {story.codex.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.category}] {c.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {linkedCodex && (
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/45 p-3 text-xs">
                  <div className="font-bold text-indigo-900">
                    [{linkedCodex.category}] {linkedCodex.title}
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700">{linkedCodex.summary}</p>
                </div>
              )}

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-500">
                  Quick Travel / Hazard Notes
                </span>
                <textarea
                  rows={3}
                  value={selectedPin.notes ?? ''}
                  onChange={(e) => updatePin(selectedPin.id, { notes: e.target.value })}
                  placeholder="Sensory details, travel distance, guild quests..."
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-slate-800 focus:bg-white focus:outline-none"
                />
              </label>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center text-xs text-slate-500">
              <MapPin className="mb-2 h-6 w-6 text-indigo-300" />
              Click any pin on the map to inspect its linked Codex lore or click{' '}
              <strong>Move Hero Here</strong> to update your protagonist’s live location!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
