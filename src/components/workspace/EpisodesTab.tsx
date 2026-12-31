import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  GitBranch,
  History,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { MediaAsset } from '../../storage/mediaVault';
import type { SnapshotRecord } from '../../types/snapshot';
import { createId, type EpisodeRecord, type Story } from '../../types/story';
import { WorkspaceMultiversePanel } from './MultiverseTreePanel';
import { SceneGalleryPanel } from './SceneGalleryPanel';

interface EpisodesTabProps {
  story: Story;
  allStories: Story[];
  episodes: EpisodeRecord[];
  snapshots: SnapshotRecord[];
  mediaAssets?: MediaAsset[];
  resolveMediaSrc?: (ref?: string | null) => string | null;
  onUploadSceneAsset?: (file: File) => Promise<void>;
  onUploadEpisodeImage?: (ep: EpisodeRecord, file: File) => Promise<void>;
  onDeleteMediaAsset?: (assetId: string) => Promise<void>;
  onSetStoryCover?: (vaultRef: string) => void;
  onOpenStory: (storyId: string) => void;
  onSaveEpisode: (ep: EpisodeRecord) => Promise<void>;
  onDeleteEpisode: (id: string) => Promise<void>;
  onCreateCheckpoint: (label?: string) => Promise<void>;
  onRollbackSnapshot: (snapshot: SnapshotRecord) => Promise<void>;
  onDeleteSnapshot: (id: string) => Promise<void>;
  onBranchSnapshot: (snapshot: SnapshotRecord) => Promise<void>;
}

