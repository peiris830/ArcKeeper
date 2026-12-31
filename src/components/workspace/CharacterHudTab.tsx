import {
  Backpack,
  Check,
  Copy,
  Dices,
  Heart,
  MapPin,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
  calcD20Modifier,
  createId,
  formatModifier,
  type AbilityItem,
  type InventoryItem,
  type Story,
} from '../../types/story';

interface CharacterHudTabProps {
  story: Story;
  onChange: (updater: (prev: Story) => Story) => void;
}

interface RollResult {
  stat: string;
  d20: number;
  mod: number;
  total: number;
}

export function CharacterHudTab({ story, onChange }: CharacterHudTabProps) {
  const p = story.protagonist;
  const [newStatName, setNewStatName] = useState('');
  const [newTrait, setNewTrait] = useState('');
  const [lastRoll, setLastRoll] = useState<RollResult | null>(null);
  const [copiedRoll, setCopiedRoll] = useState(false);

  const hpPct =
    p.hud.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((p.hud.hp / p.hud.maxHp) * 100))) : 0;

  const updateProtagonist = (fn: (prev: Story['protagonist']) => Story['protagonist']) => {
    onChange((prev) => ({
      ...prev,
      protagonist: fn(prev.protagonist),
    }));
  };

  const rollStat = (stat: string, score: number) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const mod = calcD20Modifier(score);
    setLastRoll({ stat, d20, mod, total: d20 + mod });
    setCopiedRoll(false);
  };

  const copyRollToChat = async () => {
    if (!lastRoll) return;
    const tag =
      lastRoll.d20 === 20
        ? ' [NATURAL 20 — CRITICAL SUCCESS!]'
        : lastRoll.d20 === 1
        ? ' [NATURAL 1 — CRITICAL TWIST!]'
        : '';
    const text = `/roll ${lastRoll.stat} check: 1d20 (${lastRoll.d20}) ${formatModifier(
      lastRoll.mod
    )} = **${lastRoll.total}**${tag}`;
    await navigator.clipboard.writeText(text);
    setCopiedRoll(true);
    window.setTimeout(() => setCopiedRoll(false), 1800);
  };

  const addStat = () => {
    const key = newStatName.trim().toUpperCase();
    if (!key || p.stats[key] !== undefined) return;
    updateProtagonist((prev) => ({
      ...prev,
      stats: { ...prev.stats, [key]: 10 },
    }));
    setNewStatName('');
  };

  const removeStat = (key: string) => {
    updateProtagonist((prev) => {
      const next = { ...prev.stats };
      delete next[key];
      return { ...prev, stats: next };
    });
  };

  const addAbility = () => {
    const next: AbilityItem = {
      id: createId('ab'),
      name: 'New Authority / Skill',
      tier: 'Rank A',
      description: 'Describe the active or passive effect.',
      cost: '10 MP',
    };
    updateProtagonist((prev) => ({ ...prev, abilities: [...prev.abilities, next] }));
  };

  const updateAbility = (id: string, patch: Partial<AbilityItem>) => {
    updateProtagonist((prev) => ({
      ...prev,
      abilities: prev.abilities.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const removeAbility = (id: string) => {
    updateProtagonist((prev) => ({
      ...prev,
      abilities: prev.abilities.filter((a) => a.id !== id),
    }));
  };

  const addTrait = () => {
    const t = newTrait.trim();
    if (!t) return;
    updateProtagonist((prev) => ({ ...prev, passiveTraits: [...prev.passiveTraits, t] }));
    setNewTrait('');
  };

  const removeTrait = (idx: number) => {
    updateProtagonist((prev) => ({
      ...prev,
      passiveTraits: prev.passiveTraits.filter((_, i) => i !== idx),
    }));
  };

  const addItem = () => {
    const item: InventoryItem = {
      id: createId('inv'),
      name: 'New Item',
      quantity: 1,
      category: 'Item',
      description: '',
      equipped: false,
    };
    updateProtagonist((prev) => ({ ...prev, inventory: [...prev.inventory, item] }));
  };

  const updateItem = (id: string, patch: Partial<InventoryItem>) => {
    updateProtagonist((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));
  };

  const removeItem = (id: string) => {
    updateProtagonist((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((i) => i.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Row: Protagonist Profile + Live HUD */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">Protagonist Sheet</h2>
            <div className="flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-1">
              <span className="text-xs font-semibold text-indigo-700">LV</span>
              <input
                type="number"
                min={1}
                value={p.level}
                onChange={(e) =>
                  updateProtagonist((prev) => ({
                    ...prev,
                    level: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="w-12 bg-transparent text-center text-sm font-bold text-indigo-800 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Name</span>
              <input
                type="text"
                value={p.name}
                onChange={(e) => updateProtagonist((prev) => ({ ...prev, name: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Title / Epithet</span>
              <input
                type="text"
                value={p.title}
                onChange={(e) => updateProtagonist((prev) => ({ ...prev, title: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          <label className="mt-3 block">
            <span className="text-xs font-semibold text-slate-600">
              Visual Appearance (Used for `/illustrate` &amp; NPC reactions)
            </span>
            <textarea
              rows={2}
              value={p.appearance ?? ''}
              onChange={(e) =>
                updateProtagonist((prev) => ({ ...prev, appearance: e.target.value }))
              }
              placeholder="Hair, eye color, signature outfit, aura..."
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          </label>

          {/* Passive Traits */}
          <div className="mt-4">
            <span className="text-xs font-semibold text-slate-600">Passive Traits &amp; Titles</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.passiveTraits.map((trait, idx) => (
                <span
                  key={`${trait}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-800"
                >
                  {trait}
                  <button
                    type="button"
                    onClick={() => removeTrait(idx)}
                    className="text-indigo-400 hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={newTrait}
                onChange={(e) => setNewTrait(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTrait();
                  }
                }}
                placeholder="Add passive trait..."
                className="flex-1 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={addTrait}
                className="rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
              >
                Add
              </button>
            </div>
          </div>
        </section>

        {/* Live RPG HUD & World Atmosphere */}
        <section className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">
              Live HUD &amp; Scene State
            </h2>
            <div className="flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
              <span>Episode</span>
              <input
                type="number"
                min={1}
                value={story.currentEpisode}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    currentEpisode: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="w-10 bg-transparent text-center font-bold focus:outline-none"
              />
            </div>
          </div>

          {/* HP Bar */}
          <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50/40 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
              <span className="inline-flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                Vitality (HP)
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={p.hud.hp}
                  onChange={(e) =>
                    updateProtagonist((prev) => ({
                      ...prev,
                      hud: { ...prev.hud, hp: Number(e.target.value) || 0 },
                    }))
                  }
                  className="w-14 rounded-lg border border-rose-200 bg-white px-2 py-0.5 text-right font-mono text-xs font-bold text-slate-800"
                />
                <span>/</span>
                <input
                  type="number"
                  value={p.hud.maxHp}
                  onChange={(e) =>
                    updateProtagonist((prev) => ({
                      ...prev,
                      hud: { ...prev.hud, maxHp: Math.max(1, Number(e.target.value) || 1) },
                    }))
                  }
                  className="w-14 rounded-lg border border-rose-200 bg-white px-2 py-0.5 text-right font-mono text-xs font-bold text-slate-800"
                />
              </div>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-rose-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-400 to-pink-500 transition-all"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* Energy */}
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <label className="block rounded-xl border border-sky-100 bg-sky-50/40 p-3">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700">
                <Zap className="h-3.5 w-3.5" /> Energy Resource Label
              </span>
              <input
                type="text"
                value={p.hud.energyLabel}
                onChange={(e) =>
                  updateProtagonist((prev) => ({
                    ...prev,
                    hud: { ...prev.hud, energyLabel: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-sky-200/70 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
              />
            </label>
            <label className="block rounded-xl border border-sky-100 bg-sky-50/40 p-3">
              <span className="text-[11px] font-semibold text-sky-700">Energy Value</span>
              <input
                type="text"
                value={p.hud.energyValue}
                onChange={(e) =>
                  updateProtagonist((prev) => ({
                    ...prev,
                    hud: { ...prev.hud, energyValue: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-sky-200/70 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-800"
              />
            </label>
          </div>

          {/* Location, Scene, Threat */}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-semibold text-slate-600">Current Scene Title</span>
              <input
                type="text"
                value={story.sceneTitle}
                onChange={(e) => onChange((prev) => ({ ...prev, sceneTitle: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-indigo-500" /> Current Location
              </span>
              <input
                type="text"
                value={story.location}
                onChange={(e) => onChange((prev) => ({ ...prev, location: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                <Shield className="h-3.5 w-3.5 text-amber-500" /> Threat Level
              </span>
              <input
                type="text"
                value={story.threatLevel}
                onChange={(e) => onChange((prev) => ({ ...prev, threatLevel: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          {/* Atmosphere (Mood / Time / Weather) */}
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="block">
              <span className="text-[11px] font-medium text-slate-500">Mood</span>
              <input
                type="text"
                value={p.hud.mood ?? ''}
                onChange={(e) =>
                  updateProtagonist((prev) => ({
                    ...prev,
                    hud: { ...prev.hud, mood: e.target.value },
                  }))
                }
                placeholder="Ethereal"
                className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-slate-500">Time</span>
              <input
                type="text"
                value={p.hud.timeOfDay ?? ''}
                onChange={(e) =>
                  updateProtagonist((prev) => ({
                    ...prev,
                    hud: { ...prev.hud, timeOfDay: e.target.value },
                  }))
                }
                placeholder="Morning"
                className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-slate-500">Weather</span>
              <input
                type="text"
                value={p.hud.weather ?? ''}
                onChange={(e) =>
                  updateProtagonist((prev) => ({
                    ...prev,
                    hud: { ...prev.hud, weather: e.target.value },
                  }))
                }
                placeholder="Clear Sky"
                className="mt-1 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-xs"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Core Stats with Auto-Calculated d20 Modifiers & Instant Dice Roller */}
      <section className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Core Stats &amp; Auto-Calculated d20 Modifiers
            </h2>
            <p className="text-xs text-slate-500">
              Click the dice icon on any stat to roll a quick d20 check you can paste into chat.
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <input
              type="text"
              value={newStatName}
              onChange={(e) => setNewStatName(e.target.value)}
              placeholder="Add stat (e.g. AURA)"
              className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs uppercase focus:border-indigo-400 focus:bg-white focus:outline-none sm:w-40 sm:flex-none"
            />
            <button
              type="button"
              onClick={addStat}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Stat
            </button>
          </div>
        </div>

        {/* Last Roll Banner */}
        {lastRoll && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5">
            <div className="flex items-center gap-2 text-sm text-indigo-950">
              <Dices className="h-4 w-4 text-indigo-600" />
              <span>
                <strong>{lastRoll.stat} Check:</strong> d20 (
                <strong className="font-mono">{lastRoll.d20}</strong>){' '}
                <span className="font-mono">{formatModifier(lastRoll.mod)}</span> ={' '}
                <span className="rounded-lg bg-indigo-600 px-2 py-0.5 font-mono font-bold text-white">
                  {lastRoll.total}
                </span>
                {lastRoll.d20 === 20 && (
                  <span className="ml-2 text-xs font-bold text-emerald-700">NAT 20!</span>
                )}
                {lastRoll.d20 === 1 && (
                  <span className="ml-2 text-xs font-bold text-rose-700">NAT 1!</span>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void copyRollToChat()}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-indigo-700 shadow-2xs ring-1 ring-indigo-200 hover:bg-indigo-600 hover:text-white"
            >
              {copiedRoll ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedRoll ? 'Copied!' : 'Copy Roll for Chat'}
            </button>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {Object.entries(p.stats).map(([stat, score]) => {
            const mod = calcD20Modifier(score);
            return (
              <div
                key={stat}
                className="group relative flex flex-col items-center rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 transition hover:border-indigo-200 hover:bg-white"
              >
                <button
                  type="button"
                  onClick={() => removeStat(stat)}
                  title={`Remove ${stat}`}
                  className="absolute right-2 top-2 hidden text-xs text-slate-300 hover:text-rose-500 group-hover:block"
                >
                  ×
                </button>
                <span className="text-xs font-bold tracking-wider text-slate-500">{stat}</span>
                <input
                  type="number"
                  value={score}
                  onChange={(e) =>
                    updateProtagonist((prev) => ({
                      ...prev,
                      stats: { ...prev.stats, [stat]: Number(e.target.value) || 0 },
                    }))
                  }
                  className="mt-1 w-16 rounded-lg border border-stone-200 bg-white py-1 text-center font-mono text-lg font-bold text-slate-900 focus:border-indigo-400 focus:outline-none"
                />
                <div className="mt-2 flex w-full items-center justify-between gap-1">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-xs font-bold ${
                      mod >= 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {formatModifier(mod)}
                  </span>
                  <button
                    type="button"
                    onClick={() => rollStat(stat, score)}
                    title={`Roll 1d20 ${formatModifier(mod)} (${stat})`}
                    className="rounded-lg bg-white p-1 text-slate-500 ring-1 ring-stone-200 transition hover:bg-indigo-600 hover:text-white hover:ring-indigo-600"
                  >
                    <Dices className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bound Authorities / Skills + Inventory */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
        {/* Bound Authorities & Skills */}
        <section className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Bound Authorities &amp; Skills
              </h2>
            </div>
            <button
              type="button"
              onClick={addAbility}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Skill
            </button>
          </div>

          <div className="space-y-3">
            {p.abilities.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-200 p-6 text-center text-xs text-slate-400">
                No abilities or authorities added yet.
              </p>
            ) : (
              p.abilities.map((ab) => (
                <div
                  key={ab.id}
                  className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={ab.name}
                      onChange={(e) => updateAbility(ab.id, { name: e.target.value })}
                      className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-bold text-slate-900 focus:border-indigo-300 focus:bg-white focus:outline-none"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={ab.tier}
                        onChange={(e) => updateAbility(ab.id, { tier: e.target.value })}
                        placeholder="Tier"
                        className="w-28 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-center text-[11px] font-semibold text-indigo-700 focus:bg-white focus:outline-none sm:w-32"
                      />
                      <button
                        type="button"
                        onClick={() => removeAbility(ab.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] font-medium text-slate-400">Cost:</span>
                    <input
                      type="text"
                      value={ab.cost ?? ''}
                      onChange={(e) => updateAbility(ab.id, { cost: e.target.value })}
                      placeholder="e.g., 0 MP / Passive"
                      className="flex-1 rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-xs text-slate-700"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={ab.description}
                    onChange={(e) => updateAbility(ab.id, { description: e.target.value })}
                    className="mt-2 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              ))
            )}
          </div>
        </section>

        {/* Inventory */}
        <section className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Backpack className="h-4 w-4 text-sky-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Inventory &amp; Relics
              </h2>
            </div>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
          </div>

          <div className="space-y-3">
            {p.inventory.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-200 p-6 text-center text-xs text-slate-400">
                Inventory is empty.
              </p>
            ) : (
              p.inventory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-stone-200/80 bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateItem(item.id, { name: e.target.value })}
                        className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-slate-900 focus:border-sky-300 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:hidden"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={item.category ?? ''}
                        onChange={(e) => updateItem(item.id, { category: e.target.value })}
                        placeholder="Category"
                        className="w-24 rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-[11px] text-slate-600"
                      />
                      <div className="flex items-center rounded-lg border border-stone-200 bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateItem(item.id, { quantity: Math.max(1, item.quantity - 1) })
                          }
                          className="px-2 py-0.5 text-xs font-bold text-slate-500 hover:text-slate-900"
                        >
                          -
                        </button>
                        <span className="px-1.5 font-mono text-xs font-semibold text-slate-800">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateItem(item.id, { quantity: item.quantity + 1 })}
                          className="px-2 py-0.5 text-xs font-bold text-slate-500 hover:text-slate-900"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateItem(item.id, { equipped: !item.equipped })}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          item.equipped
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-stone-200/70 text-slate-500 hover:bg-stone-200'
                        }`}
                      >
                        {item.equipped ? 'Equipped' : 'Stored'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="hidden rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:inline-flex"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={item.description ?? ''}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    placeholder="Item description / effect..."
                    className="mt-2 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-slate-600 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
