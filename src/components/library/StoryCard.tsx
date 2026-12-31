import {
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  MapPin,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { Story } from '../../types/story';

interface StoryCardProps {
  story: Story;
  onOpen: (storyId: string) => void;
  onCopyResume: (story: Story) => Promise<void>;
  onDuplicate: (storyId: string) => Promise<void>;
  onExport: (storyId: string) => Promise<void>;
  onDelete: (storyId: string) => Promise<void>;
}

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function StoryCard({
  story,
  onOpen,
  onCopyResume,
  onDuplicate,
  onExport,
  onDelete,
}: StoryCardProps) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleCopy = async () => {
    await onCopyResume(story);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="group flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-100/50 sm:p-5">
      <div>
        {/* Top badges */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            Episode {story.currentEpisode}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            {formatRelativeDate(story.updatedAt)}
          </span>
        </div>

        {/* Title & Genre */}
        <button
          type="button"
          onClick={() => onOpen(story.id)}
          className="text-left focus:outline-none"
        >
          <h3 className="font-display text-lg font-bold text-slate-900 transition group-hover:text-indigo-600">
            {story.blueprint.title}
          </h3>
        </button>
        <p className="mt-1 line-clamp-1 text-xs font-medium text-sky-700">
          {story.blueprint.genre}
        </p>

        {story.branchedFrom && (
          <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
            <GitBranch className="h-3 w-3" />
            Branched from {story.branchedFrom}
          </div>
        )}

        {/* Current scene & location metadata */}
        <div className="mt-4 space-y-1.5 rounded-xl border border-stone-100 bg-[#FAF9F6] p-3 text-xs text-slate-600">
          <div className="font-medium text-slate-800 line-clamp-1">{story.sceneTitle}</div>
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="truncate">{story.location}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <ShieldAlert className="h-3 w-3 text-amber-500" />
              {story.threatLevel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3 text-sky-500" />
              {story.characters.length} NPCs · {story.protagonist.abilities.length} Skills
            </span>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-4 space-y-2 border-t border-stone-100 pt-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpen(story.id)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Studio
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              copied
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700'
            }`}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : 'Copy Resume'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void onDuplicate(story.id)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-stone-100 hover:text-slate-900"
              title="Duplicate / Create Parallel Branch"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Branch
            </button>
            <button
              type="button"
              onClick={() => void onExport(story.id)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-stone-100 hover:text-slate-900"
              title="Export Full Story Backup JSON"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
          </div>

          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void onDelete(story.id)}
                className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg px-1.5 py-1 text-[11px] font-medium text-slate-500 hover:bg-stone-100"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              title="Delete story"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
