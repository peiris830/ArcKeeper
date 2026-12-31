import {
  ArrowLeft,
  BookOpen,
  BookOpenText,
  CornerDownLeft,
  Download,
  FileJson,
  HelpCircle,
  History,
  Library,
  Palette,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
  UserSquare2,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SURFACE_THEMES, useTheme } from '../../context/ThemeContext';
import { HELP_TOPICS } from '../../data/helpKnowledge';
import type { BookChapter, Story } from '../../types/story';

export type WorkspaceTabId = 'overview' | 'character' | 'codex' | 'episodes' | 'book' | 'commands';
export type WorkspaceQuickAction = 'prompt' | 'import' | 'turn' | 'export';

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  badge?: string;
  keywords: string;
  icon: typeof Search;
  run: () => void;
}

interface CommandPaletteModalProps {
  stories: Story[];
  activeStory: Story | null;
  activeChapters: BookChapter[];
  onClose: () => void;
  onOpenStory: (storyId: string) => void;
  onBackToLibrary: () => void;
  onOpenWizard: () => void;
  onOpenHelp: (topicId?: string) => void;
  onReplayTour: () => void;
  onJumpTab?: (tab: WorkspaceTabId) => void;
  onTriggerWorkspaceAction?: (action: WorkspaceQuickAction) => void;
  onNotify?: (msg: string) => void;
}

