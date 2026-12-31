import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  FileJson,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeSnapshotDiff } from '../../engine/diffEngine';
import { parseAndValidateSaveSnapshot } from '../../engine/saveImporter';
import type { DiffItem, SaveSnapshot } from '../../types/snapshot';
import type { EpisodeRecord, Story } from '../../types/story';

interface ImportSaveModalProps {
  story: Story;
  episodes: EpisodeRecord[];
  onCommit: (snapshot: SaveSnapshot) => Promise<void>;
  onClose: () => void;
}

function buildSampleSave(story: Story): string {
  const nextEp = story.currentEpisode + 1;
  const firstChar = story.characters[0];
  const sample: SaveSnapshot = {
    episode: nextEp,
    sceneTitle: `Episode ${nextEp}: Arrival Above the Clouds`,
    location: 'Skyport Valen — Sunlit Spire Courtyard',
    threatLevel: 'Moderate (Rival Duel Brewing)',
    hud: {
      hp: Math.max(10, story.protagonist.hud.hp - 12),
      maxHp: story.protagonist.hud.maxHp,
      energyLabel: story.protagonist.hud.energyLabel,
      energyValue: '88 / 100',
    },
    stats: {
      ...story.protagonist.stats,
      CHA: (story.protagonist.stats.CHA ?? 14) + 1,
    },
    abilities: [
      ...story.protagonist.abilities.map((a) => ({
        name: a.name,
        tier: a.tier,
        description: a.description,
        cost: a.cost,
      })),
    ],
    inventory: [
      ...story.protagonist.inventory.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        category: i.category,
        description: i.description,
        equipped: i.equipped,
      })),
      {
        name: 'Skyport Dawn Signet',
        quantity: 1,
        category: 'Key Item',
        description: 'Grants unrestricted passage across the upper cloud bridges.',
        equipped: false,
      },
    ],
    characters: [
      ...(firstChar
        ? [
            {
              name: firstChar.name,
              role: firstChar.role,
              faction: firstChar.faction,
              affinity: Math.min(100, firstChar.affinity + 12),
              status: 'Standing beside you at the Spire',
              notes: `${firstChar.notes} Impressed by your calm entrance.`,
              newMemory: 'Watched you defuse the Skyport standoff without drawing blood.',
            },
          ]
        : []),
      {
        name: 'Captain Alistair Vane',
        role: 'Skyport Garrison Commander',
        faction: 'Order of the Silver Dawn',
        affinity: 25,
        status: 'Saluting at the Docking Gate',
        notes: 'Respects your composure and wants to investigate the Eclipse saboteurs.',
        archetype: 'Stoic Veteran Knight',
      },
    ],
    factions: [
      {
        name: 'Order of the Silver Dawn',
        reputation: 28,
        stance: 'Friendly / Grateful',
        notes: 'Word of your timely intervention is spreading across the garrison.',
      },
    ],
    codex: [
      {
        category: 'Clue',
        title: 'Fractured Spire Seal',
        summary:
          'Burn marks on the Skyport bell tower match Eclipse Syndicate resonance crystals.',
        keywords: ['Spire', 'Eclipse', 'Seal', 'Sabotage'],
      },
    ],
    episodeRecap: {
      episodeNumber: nextEp,
      title: 'Arrival Above the Clouds',
      summary:
        'Descended to Skyport Valen during an alarm, neutralized a rogue resonance surge, earned a Skyport Dawn Signet, and uncovered traces of Eclipse Syndicate sabotage.',
      cliffhanger:
        'As the sunlit clouds part, an unmarked obsidian airship appears on the horizon signaling a royal parley.',
      activeThreads: [
        'Investigate the unmarked obsidian airship approaching Skyport Valen',
        'Trace the Fractured Spire Seal to its Eclipse Syndicate handler',
      ],
      keyChoices: ['Defused the docking gate crisis peacefully'],
    },
    worldMemories: [
      {
        title: 'Peaceful Descent at Valen',
        choice: 'Resolved the Skyport alarm without unleashing destructive force.',
        consequence: 'The Order of the Silver Dawn views you as a protector rather than a threat.',
      },
    ],
    sceneMood: 'Sunlit & Heroic',
    timeOfDay: 'High Noon',
    weather: 'Bright Cloudburst',
  };

  return '```json\n' + JSON.stringify(sample, null, 2) + '\n```';
}

