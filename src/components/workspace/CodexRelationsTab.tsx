import {
  BookMarked,
  Bookmark,
  Camera,
  Flag,
  HeartHandshake,
  Layers,
  Lock,
  Map as MapIcon,
  Network,
  Pin,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  ALL_CODEX_CATEGORIES,
  evaluateWorldbuildingCoverage,
  WORLDBUILDING_PILLARS,
} from '../../data/worldbuildingTemplate';
import {
  createId,
  getAffinityTier,
  type CharacterRelation,
  type CodexCategory,
  type CodexEntry,
  type FactionReputation,
  type Story,
  type WorldMemory,
} from '../../types/story';
import { WorldbuildingTemplateModal } from '../modals/WorldbuildingTemplateModal';
import { RelationshipGraphPanel } from './RelationshipGraphPanel';
import { WorldMapPanel } from './WorldMapPanel';

interface CodexRelationsTabProps {
  story: Story;
  onChange: (updater: (prev: Story) => Story) => void;
  resolveMediaSrc?: (ref?: string | null) => string | null;
  onUploadPortrait?: (charId: string, file: File) => Promise<void>;
  onRemovePortrait?: (charId: string, oldRef?: string) => Promise<void>;
  onUploadMapImage?: (file: File) => Promise<void>;
  onRemoveMapImage?: () => Promise<void>;
}

type SubView = 'characters' | 'graph' | 'map' | 'factions' | 'codex' | 'memories';

const CODEX_CATEGORIES: CodexCategory[] = ALL_CODEX_CATEGORIES;