export function EpisodesTab({
  story,
  allStories,
  episodes,
  snapshots,
  mediaAssets = [],
  resolveMediaSrc,
  onUploadSceneAsset,
  onUploadEpisodeImage,
  onDeleteMediaAsset,
  onSetStoryCover,
  onOpenStory,
  onSaveEpisode,
  onDeleteEpisode,
  onCreateCheckpoint,
  onRollbackSnapshot,
  onDeleteSnapshot,
  onBranchSnapshot,
}: EpisodesTabProps) {
  const [inspectSnapId, setInspectSnapId] = useState<string | null>(null);
  const [checkpointLabel, setCheckpointLabel] = useState('');
  const [confirmRollbackId, setConfirmRollbackId] = useState<string | null>(null);
  const [excerptDraft, setExcerptDraft] = useState<Record<string, string>>({});

  const addEpisode = async () => {
    const nextNum =
      episodes.length > 0 ? Math.max(...episodes.map((e) => e.episodeNumber)) + 1 : story.currentEpisode;
    const now = new Date().toISOString();
    const ep: EpisodeRecord = {
      id: createId('ep'),
      episodeNumber: nextNum,
      title: `Episode ${nextNum} Recap`,
      summary: '',
      keyChoices: [],
      cliffhanger: '',
      activeThreads: [],
      savedExcerpts: [],
      createdAt: now,
      updatedAt: now,
    };
    await onSaveEpisode(ep);
  };

  const addExcerpt = async (ep: EpisodeRecord) => {
    const text = (excerptDraft[ep.id] ?? '').trim();
    if (!text) return;
    await onSaveEpisode({
      ...ep,
      savedExcerpts: [...ep.savedExcerpts, text],
    });
    setExcerptDraft((prev) => ({ ...prev, [ep.id]: '' }));
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Interactive Visual Timeline & Multiverse Map */}
      <WorkspaceMultiversePanel
        story={story}
        allStories={allStories}
        episodes={episodes}
        snapshots={snapshots}
        onOpenStory={onOpenStory}
        onBranchSnapshot={onBranchSnapshot}
      />

      {/* Local Scene & Reference Art Vault */}
      {onUploadSceneAsset && onDeleteMediaAsset && onSetStoryCover && (
        <SceneGalleryPanel
          story={story}
          assets={mediaAssets}
          onUploadScene={onUploadSceneAsset}
          onDeleteAsset={onDeleteMediaAsset}
          onSetAsBookCover={onSetStoryCover}
        />
      )}

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
      {/* Left: Episode Archive (7 cols) */}
      <section className="min-w-0 space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-5 py-3.5 shadow-2xs">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Episode Archive ({episodes.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void addEpisode()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Episode
          </button>
        </div>

        {episodes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-slate-500">
            No episodes archived yet. Importing a <code className="font-mono">/save</code> JSON
            automatically appends and updates episodes here.
          </div>
        ) : (
          <div className="space-y-4">
            {[...episodes]
              .sort((a, b) => b.episodeNumber - a.episodeNumber)
              .map((ep) => (
                <article
                  key={ep.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="shrink-0 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        Ep. {ep.episodeNumber}
                      </span>
                      <input
                        type="text"
                        value={ep.title}
                        onChange={(e) => void onSaveEpisode({ ...ep, title: e.target.value })}
                        className="min-w-0 flex-1 rounded-lg font-display text-base font-bold text-slate-900 focus:bg-[#FAF9F6] focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {onUploadEpisodeImage && (
                        <label
                          title="Attach Episode Scene Illustration"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-[#FAF9F6] px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Scene Art</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void onUploadEpisodeImage(ep, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => void onDeleteEpisode(ep.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const epImg = resolveMediaSrc?.(ep.sceneImageUrl);
                    return epImg ? (
                      <div className="mt-3 overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF9F6]">
                        <img
                          src={epImg}
                          alt={`Episode ${ep.episodeNumber} scene`}
                          className="max-h-64 w-full object-cover"
                        />
                      </div>
                    ) : null;
                  })()}

                  <label className="mt-3 block">
                    <span className="text-[11px] font-semibold text-slate-500">Episode Recap</span>
                    <textarea
                      rows={3}
                      value={ep.summary}
                      onChange={(e) => void onSaveEpisode({ ...ep, summary: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-slate-800 focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="mt-3 block">
                    <span className="text-[11px] font-semibold text-amber-700">
                      Cliffhanger / Exact Resume Point
                    </span>
                    <input
                      type="text"
                      value={ep.cliffhanger}
                      onChange={(e) => void onSaveEpisode({ ...ep, cliffhanger: e.target.value })}
                      placeholder="Where did the episode pause?"
                      className="mt-1 w-full rounded-xl border border-amber-200/80 bg-amber-50/40 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                    />
                  </label>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Active Plot Threads (one per line)
                      </span>
                      <textarea
                        rows={3}
                        value={ep.activeThreads.join('\n')}
                        onChange={(e) =>
                          void onSaveEpisode({
                            ...ep,
                            activeThreads: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-700 focus:bg-white focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Key Choices Made (one per line)
                      </span>
                      <textarea
                        rows={3}
                        value={ep.keyChoices.join('\n')}
                        onChange={(e) =>
                          void onSaveEpisode({
                            ...ep,
                            keyChoices: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-700 focus:bg-white focus:outline-none"
                      />
                    </label>
                  </div>

                  {/* Saved Favorite Chat Excerpts */}
                  <div className="mt-4 border-t border-stone-100 pt-3">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Favorite Pasted Chat Scenes ({ep.savedExcerpts.length})
                    </span>
                    {ep.savedExcerpts.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {ep.savedExcerpts.map((ex, i) => (
                          <div
                            key={i}
                            className="relative rounded-xl border border-stone-200/70 bg-[#FAF9F6] p-3 pr-8 text-xs italic leading-relaxed text-slate-700 whitespace-pre-wrap"
                          >
                            {ex}
                            <button
                              type="button"
                              onClick={() =>
                                void onSaveEpisode({
                                  ...ep,
                                  savedExcerpts: ep.savedExcerpts.filter((_, idx) => idx !== i),
                                })
                              }
                              className="absolute right-2 top-2 text-slate-400 hover:text-rose-600"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={excerptDraft[ep.id] ?? ''}
                        onChange={(e) =>
                          setExcerptDraft((prev) => ({ ...prev, [ep.id]: e.target.value }))
                        }
                        placeholder="Paste a favorite anime monologue or dialogue beat to archive..."
                        className="flex-1 rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void addExcerpt(ep)}
                        className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        Pin Scene
                      </button>
                    </div>
                  </div>
                </article>
              ))}
          </div>
        )}
      </section>

      {/* Right: Save Snapshots & Rollback History (5 cols) */}
      <section className="min-w-0 space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-sky-600" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Save Checkpoints &amp; Rollback
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Every <code className="font-mono">/save</code> import automatically creates a
            timestamped checkpoint. Roll back or branch a What-If timeline anytime.
          </p>

          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={checkpointLabel}
              onChange={(e) => setCheckpointLabel(e.target.value)}
              placeholder="Optional checkpoint label..."
              className="flex-1 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={async () => {
                await onCreateCheckpoint(checkpointLabel);
                setCheckpointLabel('');
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Now
            </button>
          </div>
        </div>

        {snapshots.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-xs text-slate-500">
            No checkpoints saved yet. Click <strong>Save Now</strong> or import a{' '}
            <code className="font-mono">/save</code> JSON block to create version history.
          </div>
        ) : (
          <div className="space-y-3">
            {snapshots.map((snap) => {
              const isInspecting = inspectSnapId === snap.id;
              return (
                <div
                  key={snap.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            snap.source === 'import'
                              ? 'bg-indigo-50 text-indigo-700'
                              : snap.source === 'pre-rollback'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {snap.source === 'import'
                            ? '/save Import'
                            : snap.source === 'pre-rollback'
                            ? 'Safety Backup'
                            : 'Manual'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          {new Date(snap.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-slate-900">{snap.label}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Ep. {snap.fullStoryState.currentEpisode} · {snap.fullStoryState.location} ·{' '}
                        HP {snap.fullStoryState.protagonist.hud.hp}/
                        {snap.fullStoryState.protagonist.hud.maxHp}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteSnapshot(snap.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {confirmRollbackId === snap.id ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await onRollbackSnapshot(snap);
                            setConfirmRollbackId(null);
                          }}
                          className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                        >
                          Confirm Rollback
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRollbackId(null)}
                          className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-stone-100"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRollbackId(snap.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Rollback
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void onBranchSnapshot(snap)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                    >
                      <GitBranch className="h-3 w-3" />
                      Branch Timeline
                    </button>

                    <button
                      type="button"
                      onClick={() => setInspectSnapId(isInspecting ? null : snap.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-stone-100 hover:text-slate-800"
                    >
                      <Code2 className="h-3 w-3" />
                      JSON
                      {isInspecting ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  </div>

                  {isInspecting && (
                    <pre className="mt-3 max-h-60 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                      {JSON.stringify(snap.importedPayload ?? snap.fullStoryState, null, 2)}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