function DiffGroup({ title, items }: { title: string; items: DiffItem[] }) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3">
      <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {title}
      </div>
      <ul className="space-y-1.5 text-xs">
        {items.map((item, idx) => (
          <li key={`${title}-${idx}`} className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                item.kind === 'added'
                  ? 'bg-emerald-50 text-emerald-700'
                  : item.kind === 'removed'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-indigo-50 text-indigo-700'
              }`}
            >
              {item.kind}
            </span>
            <span className="font-semibold text-slate-800">{item.label}:</span>
            {item.before && (
              <>
                <span className="text-slate-400 line-through">{item.before}</span>
                <ArrowRight className="h-3 w-3 text-slate-400" />
              </>
            )}
            <span className="font-medium text-slate-700">{item.after}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ImportSaveModal({
  story,
  episodes,
  onCommit,
  onClose,
}: ImportSaveModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [committing, setCommitting] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);

  const parsed = useMemo(() => parseAndValidateSaveSnapshot(rawInput), [rawInput]);

  const diff = useMemo(() => {
    if (!parsed.ok || !parsed.snapshot) return null;
    return computeSnapshotDiff(story, episodes, parsed.snapshot);
  }, [parsed, story, episodes]);

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setRawInput(text);
    } catch {
      // Clipboard API may require focus/permission
    }
  };

  const handleCommit = async () => {
    if (!parsed.ok || !parsed.snapshot) return;
    setCommitting(true);
    setCommitError(null);
    try {
      await onCommit(parsed.snapshot);
      onClose();
    } catch (err) {
      setCommitError(err instanceof Error ? err.message : 'Failed to commit snapshot.');
      setCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-2 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <FileJson className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Import <code className="font-mono text-indigo-700">/save</code> Snapshot
              </h2>
              <p className="text-xs text-slate-500">
                Paste the fenced JSON block from Gemini or Claude. Automatically strips markdown
                fences, previews diffs, and creates a rollback checkpoint.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 gap-4 overflow-auto bg-[#FAF9F6] p-4 sm:gap-5 sm:p-6 lg:grid-cols-2">
          {/* Left: Paste Area */}
          <div className="flex min-w-0 flex-col">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Paste `/save` Output (Raw or ```json Fenced)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handlePasteFromClipboard()}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-stone-50"
                >
                  <ClipboardPaste className="h-3 w-3" />
                  Paste
                </button>
                <button
                  type="button"
                  onClick={() => setRawInput(buildSampleSave(story))}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Sparkles className="h-3 w-3" />
                  Try Sample `/save`
                </button>
              </div>
            </div>

            <textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={'```json\n{\n  "episode": 2,\n  "sceneTitle": "...",\n  ...\n}\n```'}
              className="min-h-[320px] flex-1 rounded-2xl border border-stone-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-800 shadow-2xs focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Right: Validation & Diff Preview */}
          <div className="flex min-w-0 flex-col space-y-3 overflow-auto">
            <div className="text-xs font-bold text-slate-700">Validation &amp; Diff Preview</div>

            {!rawInput.trim() ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/70 p-8 text-center">
                <FileJson className="mb-2 h-8 w-8 text-stone-300" />
                <p className="text-sm font-semibold text-slate-700">Waiting for `/save` JSON</p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Paste Gemini or Claude’s output on the left—or click{' '}
                  <strong>Try Sample `/save`</strong> to test the live diff preview.
                </p>
              </div>
            ) : !parsed.ok ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  Validation Issues Found ({parsed.errors.length})
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs text-rose-700">
                  {parsed.errors.map((err, i) => (
                    <li key={i} className="leading-relaxed">
                      • {err}
                    </li>
                  ))}
                </ul>
              </div>
            ) : diff ? (
              <div className="space-y-3">
                {/* Valid Banner + Summary Pills */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Valid SaveSnapshot Ready to Commit
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {diff.headlineBadges.map((badge, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Detailed Diff Cards */}
                <div className="space-y-2.5">
                  <DiffGroup title="Scene & Location" items={diff.sceneChanges} />
                  <DiffGroup title="HUD" items={diff.hudChanges} />
                  <DiffGroup title="Core Stats" items={diff.statChanges} />
                  <DiffGroup title="Abilities & Authorities" items={diff.abilityChanges} />
                  <DiffGroup title="Inventory" items={diff.inventoryChanges} />
                  <DiffGroup title="Characters & Affinity" items={diff.characterChanges} />
                  <DiffGroup title="Factions & Reputation" items={diff.factionChanges} />
                  <DiffGroup title="Codex" items={diff.codexChanges} />
                  <DiffGroup title="World Memories" items={diff.memoryChanges} />

                  {/* Episode Recap Preview */}
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                      {diff.episodeChange.isNew ? '+ New Episode Recap' : 'Updated Episode Recap'}
                    </div>
                    <div className="mt-1 text-xs font-bold text-slate-900">
                      Episode {diff.episodeChange.episodeNumber}: {diff.episodeChange.title}
                    </div>
                    {diff.episodeChange.cliffhanger && (
                      <p className="mt-1 text-xs italic text-slate-600">
                        Cliffhanger: “{diff.episodeChange.cliffhanger}”
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            {commitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                {commitError}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
          <span className="text-xs text-slate-500">
            Commits cleanly to your story and stores a timestamped rollback checkpoint.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!parsed.ok || committing}
              onClick={() => void handleCommit()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CheckCircle2 className="h-4 w-4" />
              {committing ? 'Committing...' : 'Commit & Create Checkpoint'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
