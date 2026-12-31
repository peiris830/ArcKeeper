export interface TourStep {
  badge: string;
  title: string;
  body: string;
  tip: string;
}

export interface HelpTopic {
  id: string;
  question: string;
  keywords: string[];
  answer: string;
  steps?: string[];
}

export const WELCOME_TOUR_STEPS: TourStep[] = [
  {
    badge: 'Step 1 of 4 · Pick Your World',
    title: 'Start From a Template or Build Your Own',
    body: 'ArcKeeper is your cloud-synced story studio for anime & light-novel RPGs. Click "Load Starter Template" on the dashboard to try Sovereign of the Void immediately, browse "More Worlds", or create a blank story from scratch.',
    tip: 'Visitors start automatically in Local Preview Mode (saved in your browser). The studio owner can sign in with Google anytime for cross-device Cloud Firestore sync.',
  },
  {
    badge: 'Step 2 of 4 · Zero API Keys Needed',
    title: 'Compile & Paste Into Gemini or Claude',
    body: 'Open any story and click "Copy for AI Chat". Choose "New Story Launch" for Episode 1 or "Resume-in-New-Chat" to continue seamlessly in a fresh chat—even switching between Gemini AI Pro and Claude Pro mid-story!',
    tip: 'ArcKeeper automatically embeds your Blueprint, Character Sheet + d20 modifiers, Affinities, Keyword Codex, World Memories, Active Slash Commands, and the /save JSON schema.',
  },
  {
    badge: 'Step 3 of 4 · Play Like an Interactive Anime',
    title: 'Use Slash Commands, Turn Chips & Live d20 Rolls',
    body: 'While playing in chat, use any of the 26 built-in commands (/Inner, /POVSwitch, /Audience, /Forum, /Relations, /LuckyRoll, /Advance, [OOC: ...]). Open "Turn Chips" in the workspace to stack chips, roll d20 stat checks, and copy your turn in 1 click.',
    tip: 'You can customize, toggle, or add your own slash commands in the "Slash Commands" tab—or install bonus packs from the Command Hub.',
  },
  {
    badge: 'Step 4 of 4 · Sync, Rollback & Branch Timelines',
    title: 'Sync Progress With /save & Never Lose Continuity',
    body: 'When wrapping up a chat session, type /save in Gemini or Claude. Copy the JSON block, click "Import /save" in ArcKeeper to preview exact diffs (items, stats, affinity shifts, new episode recap), and commit with an automatic rollback checkpoint.',
    tip: 'Want to test an alternate choice? Open "Episodes & Checkpoints" and click "Branch Timeline" on any checkpoint to fork a parallel What-If story!',
  },
];

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'start-story',
    question: 'How do I start a story with Gemini or Claude?',
    keywords: ['start', 'launch', 'gemini', 'claude', 'begin', 'new story', 'prompt', 'chat', 'play'],
    answer:
      'ArcKeeper needs zero LLM API keys—it compiles a clean, structured RPG prompt you paste straight into your existing Gemini AI Pro or Claude Pro chat.',
    steps: [
      'Click "Load Starter Template" (or create your own story) and open it.',
      'Click "Copy for AI Chat" in the top bar of the Story Workspace.',
      'Select "New Story Launch Prompt", pick your target AI (Universal, Gemini, or Claude), and click "Copy Prompt to Clipboard".',
      'Paste it as the first message in a new Gemini or Claude chat and start playing!',
    ],
  },
  {
    id: 'save-sync',
    question: 'How does /save syncing and diff preview work?',
    keywords: ['save', 'import', 'sync', 'json', 'checkpoint', 'diff', 'update', 'snapshot'],
    answer:
      'At the end of any play session, typing /save tells Gemini or Claude to output a standardized JSON snapshot of everything that changed.',
    steps: [
      'Type /save in your Gemini or Claude chat and copy the AI’s reply (markdown ```json fences are stripped automatically).',
      'In ArcKeeper, click "Import /save" and paste the reply.',
      'Review the live Diff Preview (HP/stats, new items, affinity shifts, new codex entries, and the Episode Recap).',
      'Click "Commit & Create Checkpoint"—ArcKeeper updates your workspace and saves a timestamped rollback snapshot automatically.',
    ],
  },
  {
    id: 'resume-switch',
    question: 'How do I resume in a new chat or switch between Gemini and Claude?',
    keywords: ['resume', 'switch', 'long chat', 'memory', 'context', 'new chat', 'continue', 'token'],
    answer:
      'Whenever a chat gets long or slow—or if you want to hop from Gemini to Claude (or vice versa)—sync with /save first, then launch a fresh chat with a Resume Prompt.',
    steps: [
      'Run /save in your old chat and import it into ArcKeeper.',
      'Click "Copy for AI Chat" and switch to "Resume-in-New-Chat Prompt".',
      'Optional: set Codex to "Smart: Pinned + Active Keywords" to keep token counts lean.',
      'Paste into a fresh Gemini or Claude chat to continue right from your latest cliffhanger!',
    ],
  },
  {
    id: 'slash-commands',
    question: 'How do Slash Commands and Turn Chips work?',
    keywords: ['slash', 'command', 'chip', 'inner', 'pov', 'audience', 'forum', 'ooc', 'turn', 'hub'],
    answer:
      'ArcKeeper ships with 26 built-in RPG and narrative director commands (like /Inner, /POVSwitch, /Daydream, /Audience, /Forum, /Relations, /Advance, /LuckyRoll, and [OOC: ...]).',
    steps: [
      'Open the "Slash Commands" tab to toggle commands on/off, edit behavior rules, or add custom commands.',
      'Click "Command Hub" inside that tab to 1-click install bonus packs like /BossIntro, /SystemAlert, /Flashback, or /Gacha.',
      'Click "Turn Chips" in the Story Workspace header to tap chips, attach an instant d20 roll, type your action, and copy the composed turn into chat.',
    ],
  },
  {
    id: 'd20-stats',
    question: 'How do stats, d20 modifiers, and dice rolls work?',
    keywords: ['stat', 'd20', 'roll', 'dice', 'modifier', 'hp', 'hud', 'inventory', 'authority', 'skill'],
    answer:
      'Every core stat (STR, DEX, CON, INT, WIS, CHA, LCK, plus any custom stats you add) automatically calculates its d20 modifier using floor((score - 10) / 2).',
    steps: [
      'Open the "Character & HUD" tab to edit Level, HP, Energy, Location, Threat Level, Stats, Authorities/Skills, and Inventory.',
      'Click the dice icon on any stat card to roll 1d20 + modifier and copy the formatted /roll result straight into chat.',
    ],
  },
  {
    id: 'codex-memories',
    question: 'How do Affinity Meters, Keyword Codex, and World Memories work?',
    keywords: ['codex', 'affinity', 'character', 'faction', 'reputation', 'lore', 'keyword', 'memory', 'consequence'],
    answer:
      'The "Codex & Relations" tab tracks the living world so your AI never forgets relationships or past choices.',
    steps: [
      'Characters & Affinity: Track -100 Hostile to +100 Devoted meters, archetypes, speech quirks, GM-only secrets, and Personal Memories.',
      'Keyword Codex: Tag lore/clues/techniques with trigger keywords and Pin essential cards for smart context filtering.',
      'World Memories: Pin major player decisions and consequences—they compile under NEVER FORGET in every prompt.',
    ],
  },
  {
    id: 'rollback-branch',
    question: 'How do Rollbacks and What-If Timeline Branches work?',
    keywords: ['rollback', 'undo', 'branch', 'what-if', 'fork', 'timeline', 'history', 'episode', 'backup', 'export'],
    answer:
      'Every /save import (and every manual "Save Now" checkpoint) stores a full state snapshot in "Episodes & Checkpoints".',
    steps: [
      'Click "Rollback" on any snapshot to restore that exact state (ArcKeeper automatically saves a safety backup first so you never lose progress).',
      'Click "Branch Timeline" on a snapshot (or "Branch" on a Library card) to fork a separate What-If story.',
      'Use "Backup" / "Export JSON" anytime to download a complete portable .json archive of your story, episodes, and snapshots.',
    ],
  },
  {
    id: 'local-vs-cloud',
    question: 'What is Local Preview Mode vs. Cloud Firestore Sync?',
    keywords: ['local', 'cloud', 'firestore', 'firebase', 'login', 'google', 'sync', 'device', 'offline', 'cost'],
    answer:
      'ArcKeeper works immediately in your browser via LocalStorage (Local Preview Mode) with zero account required. Cloud Firestore Sync adds real-time cross-device sync for the studio owner.',
    steps: [
      'Local Preview Mode: Stories save privately in your current browser; use Export/Import JSON to move backups between devices.',
      'Cloud Firestore Sync: Uses offline-first IndexedDB caching (persistentLocalCache) and syncs automatically across desktop and mobile once signed in.',
    ],
  },
  {
    id: 'book-studio',
    question: 'How do I generate and export books in EPUB, PDF, HTML, or Markdown?',
    keywords: ['book', 'epub', 'pdf', 'html', 'markdown', 'export', 'chapter', 'novel', 'screenplay', 'manga', 'cyoa', 'plot'],
    answer:
      'Open the "Book Studio" tab inside any story to adapt your campaign into different formats and plot directions—then export as a real .epub e-book, printable PDF, standalone HTML reader, or Markdown file.',
    steps: [
      'Pick any Format (Light Novel, Epic Novel, Anime Screenplay, Manga Script, CYOA Gamebook, or Visual Novel) and any Plot Direction (Canon Faithful, Dark Twist, Romance Spotlight, Slice-of-Life, Rival POV, or Custom What-If).',
      'Copy the compiled Chapter Prompt into Gemini/Claude (or ask Claude/Gemini directly via ArcKeeper MCP using `prepare_book_adaptation` and `save_book_chapter`).',
      'Save drafted chapters in the Manuscript shelf, then click EPUB 3, Print/PDF, Web Book (.html), or Markdown (.md) to export instantly at $0 cost.',
    ],
  },
  {
    id: 'bgm-art',
    question: 'How do Ambient BGM and /illustrate scene prompts work?',
    keywords: ['bgm', 'music', 'audio', 'sound', 'illustrate', 'image', 'art', 'visual', 'mood'],
    answer:
      'ArcKeeper includes a built-in Web Audio ambient mood synthesizer and a 1-click anime visual prompt builder.',
    steps: [
      'Click "Ambient BGM" in the top navigation bar to play soft synthesized moods (White Void Ethereal, Sunlit Academy, Boss Aura, Twilight Sanctuary).',
      'In the "Overview & Blueprint" tab, use the Quick /illustrate Prompt card to copy a light-novel illustration prompt tailored to your current scene and Visual Style.',
    ],
  },
];

export function findBestHelpTopic(userQuery: string): HelpTopic | null {
  const q = userQuery.trim().toLowerCase();
  if (!q) return null;

  let best: HelpTopic | null = null;
  let bestScore = 0;

  for (const topic of HELP_TOPICS) {
    let score = 0;
    if (topic.question.toLowerCase().includes(q)) score += 6;
    for (const kw of topic.keywords) {
      if (q.includes(kw)) score += 3;
    }
    const words = q.split(/\s+/).filter((w) => w.length > 2);
    for (const w of words) {
      if (topic.question.toLowerCase().includes(w)) score += 2;
      if (topic.answer.toLowerCase().includes(w)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = topic;
    }
  }

  return bestScore >= 2 ? best : null;
}