export function CommandPaletteModal({
  stories,
  activeStory,
  activeChapters,
  onClose,
  onOpenStory,
  onBackToLibrary,
  onOpenWizard,
  onOpenHelp,
  onReplayTour,
  onJumpTab,
  onTriggerWorkspaceAction,
  onNotify,
}: CommandPaletteModalProps) {
  const { setSurface } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const allItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = [];

    // 1. High-priority Quick Actions
    items.push({
      id: 'action-wizard',
      group: 'Quick Actions',
      title: 'Launch Guided New-Story Wizard',
      subtitle: 'Create a custom anime/LN world in 4 easy steps',
      badge: 'New',
      keywords: 'create new story wizard custom world template start',
      icon: Wand2,
      run: () => {
        onClose();
        onOpenWizard();
      },
    });

    if (activeStory && onTriggerWorkspaceAction) {
      items.push(
        {
          id: 'action-prompt',
          group: 'Quick Actions',
          title: 'Copy Prompt for Gemini / Claude',
          subtitle: `Compile launch or resume prompt for ${activeStory.blueprint.title}`,
          keywords: 'copy prompt ai chat gemini claude launch resume',
          icon: Sparkles,
          run: () => {
            onClose();
            onTriggerWorkspaceAction('prompt');
          },
        },
        {
          id: 'action-import',
          group: 'Quick Actions',
          title: 'Import /save Snapshot JSON',
          subtitle: 'Sync latest episode, stats, items & affinities from chat',
          keywords: 'import save json sync diff checkpoint',
          icon: FileJson,
          run: () => {
            onClose();
            onTriggerWorkspaceAction('import');
          },
        },
        {
          id: 'action-turn',
          group: 'Quick Actions',
          title: 'Open Turn Chips & d20 Dice Drawer',
          subtitle: 'Stack slash commands and roll instant stat checks',
          keywords: 'turn chips dice roll d20 drawer slash',
          icon: Terminal,
          run: () => {
            onClose();
            onTriggerWorkspaceAction('turn');
          },
        },
        {
          id: 'action-export',
          group: 'Quick Actions',
          title: 'Export Full Story JSON Backup',
          subtitle: 'Download portable archive of story, episodes & chapters',
          keywords: 'export backup json download save',
          icon: Download,
          run: () => {
            onClose();
            onTriggerWorkspaceAction('export');
          },
        },
        {
          id: 'action-library',
          group: 'Quick Actions',
          title: 'Back to Story Library Dashboard',
          subtitle: 'Switch stories or import backups',
          keywords: 'library home dashboard stories back',
          icon: ArrowLeft,
          run: () => {
            onClose();
            onBackToLibrary();
          },
        }
      );
    }

    // 2. Active Workspace Tabs
    if (activeStory && onJumpTab) {
      const tabDefs: { id: WorkspaceTabId; title: string; subtitle: string; icon: typeof BookOpen }[] = [
        {
          id: 'overview',
          title: 'Tab: Overview & Blueprint',
          subtitle: 'Genre, tone, premise, visual style & /illustrate prompt',
          icon: BookOpen,
        },
        {
          id: 'character',
          title: 'Tab: Character & HUD',
          subtitle: `${activeStory.protagonist.name} · HP, d20 stats, Authorities & Inventory`,
          icon: UserSquare2,
        },
        {
          id: 'codex',
          title: 'Tab: Codex & Relations',
          subtitle: `${activeStory.characters.length} NPCs · ${activeStory.codex.length} Lore entries`,
          icon: Users,
        },
        {
          id: 'episodes',
          title: 'Tab: Episodes & Checkpoints',
          subtitle: 'Episode recaps, Rollback & Branch Timeline',
          icon: History,
        },
        {
          id: 'book',
          title: 'Tab: Book & Illustrated Manga Studio',
          subtitle: `${activeChapters.length} saved chapters · EPUB/PDF/CBZ & Proofreader`,
          icon: BookOpenText,
        },
        {
          id: 'commands',
          title: 'Tab: Slash Commands & Command Hub',
          subtitle: `${activeStory.slashCommands.filter((c) => c.enabled).length} enabled commands`,
          icon: Terminal,
        },
      ];

      for (const td of tabDefs) {
        items.push({
          id: `tab-${td.id}`,
          group: 'Workspace Tabs',
          title: td.title,
          subtitle: td.subtitle,
          keywords: `${td.title} ${td.subtitle} tab jump`,
          icon: td.icon,
          run: () => {
            onClose();
            onJumpTab(td.id);
          },
        });
      }
    }

    // 3. Active Story Characters
    if (activeStory && onJumpTab) {
      for (const char of activeStory.characters) {
        items.push({
          id: `char-${char.id}`,
          group: 'Characters in Story',
          title: char.name,
          subtitle: `${char.role} · ${char.faction} · Affinity ${char.affinity >= 0 ? `+${char.affinity}` : char.affinity}`,
          badge: 'NPC',
          keywords: `${char.name} ${char.role} ${char.faction} ${char.archetype ?? ''} character npc affinity`,
          icon: Users,
          run: () => {
            onClose();
            onJumpTab('codex');
          },
        });
      }

      // 4. Active Story Codex Entries
      for (const entry of activeStory.codex) {
        items.push({
          id: `codex-${entry.id}`,
          group: 'Codex & Lore',
          title: entry.title,
          subtitle: `${entry.category} · ${entry.summary.slice(0, 75)}${entry.summary.length > 75 ? '…' : ''}`,
          badge: entry.category,
          keywords: `${entry.title} ${entry.category} ${entry.summary} ${(entry.keywords ?? []).join(' ')} codex lore`,
          icon: BookOpen,
          run: () => {
            onClose();
            onJumpTab('codex');
          },
        });
      }

      // 5. Active Story Book Chapters
      for (const ch of activeChapters) {
        items.push({
          id: `chapter-${ch.id}`,
          group: 'Book Chapters',
          title: `Vol.${ch.volumeNumber ?? 1} Ch.${ch.chapterNumber}: ${ch.title}`,
          subtitle: `${ch.format} · ${ch.routeLabel || ch.plotDirection}`,
          badge: 'Book',
          keywords: `${ch.title} chapter volume ${ch.volumeNumber ?? 1} ${ch.format} ${ch.routeLabel ?? ''} book proofread`,
          icon: BookOpenText,
          run: () => {
            onClose();
            onJumpTab('book');
          },
        });
      }

      // 6. Active Story Slash Commands (Copies directly to clipboard!)
      for (const cmd of activeStory.slashCommands.filter((c) => c.enabled)) {
        items.push({
          id: `cmd-${cmd.id}`,
          group: 'Slash Commands (Click to Copy)',
          title: cmd.command,
          subtitle: cmd.description,
          badge: 'Copy',
          keywords: `${cmd.command} ${cmd.description} ${cmd.category} slash command`,
          icon: Terminal,
          run: () => {
            void navigator.clipboard?.writeText(cmd.command).catch(() => {});
            onNotify?.(`Copied "${cmd.command}" to clipboard!`);
            onClose();
          },
        });
      }
    }

    // 7. All Saved Stories in Library
    for (const s of stories) {
      const isCurrent = activeStory?.id === s.id;
      items.push({
        id: `story-${s.id}`,
        group: 'Your Stories',
        title: s.blueprint.title,
        subtitle: `Ep. ${s.currentEpisode} · ${s.protagonist.name} · ${s.location}`,
        badge: isCurrent ? 'Current' : 'Open',
        keywords: `${s.blueprint.title} ${s.blueprint.genre} ${s.protagonist.name} ${s.location} story`,
        icon: Library,
        run: () => {
          onClose();
          onOpenStory(s.id);
        },
      });
    }

    // 8. Themes
    for (const theme of SURFACE_THEMES) {
      items.push({
        id: `theme-${theme.id}`,
        group: 'Appearance & Themes',
        title: `Switch Theme: ${theme.label}`,
        subtitle: theme.description,
        badge: 'Theme',
        keywords: `theme color surface dark light mode ${theme.label} ${theme.description}`,
        icon: Palette,
        run: () => {
          setSurface(theme.id);
          onNotify?.(`Switched theme to ${theme.label}.`);
          onClose();
        },
      });
    }

    // 9. Help & Guide Topics
    items.push({
      id: 'help-tour',
      group: 'Guide & Help',
      title: 'Replay 5-Step Welcome Tour',
      subtitle: 'Quick refresher on how ArcKeeper works',
      badge: 'Tour',
      keywords: 'welcome tour guide onboarding tutorial help',
      icon: RotateCcw,
      run: () => {
        onClose();
        onReplayTour();
      },
    });

    for (const topic of HELP_TOPICS) {
      items.push({
        id: `help-${topic.id}`,
        group: 'Guide & Help',
        title: topic.question,
        subtitle: topic.answer.slice(0, 82) + (topic.answer.length > 82 ? '…' : ''),
        badge: 'Guide',
        keywords: `${topic.question} ${topic.keywords.join(' ')} help guide`,
        icon: HelpCircle,
        run: () => {
          onClose();
          onOpenHelp(topic.id);
        },
      });
    }

    return items;
  }, [
    activeChapters,
    activeStory,
    onBackToLibrary,
    onClose,
    onJumpTab,
    onNotify,
    onOpenHelp,
    onOpenStory,
    onOpenWizard,
    onReplayTour,
    onTriggerWorkspaceAction,
    setSurface,
    stories,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Show a clean curated default view when empty
      return allItems.filter((item) =>
        ['Quick Actions', 'Workspace Tabs', 'Your Stories'].includes(item.group)
      );
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return allItems.filter((item) => {
      const hay = `${item.title} ${item.subtitle ?? ''} ${item.group} ${item.keywords}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].run();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  // Group results preserving order
  const grouped = useMemo(() => {
    const map = new Map<string, { item: PaletteItem; flatIndex: number }[]>();
    filtered.forEach((item, flatIndex) => {
      const arr = map.get(item.group) ?? [];
      arr.push({ item, flatIndex });
      map.set(item.group, arr);
    });
    return [...map.entries()];
  }, [filtered]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 px-3 pt-12 backdrop-blur-xs sm:pt-20"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex max-h-[75vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-stone-200 px-4 py-3.5 sm:px-5">
          <Search className="h-5 w-5 shrink-0 text-indigo-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to story, character, codex, chapter, /command, theme, or help..."
            className="flex-1 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden rounded-lg border border-stone-200 bg-stone-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close palette"
            className="rounded-xl p-1 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-2.5 sm:p-3">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-slate-700">No matching results</p>
              <p className="mt-1 text-xs text-slate-500">
                Try searching for a story title, &quot;manga&quot;, &quot;book&quot;,
                &quot;/Inner&quot;, &quot;Midnight&quot;, or &quot;wizard&quot;.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {grouped.map(([groupName, rows]) => (
                <div key={groupName}>
                  <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {groupName}
                  </div>
                  <div className="space-y-0.5">
                    {rows.map(({ item, flatIndex }) => {
                      const Icon = item.icon;
                      const active = flatIndex === selectedIdx;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setSelectedIdx(flatIndex)}
                          onClick={item.run}
                          className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                            active
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'text-slate-800 hover:bg-stone-100'
                          }`}
                        >
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-indigo-50 text-indigo-600'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold sm:text-sm">
                              {item.title}
                            </div>
                            {item.subtitle && (
                              <div
                                className={`truncate text-[11px] ${
                                  active ? 'text-white/80' : 'text-slate-500'
                                }`}
                              >
                                {item.subtitle}
                              </div>
                            )}
                          </div>
                          {item.badge && (
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : 'bg-stone-100 text-slate-600'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                          {active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 opacity-85" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 bg-[#FAF9F6] px-4 py-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              <strong className="font-semibold text-slate-700">↑↓</strong> Navigate
            </span>
            <span>
              <strong className="font-semibold text-slate-700">Enter</strong> Select
            </span>
            <span>
              <strong className="font-semibold text-slate-700">Ctrl+K</strong> Toggle anywhere
            </span>
          </div>
          <span>{filtered.length} result{filtered.length === 1 ? '' : 's'}</span>
        </div>
      </div>
    </div>
  );
}
