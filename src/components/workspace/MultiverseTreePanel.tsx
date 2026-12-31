import {
  ArrowRight,
  Clock,
  GitBranch,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { useMemo } from 'react';
import type { SnapshotRecord } from '../../types/snapshot';
import type { EpisodeRecord, Story } from '../../types/story';

interface MultiverseFamilyNode {
  story: Story;
  originNote?: string;
  children: MultiverseFamilyNode[];
}

function normalizeTitle(t: string): string {
  return t.trim().toLowerCase();
}

/**
 * Matches forked stories to their parent story using `story.branchedFrom`
 * (e.g. "Sovereign of the Void" or "Sovereign of the Void — Ep. 2: Skyport").
 */
export function buildMultiverseForest(stories: Story[]): MultiverseFamilyNode[] {
  const byId = new Map<string, MultiverseFamilyNode>();
  for (const s of stories) {
    byId.set(s.id, { story: s, originNote: s.branchedFrom, children: [] });
  }

  const roots: MultiverseFamilyNode[] = [];

  for (const s of stories) {
    const node = byId.get(s.id)!;
    if (!s.branchedFrom) {
      roots.push(node);
      continue;
    }

    const bfLower = normalizeTitle(s.branchedFrom);
    // Find best matching parent story whose title matches the prefix of branchedFrom
    const parentCandidate = stories.find((other) => {
      if (other.id === s.id) return false;
      const otherTitle = normalizeTitle(other.blueprint.title);
      return bfLower === otherTitle || bfLower.startsWith(`${otherTitle} —`) || bfLower.startsWith(`${otherTitle} -`);
    });

    if (parentCandidate && byId.has(parentCandidate.id)) {
      byId.get(parentCandidate.id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

interface LibraryMultiverseTreeProps {
  stories: Story[];
  onOpenStory: (storyId: string) => void;
  onBranchStory: (storyId: string) => void;
}

export function LibraryMultiverseTree({
  stories,
  onOpenStory,
  onBranchStory,
}: LibraryMultiverseTreeProps) {
  const forest = useMemo(() => buildMultiverseForest(stories), [stories]);

  const renderNode = (node: MultiverseFamilyNode, depth: number) => {
    const { story } = node;
    const isBranch = Boolean(story.branchedFrom);

    return (
      <div key={story.id} className={depth > 0 ? 'ml-5 border-l-2 border-indigo-200 pl-4 sm:ml-8 sm:pl-5' : ''}>
        <div
          className={`relative rounded-2xl border p-4 shadow-2xs transition hover:border-indigo-300 ${
            isBranch
              ? 'border-violet-200/80 bg-gradient-to-r from-violet-50/40 via-white to-white'
              : 'border-stone-200 bg-white'
          }`}
        >
          {depth > 0 && (
            <span className="pointer-events-none absolute -left-[18px] top-6 h-0.5 w-4 bg-indigo-200 sm:-left-[22px] sm:w-5" />
          )}

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    isBranch
                      ? 'bg-violet-100 text-violet-800'
                      : 'bg-indigo-600 text-white'
                  }`}
                >
                  {isBranch ? <GitBranch className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                  {isBranch ? 'What-If Branch' : 'Canon Timeline'}
                </span>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  Ep. {story.currentEpisode}
                </span>
                {node.children.length > 0 && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                    {node.children.length} branch{node.children.length === 1 ? '' : 'es'}
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 truncate font-display text-base font-extrabold text-slate-900">
                {story.blueprint.title}
              </h3>

              {story.branchedFrom && (
                <p className="mt-0.5 text-[11px] font-medium text-violet-700">
                  Forked from: {story.branchedFrom}
                </p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-indigo-500" />
                  {story.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3 text-sky-500" />
                  {story.protagonist.name} · {story.characters.length} NPCs
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-slate-400" />
                  {new Date(story.updatedAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onBranchStory(story.id)}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
              >
                <GitBranch className="h-3.5 w-3.5" />
                Fork
              </button>
              <button
                type="button"
                onClick={() => onOpenStory(story.id)}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Open
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {node.children.length > 0 && (
          <div className="mt-3 space-y-3">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 px-4 py-3 text-xs text-indigo-900">
        <strong>Multiverse Branch Tree:</strong> Root stories appear on the left, with forked
        &quot;What-If&quot; timelines branching cleanly underneath. Click <strong>Fork</strong> on
        any timeline—or <strong>Branch Timeline</strong> on any saved checkpoint—to split fate!
      </div>
      <div className="space-y-4">{forest.map((root) => renderNode(root, 0))}</div>
    </div>
  );
}

interface WorkspaceMultiversePanelProps {
  story: Story;
  allStories: Story[];
  episodes: EpisodeRecord[];
  snapshots: SnapshotRecord[];
  onOpenStory: (storyId: string) => void;
  onBranchSnapshot: (snap: SnapshotRecord) => Promise<void>;
}

export function WorkspaceMultiversePanel({
  story,
  allStories,
  episodes,
  snapshots,
  onOpenStory,
  onBranchSnapshot,
}: WorkspaceMultiversePanelProps) {
  const sortedEpisodes = useMemo(
    () => [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber),
    [episodes]
  );

  const relatedTimelines = useMemo(() => {
    const myTitle = normalizeTitle(story.blueprint.title);
    const parentTitle = story.branchedFrom
      ? normalizeTitle(story.branchedFrom.split('—')[0].split(' - ')[0])
      : null;

    const parent = parentTitle
      ? allStories.find(
          (s) => s.id !== story.id && normalizeTitle(s.blueprint.title) === parentTitle
        ) ?? null
      : null;

    const children = allStories.filter((s) => {
      if (s.id === story.id || !s.branchedFrom) return false;
      const bf = normalizeTitle(s.branchedFrom);
      return bf === myTitle || bf.startsWith(`${myTitle} —`) || bf.startsWith(`${myTitle} -`);
    });

    const siblings = parent
      ? allStories.filter((s) => {
          if (s.id === story.id || s.id === parent.id || !s.branchedFrom) return false;
          const bf = normalizeTitle(s.branchedFrom);
          const pTitle = normalizeTitle(parent.blueprint.title);
          return bf === pTitle || bf.startsWith(`${pTitle} —`) || bf.startsWith(`${pTitle} -`);
        })
      : [];

    return { parent, children, siblings };
  }, [allStories, story]);

  const hasConnections =
    Boolean(relatedTimelines.parent) ||
    relatedTimelines.children.length > 0 ||
    relatedTimelines.siblings.length > 0;

  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
            <GitBranch className="h-4 w-4" />
            Interactive Story Timeline &amp; Multiverse Map
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Visual path of your episodes, saved checkpoints, and parallel What-If branches.
          </p>
        </div>
        {story.branchedFrom && (
          <span className="rounded-full bg-violet-50 px-3 py-1 text-[11px] font-semibold text-violet-700 ring-1 ring-violet-200">
            Branched from: {story.branchedFrom}
          </span>
        )}
      </div>

      {/* Horizontal Episode + Checkpoint Rail */}
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="flex min-w-max items-stretch gap-3">
          {sortedEpisodes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-[#FAF9F6] px-5 py-4 text-xs text-slate-500">
              Episode 1 is ready — import a <code className="font-mono">/save</code> or add an
              episode to grow your visual timeline!
            </div>
          ) : (
            sortedEpisodes.map((ep, idx) => {
              const epSnaps = snapshots.filter(
                (s) => s.fullStoryState.currentEpisode === ep.episodeNumber
              );
              const isCurrent = ep.episodeNumber === story.currentEpisode;
              return (
                <div key={ep.id} className="flex items-center gap-3">
                  <div
                    className={`w-56 shrink-0 rounded-2xl border p-3.5 ${
                      isCurrent
                        ? 'border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-100'
                        : 'border-stone-200 bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isCurrent ? 'bg-indigo-600 text-white' : 'bg-stone-200 text-slate-700'
                        }`}
                      >
                        Ep. {ep.episodeNumber}
                      </span>
                      {epSnaps.length > 0 && (
                        <span className="text-[10px] font-semibold text-sky-700">
                          {epSnaps.length} checkpoint{epSnaps.length === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 line-clamp-1 font-display text-xs font-bold text-slate-900">
                      {ep.title}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                      {ep.summary || ep.cliffhanger || 'No recap recorded yet.'}
                    </p>
                    {epSnaps[0] && (
                      <button
                        type="button"
                        onClick={() => void onBranchSnapshot(epSnaps[0])}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-white px-2 py-1 text-[10px] font-semibold text-violet-700 hover:bg-violet-600 hover:text-white"
                      >
                        <GitBranch className="h-3 w-3" />
                        Fork What-If Here
                      </button>
                    )}
                  </div>
                  {idx < sortedEpisodes.length - 1 && (
                    <ArrowRight className="h-4 w-4 shrink-0 text-indigo-300" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Connected Multiverse Branches */}
      {hasConnections && (
        <div className="mt-4 border-t border-stone-100 pt-4">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Connected Multiverse Timelines
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedTimelines.parent && (
              <button
                type="button"
                onClick={() => onOpenStory(relatedTimelines.parent!.id)}
                className="flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3 text-left transition hover:bg-indigo-100/70"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-indigo-700">
                    Parent Canon Timeline
                  </span>
                  <div className="truncate text-xs font-bold text-slate-900">
                    {relatedTimelines.parent.blueprint.title}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Ep. {relatedTimelines.parent.currentEpisode}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600" />
              </button>
            )}

            {relatedTimelines.children.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => onOpenStory(child.id)}
                className="flex items-center justify-between rounded-2xl border border-violet-200 bg-violet-50/40 p-3 text-left transition hover:bg-violet-100/60"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-violet-700">
                    Forked What-If Branch
                  </span>
                  <div className="truncate text-xs font-bold text-slate-900">
                    {child.blueprint.title}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Ep. {child.currentEpisode} · {child.location}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-violet-600" />
              </button>
            ))}

            {relatedTimelines.siblings.map((sib) => (
              <button
                key={sib.id}
                type="button"
                onClick={() => onOpenStory(sib.id)}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3 text-left transition hover:border-indigo-300"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-slate-500">
                    Sibling What-If Branch
                  </span>
                  <div className="truncate text-xs font-bold text-slate-900">
                    {sib.blueprint.title}
                  </div>
                  <div className="text-[11px] text-slate-500">Ep. {sib.currentEpisode}</div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