export function CodexRelationsTab({
  story,
  onChange,
  resolveMediaSrc,
  onUploadPortrait,
  onRemovePortrait,
  onUploadMapImage,
  onRemoveMapImage,
}: CodexRelationsTabProps) {
  const [subView, setSubView] = useState<SubView>('characters');
  const [codexSearch, setCodexSearch] = useState('');
  const [codexCategory, setCodexCategory] = useState<'All' | CodexCategory>('All');
  const [memoryDraftByChar, setMemoryDraftByChar] = useState<Record<string, string>>({});
  const [showWorldBlueprint, setShowWorldBlueprint] = useState(false);

  const worldCoverage = evaluateWorldbuildingCoverage(story);

  // Characters CRUD
  const addCharacter = () => {
    const next: CharacterRelation = {
      id: createId('char'),
      name: 'New Character',
      role: 'Companion / Rival',
      faction: 'Unaffiliated',
      affinity: 0,
      status: 'Active',
      notes: '',
      archetype: '',
      speechStyle: '',
      secret: '',
      memories: [],
    };
    onChange((prev) => ({ ...prev, characters: [next, ...prev.characters] }));
  };

  const updateChar = (id: string, patch: Partial<CharacterRelation>) => {
    onChange((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const removeChar = (id: string) => {
    onChange((prev) => ({
      ...prev,
      characters: prev.characters.filter((c) => c.id !== id),
    }));
  };

  const addCharMemory = (charId: string) => {
    const draft = (memoryDraftByChar[charId] ?? '').trim();
    if (!draft) return;
    onChange((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === charId ? { ...c, memories: [...(c.memories ?? []), draft] } : c
      ),
    }));
    setMemoryDraftByChar((prev) => ({ ...prev, [charId]: '' }));
  };

  const removeCharMemory = (charId: string, memIndex: number) => {
    onChange((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === charId
          ? { ...c, memories: (c.memories ?? []).filter((_, i) => i !== memIndex) }
          : c
      ),
    }));
  };

  // Factions CRUD
  const addFaction = () => {
    const next: FactionReputation = {
      id: createId('fac'),
      name: 'New Faction',
      reputation: 0,
      stance: 'Neutral',
      notes: '',
    };
    onChange((prev) => ({ ...prev, factions: [next, ...prev.factions] }));
  };

  const updateFaction = (id: string, patch: Partial<FactionReputation>) => {
    onChange((prev) => ({
      ...prev,
      factions: prev.factions.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const removeFaction = (id: string) => {
    onChange((prev) => ({
      ...prev,
      factions: prev.factions.filter((f) => f.id !== id),
    }));
  };

  // Codex CRUD
  const addCodex = () => {
    const next: CodexEntry = {
      id: createId('codex'),
      category: codexCategory === 'All' ? 'Lore' : codexCategory,
      title: 'New Codex Entry',
      summary: '',
      keywords: [],
      pinned: false,
    };
    onChange((prev) => ({ ...prev, codex: [next, ...prev.codex] }));
  };

  const updateCodex = (id: string, patch: Partial<CodexEntry>) => {
    onChange((prev) => ({
      ...prev,
      codex: prev.codex.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const removeCodex = (id: string) => {
    onChange((prev) => ({
      ...prev,
      codex: prev.codex.filter((c) => c.id !== id),
    }));
  };

  // World Memories (Consequence Pinboard)
  const addWorldMemory = () => {
    const next: WorldMemory = {
      id: createId('mem'),
      title: 'Key Turning Point',
      choice: '',
      consequence: '',
      episode: story.currentEpisode,
      pinned: true,
    };
    onChange((prev) => ({ ...prev, worldMemories: [next, ...(prev.worldMemories ?? [])] }));
  };

  const updateWorldMemory = (id: string, patch: Partial<WorldMemory>) => {
    onChange((prev) => ({
      ...prev,
      worldMemories: (prev.worldMemories ?? []).map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const removeWorldMemory = (id: string) => {
    onChange((prev) => ({
      ...prev,
      worldMemories: (prev.worldMemories ?? []).filter((m) => m.id !== id),
    }));
  };

  const filteredCodex = story.codex.filter((c) => {
    if (codexCategory !== 'All' && c.category !== codexCategory) return false;
    const q = codexSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      c.summary.toLowerCase().includes(q) ||
      (c.keywords ?? []).some((k) => k.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      {/* Segmented Sub-Nav */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-stone-200 bg-white p-2 shadow-2xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap">
          {[
            {
              id: 'characters' as const,
              label: `Characters (${story.characters.length})`,
              icon: HeartHandshake,
            },
            {
              id: 'graph' as const,
              label: 'Affinity Graph',
              icon: Network,
            },
            {
              id: 'map' as const,
              label: `World Map (${story.worldMap?.pins.length ?? 0})`,
              icon: MapIcon,
            },
            {
              id: 'factions' as const,
              label: `Factions (${story.factions.length})`,
              icon: Flag,
            },
            {
              id: 'codex' as const,
              label: `Codex (${story.codex.length})`,
              icon: BookMarked,
            },
            {
              id: 'memories' as const,
              label: `Memories (${(story.worldMemories ?? []).length})`,
              icon: Bookmark,
            },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubView(id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition sm:justify-start sm:px-3.5 ${
                subView === id
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-stone-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWorldBlueprint(true)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 sm:flex-none"
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span>Worldbuilding Blueprint</span>
            <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
              {worldCoverage.coveredIds.size}/{WORLDBUILDING_PILLARS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (subView === 'characters' || subView === 'graph') addCharacter();
              if (subView === 'factions') addFaction();
              if (subView === 'codex') addCodex();
              if (subView === 'memories') addWorldMemory();
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 sm:flex-none"
          >
            <Plus className="h-3.5 w-3.5" />
            Add{' '}
            {subView === 'characters' || subView === 'graph'
              ? 'Character'
              : subView === 'factions'
              ? 'Faction'
              : subView === 'codex'
              ? 'Codex Card'
              : 'Memory'}
          </button>
        </div>
      </div>

      {/* INTERACTIVE RELATIONSHIP & FACTION GRAPH */}
      {subView === 'graph' && (
        <RelationshipGraphPanel
          story={story}
          resolveMediaSrc={resolveMediaSrc}
          onUpdateCharacter={updateChar}
          onUpdateFaction={updateFaction}
          onJumpToCharacterCards={() => setSubView('characters')}
        />
      )}

      {/* INTERACTIVE WORLD MAP PINBOARD */}
      {subView === 'map' && (
        <WorldMapPanel
          story={story}
          resolveMediaSrc={resolveMediaSrc}
          onUploadMapImage={onUploadMapImage}
          onRemoveMapImage={onRemoveMapImage}
          onChangeWorldMap={(nextMap) => onChange((prev) => ({ ...prev, worldMap: nextMap }))}
          onTravelToLocation={(locName) =>
            onChange((prev) => ({ ...prev, location: locName }))
          }
        />
      )}

      {/* CHARACTERS & AFFINITY */}
      {subView === 'characters' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {story.characters.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500 lg:col-span-2">
              No characters tracked yet. Add companions, rivals, or love interests—or import a
              `/save` snapshot from your AI chat.
            </div>
          ) : (
            story.characters.map((ch) => {
              const tier = getAffinityTier(ch.affinity);
              const meterPct = Math.round(((ch.affinity + 100) / 200) * 100);
              const portraitSrc = resolveMediaSrc?.(ch.avatarUrl) ?? null;
              const initials = ch.name
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={ch.id}
                  className="min-w-0 overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-5"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="group relative shrink-0">
                        <label
                          title="Upload character portrait (stored locally in browser)"
                          className="relative flex h-12 w-12 cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-100 to-sky-100 font-display text-sm font-bold text-indigo-700 ring-1 ring-indigo-200/70 transition hover:ring-indigo-400 sm:h-14 sm:w-14"
                        >
                          {portraitSrc ? (
                            <img
                              src={portraitSrc}
                              alt={ch.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span>{initials || '?'}</span>
                          )}
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-900/50 text-white opacity-0 transition group-hover:opacity-100">
                            <Camera className="h-4 w-4" />
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file && onUploadPortrait) {
                                void onUploadPortrait(ch.id, file);
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {portraitSrc && onRemovePortrait && (
                          <button
                            type="button"
                            onClick={() => void onRemovePortrait(ch.id, ch.avatarUrl)}
                            title="Remove portrait"
                            className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white shadow-xs hover:bg-rose-700"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <input
                          type="text"
                          value={ch.name}
                          onChange={(e) => updateChar(ch.id, { name: e.target.value })}
                          className="w-full rounded-lg border border-transparent bg-transparent px-1 text-base font-bold text-slate-900 focus:border-indigo-300 focus:bg-[#FAF9F6] focus:outline-none"
                        />
                        <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                          <input
                            type="text"
                            value={ch.role}
                            onChange={(e) => updateChar(ch.id, { role: e.target.value })}
                            placeholder="Role"
                            className="w-full min-w-0 rounded-md bg-stone-50 px-2 py-1 text-xs text-slate-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-200"
                          />
                          <input
                            type="text"
                            value={ch.faction}
                            onChange={(e) => updateChar(ch.id, { faction: e.target.value })}
                            placeholder="Faction"
                            className="w-full min-w-0 rounded-md bg-sky-50 px-2 py-1 text-xs font-medium text-sky-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-200"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeChar(ch.id)}
                      className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Affinity Meter (-100 Hostile to +100 Devoted) */}
                  <div className="mt-4 rounded-xl border border-stone-100 bg-[#FAF9F6] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tier.badgeClass}`}
                      >
                        {tier.label}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {ch.affinity > 0 ? `+${ch.affinity}` : ch.affinity} / 100
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200">
                      <div
                        className={`h-full rounded-full transition-all ${tier.barClass}`}
                        style={{ width: `${meterPct}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={ch.affinity}
                      onChange={(e) => updateChar(ch.id, { affinity: Number(e.target.value) })}
                      className="mt-1.5 w-full accent-indigo-600"
                    />
                    <div className="flex justify-between text-[10px] font-medium text-slate-400">
                      <span>-100 Hostile</span>
                      <span>0 Neutral</span>
                      <span>+100 Devoted</span>
                    </div>
                  </div>

                  {/* Status + Character Card Fields */}
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-[11px] font-semibold text-slate-500">Status</span>
                      <input
                        type="text"
                        value={ch.status}
                        onChange={(e) => updateChar(ch.id, { status: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs text-slate-800 focus:bg-white focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Anime Archetype / Trope
                      </span>
                      <input
                        type="text"
                        value={ch.archetype ?? ''}
                        onChange={(e) => updateChar(ch.id, { archetype: e.target.value })}
                        placeholder="e.g., Proud Tsundere Duelist"
                        className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs text-slate-800 focus:bg-white focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="mt-2.5 space-y-2">
                    <label className="block">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Speech Style &amp; Quirks
                      </span>
                      <input
                        type="text"
                        value={ch.speechStyle ?? ''}
                        onChange={(e) => updateChar(ch.id, { speechStyle: e.target.value })}
                        placeholder="Formal, teasing, deadpan..."
                        className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs text-slate-800 focus:bg-white focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-[11px] font-semibold text-slate-500">Notes</span>
                      <textarea
                        rows={2}
                        value={ch.notes}
                        onChange={(e) => updateChar(ch.id, { notes: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 focus:bg-white focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                        <Lock className="h-3 w-3" /> Hidden Secret / Agenda (GM Prompt Only)
                      </span>
                      <input
                        type="text"
                        value={ch.secret ?? ''}
                        onChange={(e) => updateChar(ch.id, { secret: e.target.value })}
                        placeholder="Secret motive known to the AI Game Master..."
                        className="mt-1 w-full rounded-lg border border-amber-200/80 bg-amber-50/40 px-2.5 py-1 text-xs text-slate-800 focus:bg-white focus:outline-none"
                      />
                    </label>
                  </div>

                  {/* Character Personal Memories */}
                  <div className="mt-3 border-t border-stone-100 pt-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700">
                      <Sparkles className="h-3 w-3" /> Character Memories About You
                    </span>
                    <ul className="mt-1.5 space-y-1">
                      {(ch.memories ?? []).map((mem, idx) => (
                        <li
                          key={`${ch.id}-mem-${idx}`}
                          className="flex items-start justify-between gap-2 rounded-lg bg-indigo-50/50 px-2.5 py-1.5 text-xs text-slate-700"
                        >
                          <span>• {mem}</span>
                          <button
                            type="button"
                            onClick={() => removeCharMemory(ch.id, idx)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        value={memoryDraftByChar[ch.id] ?? ''}
                        onChange={(e) =>
                          setMemoryDraftByChar((prev) => ({ ...prev, [ch.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addCharMemory(ch.id);
                          }
                        }}
                        placeholder="Add a key memory this character holds..."
                        className="flex-1 rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => addCharMemory(ch.id)}
                        className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-indigo-100 hover:text-indigo-700"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* FACTIONS & REPUTATION */}
      {subView === 'factions' && (
        <div className="grid gap-4 md:grid-cols-2">
          {story.factions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500 md:col-span-2">
              No factions tracked yet. Add guilds, kingdoms, academies, or syndicates.
            </div>
          ) : (
            story.factions.map((fac) => {
              const pct = Math.round(((fac.reputation + 100) / 200) * 100);
              return (
                <div
                  key={fac.id}
                  className="min-w-0 overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={fac.name}
                      onChange={(e) => updateFaction(fac.id, { name: e.target.value })}
                      className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 font-display text-base font-bold text-slate-900 focus:border-indigo-300 focus:bg-[#FAF9F6] focus:outline-none"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={fac.stance}
                        onChange={(e) => updateFaction(fac.id, { stance: e.target.value })}
                        placeholder="Stance"
                        className="w-28 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-center text-xs font-semibold text-sky-700 sm:w-32"
                      />
                      <button
                        type="button"
                        onClick={() => removeFaction(fac.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl bg-[#FAF9F6] p-3">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>Reputation</span>
                      <span className="font-mono">
                        {fac.reputation > 0 ? `+${fac.reputation}` : fac.reputation}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-200">
                      <div
                        className={`h-full rounded-full ${
                          fac.reputation < -15
                            ? 'bg-rose-500'
                            : fac.reputation > 25
                            ? 'bg-emerald-500'
                            : 'bg-sky-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={fac.reputation}
                      onChange={(e) => updateFaction(fac.id, { reputation: Number(e.target.value) })}
                      className="mt-1.5 w-full accent-sky-600"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={fac.notes}
                    onChange={(e) => updateFaction(fac.id, { notes: e.target.value })}
                    placeholder="How this group views the protagonist, rumors, alliances..."
                    className="mt-3 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-slate-700 focus:bg-white focus:outline-none"
                  />
                </div>
              );
            })
          )}
        </div>
      )}

      {/* KEYWORD CODEX (LORE, CLUES, TECHNIQUES) */}
      {subView === 'codex' && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5">
              {(['All', ...CODEX_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCodexCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    codexCategory === cat
                      ? 'bg-indigo-600 text-white'
                      : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={codexSearch}
                onChange={(e) => setCodexSearch(e.target.value)}
                placeholder="Search title, lore, keywords..."
                className="w-full rounded-xl border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredCodex.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500 md:col-span-2">
                No codex entries match your filter.
              </div>
            ) : (
              filteredCodex.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={entry.category}
                      onChange={(e) =>
                        updateCodex(entry.id, { category: e.target.value as CodexCategory })
                      }
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700"
                    >
                      {CODEX_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateCodex(entry.id, { pinned: !entry.pinned })}
                        title="Pin to always include in smart keyword-filtered prompts"
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                          entry.pinned
                            ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                            : 'text-slate-400 hover:bg-stone-100 hover:text-slate-700'
                        }`}
                      >
                        <Pin className="h-3 w-3" />
                        {entry.pinned ? 'Pinned' : 'Pin'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCodex(entry.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={entry.title}
                    onChange={(e) => updateCodex(entry.id, { title: e.target.value })}
                    className="mt-2.5 w-full rounded-lg border border-transparent bg-transparent px-1 font-display text-sm font-bold text-slate-900 focus:border-indigo-300 focus:bg-[#FAF9F6] focus:outline-none"
                  />

                  <textarea
                    rows={3}
                    value={entry.summary}
                    onChange={(e) => updateCodex(entry.id, { summary: e.target.value })}
                    placeholder="Lore details, clue observations, or technique mechanics..."
                    className="mt-2 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-slate-700 focus:bg-white focus:outline-none"
                  />

                  <div className="mt-2.5 flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <input
                      type="text"
                      value={(entry.keywords ?? []).join(', ')}
                      onChange={(e) =>
                        updateCodex(entry.id, {
                          keywords: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Trigger keywords (comma-separated, Keyword Lorebook)"
                      className="flex-1 rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-[11px] text-slate-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* WORLD MEMORIES & CONSEQUENCES (MEMORY PINBOARD) */}
      {subView === 'memories' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-2.5 text-xs text-indigo-800">
            <strong>World Memory &amp; Consequence Pinboard:</strong> Major choices pinned here
            are injected under <em>NEVER FORGET</em> in every Resume Prompt so Gemini and Claude
            always respect long-term consequences.
          </div>

          {(story.worldMemories ?? []).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
              No major world consequences pinned yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {(story.worldMemories ?? []).map((mem) => (
                <div
                  key={mem.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={mem.title}
                      onChange={(e) => updateWorldMemory(mem.id, { title: e.target.value })}
                      className="flex-1 rounded-lg font-display text-sm font-bold text-slate-900 focus:bg-[#FAF9F6] focus:outline-none"
                    />
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      Ep. {mem.episode ?? story.currentEpisode}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeWorldMemory(mem.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <label className="mt-2.5 block">
                    <span className="text-[11px] font-semibold text-slate-500">Choice Made</span>
                    <input
                      type="text"
                      value={mem.choice}
                      onChange={(e) => updateWorldMemory(mem.id, { choice: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                    />
                  </label>
                  <label className="mt-2 block">
                    <span className="text-[11px] font-semibold text-slate-500">
                      World Consequence
                    </span>
                    <textarea
                      rows={2}
                      value={mem.consequence}
                      onChange={(e) => updateWorldMemory(mem.id, { consequence: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Deep Worldbuilding Blueprint Modal */}
      {showWorldBlueprint && (
        <WorldbuildingTemplateModal
          story={story}
          onClose={() => setShowWorldBlueprint(false)}
          onScaffoldCards={(newCards) => {
            onChange((prev) => ({
              ...prev,
              codex: [...newCards, ...prev.codex],
            }));
            setSubView('codex');
          }}
        />
      )}
    </div>
  );
}
