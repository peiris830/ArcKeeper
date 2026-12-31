import {
  Check,
  Download,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { COMMAND_HUB_PACK, DEFAULT_SLASH_COMMANDS } from '../../data/defaultCommands';
import {
  createId,
  type SlashCommand,
  type SlashCommandCategory,
  type Story,
} from '../../types/story';

interface SlashCommandsTabProps {
  story: Story;
  onChange: (updater: (prev: Story) => Story) => void;
}

export function SlashCommandsTab({ story, onChange }: SlashCommandsTabProps) {
  const [filterCat, setFilterCat] = useState<'all' | SlashCommandCategory>('all');
  const [search, setSearch] = useState('');
  const [showHub, setShowHub] = useState(false);

  const toggleCommand = (id: string) => {
    onChange((prev) => ({
      ...prev,
      slashCommands: prev.slashCommands.map((c) =>
        c.id === id ? { ...c, enabled: !c.enabled } : c
      ),
    }));
  };

  const updateCommand = (id: string, patch: Partial<SlashCommand>) => {
    onChange((prev) => ({
      ...prev,
      slashCommands: prev.slashCommands.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addCustomCommand = () => {
    const next: SlashCommand = {
      id: createId('cmd'),
      command: '/CustomCmd',
      description: 'Describe what this command triggers in chat.',
      behaviorRule: 'Explain the exact behavior the AI Game Master should execute.',
      category: 'custom',
      enabled: true,
    };
    onChange((prev) => ({
      ...prev,
      slashCommands: [next, ...prev.slashCommands],
    }));
  };

  const removeCommand = (id: string) => {
    onChange((prev) => ({
      ...prev,
      slashCommands: prev.slashCommands.filter((c) => c.id !== id),
    }));
  };

  const installFromHub = (hubItem: Omit<SlashCommand, 'id' | 'enabled'>) => {
    const exists = story.slashCommands.some(
      (c) => c.command.toLowerCase() === hubItem.command.toLowerCase()
    );
    if (exists) return;
    onChange((prev) => ({
      ...prev,
      slashCommands: [
        ...prev.slashCommands,
        { ...hubItem, id: createId('cmd'), enabled: true },
      ],
    }));
  };

  const resetDefaults = () => {
    onChange((prev) => ({
      ...prev,
      slashCommands: DEFAULT_SLASH_COMMANDS.map((c) => ({ ...c })),
    }));
  };

  const enabledCount = story.slashCommands.filter((c) => c.enabled).length;

  const filtered = story.slashCommands.filter((c) => {
    if (filterCat !== 'all' && c.category !== filterCat) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.command.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.behaviorRule.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-indigo-600" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Slash Command Registry
            </h2>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {enabledCount} / {story.slashCommands.length} active
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Active commands compile automatically into your Gemini / Claude prompt and appear in the
            Turn Chip Composer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHub((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              showHub
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Command Hub
          </button>

          <button
            type="button"
            onClick={addCustomCommand}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Command
          </button>

          <button
            type="button"
            onClick={resetDefaults}
            title="Restore all 26 default RPG & narrative commands"
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-stone-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Command Hub Pack */}
      {showHub && (
        <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/60 via-white to-sky-50/60 p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Slash Command Hub — Bonus Packs
              </h3>
              <p className="text-xs text-slate-500">
                1-click install popular anime RPG &amp; visual-novel director commands into this
                story.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHub(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Close
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COMMAND_HUB_PACK.map((item) => {
              const installed = story.slashCommands.some(
                (c) => c.command.toLowerCase() === item.command.toLowerCase()
              );
              return (
                <div
                  key={item.command}
                  className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-3.5"
                >
                  <div>
                    <code className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                      {item.command}
                    </code>
                    <p className="mt-1.5 text-xs text-slate-600">{item.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={installed}
                    onClick={() => installFromHub(item)}
                    className={`mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                      installed
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {installed ? (
                      <>
                        <Check className="h-3 w-3" /> Installed
                      </>
                    ) : (
                      <>
                        <Download className="h-3 w-3" /> Add to Story
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: 'All Commands' },
            { id: 'core' as const, label: 'Core RPG' },
            { id: 'narrative' as const, label: 'Narrative & Character' },
            { id: 'meta' as const, label: 'Audience / Meta' },
            { id: 'custom' as const, label: 'Custom' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterCat(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filterCat === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter commands..."
            className="w-full rounded-xl border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-indigo-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Command Cards Grid */}
      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((cmd) => (
          <div
            key={cmd.id}
            className={`min-w-0 overflow-hidden rounded-2xl border p-4 transition ${
              cmd.enabled
                ? 'border-stone-200 bg-white shadow-2xs'
                : 'border-stone-200/60 bg-stone-50/70 opacity-70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <input
                  type="checkbox"
                  checked={cmd.enabled}
                  onChange={() => toggleCommand(cmd.id)}
                  className="h-4 w-4 shrink-0 rounded border-stone-300 accent-indigo-600"
                />
                <input
                  type="text"
                  value={cmd.command}
                  onChange={(e) => updateCommand(cmd.id, { command: e.target.value })}
                  className="min-w-0 flex-1 max-w-[140px] rounded-lg bg-indigo-50/80 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-300"
                />
                <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
                  {cmd.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeCommand(cmd.id)}
                className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <input
              type="text"
              value={cmd.description}
              onChange={(e) => updateCommand(cmd.id, { description: e.target.value })}
              placeholder="Short description..."
              className="mt-2.5 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none"
            />

            <textarea
              rows={2}
              value={cmd.behaviorRule}
              onChange={(e) => updateCommand(cmd.id, { behaviorRule: e.target.value })}
              placeholder="Behavior rule compiled into the AI system prompt..."
              className="mt-2 w-full rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-600 focus:bg-white focus:outline-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
