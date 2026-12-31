export interface TourStep {
  badge: string;
  title: string;
  body: string;
  tip: string;
}

export type HelpCategory = 'start' | 'play' | 'books' | 'safety';

export interface HelpTopic {
  id: string;
  category: HelpCategory;
  question: string;
  keywords: string[];
  answer: string;
  steps?: string[];
  followUpIds?: string[];
}

export interface GuidedPlaybook {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  steps: { title: string; detail: string }[];
}

export const WELCOME_TOUR_STEPS: TourStep[] = [
  {
    badge: 'Step 1 of 5 · Zero Stress Start',
    title: 'You Only Need 3 Buttons to Begin',
    body: 'ArcKeeper packs a lot of power, so start simple! On the Library Dashboard, click "Load Starter Template" (Sovereign of the Void) — or "New Story" — and open it. You do NOT need to fill out every tab before playing.',
    tip: 'No account or API keys needed to explore: visitors start automatically in private browser Local Preview Mode.',
  },
  {
    badge: 'Step 2 of 5 · Play Inside Gemini or Claude',
    title: 'Copy Your Prompt Into Any AI Chat',
    body: 'Inside a story, click "Copy for AI Chat" and paste the prompt into a new Gemini AI Pro or Claude Pro chat. ArcKeeper automatically injects your character sheet, d20 stats, cast affinities, codex, slash commands, and Pro Proofreading & Imaginative Craft rules.',
    tip: 'You can even switch between Gemini and Claude mid-story without losing continuity!',
  },
  {
    badge: 'Step 3 of 5 · Seamless Sync & Safety',
    title: 'Type /save in Chat, Then Import Back',
    body: 'When finishing a play session (or when a chat gets long), send /save to Gemini or Claude. Paste the JSON reply into "Import /save" to preview exact diffs (items, stats, affinity changes, episode recap) and save a timestamped rollback checkpoint.',
    tip: 'Want to test another choice? Click "Branch Timeline" on any checkpoint to fork a parallel What-If story.',
  },
  {
    badge: 'Step 4 of 5 · Books, Web Novels & Illustrated Manga',
    title: 'Turn Your Story Into Real Books & Manga',
    body: 'Open the "Book Studio" tab to adapt your story into a Light Novel, Serialized Web Novel, Epic Novel, Anime Screenplay, CYOA Gamebook, or a 10-page Illustrated Manga Mini-Volume — complete with built-in Proofreading and 1-click .epub, .pdf, .cbz, .html, and .md export!',
    tip: 'Long books and multi-volume series auto-split into context-safe sequential prompts so AI chats never cut off mid-chapter.',
  },
  {
    badge: 'Step 5 of 5 · Make It Yours',
    title: 'Themes, Ambient BGM & Always-Here Help',
    body: 'Use the top bar to switch between 4 Surface Themes (including Warm Parchment & Midnight Dark Mode), 5 Accent Color Schemes, and soft Ambient BGM. Whenever you feel unsure, click "Need Help?" in the bottom-right corner for guided playbooks or Q&A.',
    tip: 'Click "Start Creating" below — you can replay this tour anytime from the Guide drawer.',
  },
];

export const GUIDED_PLAYBOOKS: GuidedPlaybook[] = [
  {
    id: 'playbook-first-rpg',
    badge: '2 Minutes',
    title: 'Play Your First RPG Session',
    subtitle: 'Go from zero to playing an anime RPG inside Gemini or Claude.',
    steps: [
      {
        title: 'Load a world',
        detail: 'On the Library Dashboard, click "Load Starter Template" (Sovereign of the Void) or pick one under "More Worlds".',
      },
      {
        title: 'Copy Launch Prompt',
        detail: 'Click "Copy for AI Chat" → leave "New Story Launch Prompt" selected → click "Copy Prompt to Clipboard".',
      },
      {
        title: 'Play & direct scenes',
        detail: 'Paste into Gemini or Claude. Use "Turn Chips" in ArcKeeper whenever you want to stack slash commands like /Inner, /POVSwitch, /Audience, or a quick d20 stat roll.',
      },
      {
        title: 'Sync progress with /save',
        detail: 'When done playing, type /save in chat, copy the JSON block, click "Import /save" in ArcKeeper, review the diff, and commit.',
      },
    ],
  },
  {
    id: 'playbook-publish-book',
    badge: 'EPUB / PDF / HTML',
    title: 'Generate & Export a Book or Web Novel',
    subtitle: 'Adapt any story into a polished book, web novel, or multi-volume series.',
    steps: [
      {
        title: 'Open Book Studio',
        detail: 'Inside your story, click the "Book Studio" tab and pick a Scope: Single Chapter, Whole Finished Book, or Multi-Volume Series.',
      },
      {
        title: 'Pick Format & Plot Direction',
        detail: 'Choose Light Novel, Serialized Web Novel, Epic Novel, Screenplay, or CYOA — plus Canon Faithful, Dark Twist, Romance Spotlight, or Custom What-If (and optional Alternate Endings).',
      },
      {
        title: 'Run Prompt Queue & Bulk Import',
        detail: 'Copy Prompt 1 into Gemini/Claude. Paste the reply into "Paste / Bulk Import Chapters" (it auto-splits multiple ## Chapter and ## Path headings!). If multi-part, paste the AI’s [CONTINUITY HANDOFF] into the Bridge box before copying Prompt 2.',
      },
      {
        title: 'Proofread & Export',
        detail: 'Click "Proofread & Edit" on any chapter to check pacing & auto-polish typography, then click EPUB 3, Print/PDF, Web Book (.html), or Markdown (.md).',
      },
    ],
  },
  {
    id: 'playbook-manga',
    badge: 'CBZ / PDF / Reader',
    title: 'Create a 10-Page Illustrated Manga Mini-Volume',
    subtitle: 'Follow Gemini’s optimal batch workflow for consistent manga pages.',
    steps: [
      {
        title: 'Switch to Illustrated Manga Studio',
        detail: 'Open the "Book Studio" tab and click "Illustrated Manga Studio (.CBZ / PDF)" at the top.',
      },
      {
        title: 'Run Turn 1 (Cast Lock + Cover)',
        detail: 'Pick 10 pages, Full-Color or B&W Screentone, and copy Turn 1 into Gemini to generate the storyboard script, Character Reference Sheet, and Volume Cover.',
      },
      {
        title: 'Run Turns 2–5 (2–3 Pages per Batch)',
        detail: 'In the same Gemini chat, copy Turn 2, Turn 3, etc. sequentially so Gemini stays locked to your Character Reference Sheet without outfit drift or typos.',
      },
      {
        title: 'Assemble & Export',
        detail: 'Download the images and drag-and-drop them into the Manga Volume Assembler on the right. Mark the Cover, reorder pages if needed, and export .CBZ, Manga PDF, or Interactive Manga Reader (.html).',
      },
    ],
  },
  {
    id: 'playbook-safety',
    badge: 'Zero Data Loss',
    title: 'Back Up, Roll Back, or Fork a What-If Story',
    subtitle: 'Keep your stories safe and experiment freely without fear.',
    steps: [
      {
        title: 'Check your sync badge',
        detail: 'Green "Firestore Sync" = backed up in Google Cloud across devices. Blue "Local Preview" = stored in this browser only.',
      },
      {
        title: 'Roll back or branch anytime',
        detail: 'Open "Episodes & Checkpoints" to inspect any saved checkpoint, Rollback (auto-saves a safety backup first), or Branch Timeline into a parallel What-If story.',
      },
      {
        title: 'Export a permanent .json backup',
        detail: 'Click "Export Backup" / "Export JSON" to download one portable file containing your story, episodes, chapters, and checkpoints.',
      },
    ],
  },
];

export const WORKSPACE_TAB_MAP = [
  {
    name: 'Overview & Blueprint',
    purpose: 'Edit title, genre, tone, bright visual style, premise, power system, language, POV, and grab quick /illustrate prompts.',
  },
  {
    name: 'Character & HUD',
    purpose: 'Manage your protagonist’s HP, Energy, Location, Stats (auto d20 modifiers + instant dice roller), Authorities/Skills, and Inventory.',
  },
  {
    name: 'Codex & Relations',
    purpose: 'Track NPC Affinity meters (-100 to +100) + personal memories, Factions, Keyword Lorebook cards, and pinned World Consequences.',
  },
  {
    name: 'Episodes & Checkpoints',
    purpose: 'Read episode recaps, active plot threads, pinned favorite scenes, and Rollback or Branch any saved /save checkpoint.',
  },
  {
    name: 'Book Studio',
    purpose: 'Generate Single Chapters, Whole Books, Multi-Volume Series, Web Novels, or Illustrated Manga, proofread prose, and export .epub / .pdf / .cbz / .html / .md.',
  },
  {
    name: 'Slash Commands',
    purpose: 'Toggle, edit, or create custom slash commands (/Inner, /POVSwitch, /Audience, etc.) and install bonus packs from the Command Hub.',
  },
];

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'overwhelmed-start',
    category: 'start',
    question: 'I feel overwhelmed — what is the simplest 60-second way to start?',
    keywords: ['overwhelmed', 'confused', 'beginner', 'new', 'first time', 'lost', 'how to use', 'simple', 'quick start', 'where to start'],
    answer:
      'Totally normal — you can ignore 80% of the tabs at first! Just do these 3 clicks to see the whole magic loop in under a minute:',
    steps: [
      'On the Library Dashboard, click "Story Wizard" (builds a custom world in 4 quick steps) or "Starter Template" (loads Sovereign of the Void pre-filled).',
      'Inside the story, click "Copy for AI Chat" → "Copy Prompt to Clipboard", and paste it into Gemini or Claude.',
      'Tip: Press Ctrl+K (or click "Quick Jump" in the top bar) anytime to search stories, characters, chapters, slash commands, themes, or help guides in 1 second!',
    ],
    followUpIds: ['save-sync', 'slash-commands', 'book-studio'],
  },
  {
    id: 'start-story',
    category: 'start',
    question: 'How do I start a story with Gemini or Claude?',
    keywords: ['start', 'launch', 'gemini', 'claude', 'begin', 'new story', 'prompt', 'chat', 'play', 'api key'],
    answer:
      'ArcKeeper needs zero LLM API keys—it compiles a clean, structured RPG prompt you paste straight into your existing Gemini AI Pro or Claude Pro chat.',
    steps: [
      'Click "Story Wizard" or "Starter Template" and open your story.',
      'Click "Copy for AI Chat" in the Story Workspace header.',
      'Pick "New Story Launch" (manual chat) OR "MCP Live Command" (compact ~120-token prompt if Claude/Gemini is connected to your ArcKeeper MCP server!).',
      'Paste as your first message in Gemini or Claude and play! Book Studio, Manga Studio, and Worldbuilding Blueprint also include 1-click "Copy MCP Command" buttons.',
    ],
    followUpIds: ['save-sync', 'resume-switch'],
  },
  {
    id: 'save-sync',
    category: 'play',
    question: 'How does /save syncing and diff preview work?',
    keywords: ['save', 'import', 'sync', 'json', 'checkpoint', 'diff', 'update', 'snapshot'],
    answer:
      'At the end of any play session, typing /save tells Gemini or Claude to output a strict JSON snapshot of everything that happened.',
    steps: [
      'Type /save in your Gemini or Claude chat and copy the AI’s reply (markdown ```json fences are stripped automatically).',
      'In ArcKeeper, click "Import /save" and paste the reply.',
      'Inspect the live Diff Preview (HP/stats, new items, affinity shifts, codex entries, and Episode Recap).',
      'Click "Commit & Create Checkpoint"—ArcKeeper updates every tab and stores a timestamped rollback snapshot.',
    ],
    followUpIds: ['resume-switch', 'rollback-branch'],
  },
  {
    id: 'resume-switch',
    category: 'play',
    question: 'How do I resume in a new chat or switch between Gemini and Claude?',
    keywords: ['resume', 'switch', 'long chat', 'memory', 'context', 'new chat', 'continue', 'token'],
    answer:
      'Whenever a chat gets long—or whenever you want to switch from Gemini to Claude (or vice versa)—sync with /save first, then open a fresh chat with a Resume Prompt.',
    steps: [
      'Run /save in your current chat and import it into ArcKeeper.',
      'Click "Copy for AI Chat" and switch to "Resume-in-New-Chat Prompt".',
      'Tip: Switch Codex to "Smart: Pinned + Active Keywords" to keep token counts compact.',
      'Paste into a fresh Gemini or Claude chat to continue right from your cliffhanger!',
    ],
    followUpIds: ['codex-memories', 'save-sync'],
  },
  {
    id: 'slash-commands',
    category: 'play',
    question: 'How do Slash Commands, Command Hub, and Turn Chips work?',
    keywords: ['slash', 'command', 'chip', 'inner', 'pov', 'audience', 'forum', 'ooc', 'turn', 'hub', 'daydream'],
    answer:
      'ArcKeeper includes 26 anime RPG & narrative director commands (/Inner, /POVSwitch, /Daydream, /Audience, /Forum, /Relations, /Advance, /LuckyRoll, [OOC: ...], etc.) compiled straight into your prompt.',
    steps: [
      'Just type any command directly in Gemini/Claude (e.g., `/Inner` to peek into an NPC’s raw thoughts, or `/Audience` to watch imaginary viewers react).',
      'Click "Turn Chips" in the workspace header to tap chips, roll an instant d20 stat check, add your action, and copy the whole turn in 1 click.',
      'Visit the "Slash Commands" tab to toggle/edit commands or open "Command Hub" to install bonus packs (/BossIntro, /SystemAlert, /Gacha, /Flashback).',
    ],
    followUpIds: ['d20-stats', 'codex-memories'],
  },
  {
    id: 'd20-stats',
    category: 'play',
    question: 'How do stats, d20 modifiers, and dice rolls work?',
    keywords: ['stat', 'd20', 'roll', 'dice', 'modifier', 'hp', 'hud', 'inventory', 'authority', 'skill'],
    answer:
      'Every core stat (STR, DEX, CON, INT, WIS, CHA, LCK, plus custom stats you add) auto-calculates its d20 modifier using floor((score - 10) / 2).',
    steps: [
      'Open "Character & HUD" to edit Level, HP, Energy, Location, Threat Level, Stats, Authorities/Skills, and Inventory.',
      'Click the dice icon on any stat card (or inside Turn Chips) to roll 1d20 + modifier and copy the formatted /roll result into chat.',
    ],
    followUpIds: ['slash-commands'],
  },
  {
    id: 'codex-memories',
    category: 'play',
    question: 'How do Affinity Meters, Keyword Codex, and World Memories work?',
    keywords: ['codex', 'affinity', 'character', 'faction', 'reputation', 'lore', 'keyword', 'memory', 'consequence', 'secret'],
    answer:
      'The "Codex & Relations" tab keeps your world alive so Gemini and Claude never forget relationships, secrets, or past choices.',
    steps: [
      'Characters & Affinity Graph: Manage -100 Hostile to +100 Devoted meters, hidden GM secrets, and Personal Memories—or open the interactive "Affinity Graph" view to inspect Affinity Rings, Faction Clusters, and drag sliders live!',
      'Keyword Codex, Worldbuilding Blueprint & World Map: Tag lore, economy/currencies, sensory locations, politics, culture, bestiary, and artifacts across 11 categories, open "World Map" to upload a map and drop clickable pins linked to your Codex + Hero position, or click "Worldbuilding Blueprint" to check your 10-pillar depth meter!',
      'World Memories: Pin big player decisions & consequences — they compile under NEVER FORGET in every prompt.',
    ],
    followUpIds: ['resume-switch'],
  },
  {
    id: 'book-studio',
    category: 'books',
    question: 'How do I generate a Light Novel, Web Novel, or Whole Book (EPUB/PDF)?',
    keywords: ['book', 'web novel', 'light novel', 'epub', 'pdf', 'html', 'markdown', 'export', 'chapter', 'novel', 'screenplay', 'cyoa', 'plot', 'direction'],
    answer:
      'Open the "Book Studio" tab inside any story to turn your RPG into a full book or serialized web novel in 7 formats and 6 plot directions — then export to .epub, PDF, .html, or .md at $0 cost.',
    steps: [
      'Pick a Scope: Single Chapter, Whole Finished Book, or Multi-Volume Series (up to 60 chapters/volume and 12 volumes, with a live page-count estimator!).',
      'Pick any Format (Light Novel, Serialized Web Novel, Epic Novel, Anime Screenplay, Manga Script, CYOA Gamebook, Visual Novel) and Plot Direction (Canon Faithful, Dark Twist, Romance Spotlight, Slice-of-Life, Rival POV, or Custom What-If).',
      'Optionally toggle "Branching Story Paths & Alternate Endings" to generate Path A / Path B / Secret Ending finales.',
      'Copy the prompt(s) into Gemini or Claude, paste the output into "Paste / Bulk Import Chapters", run a 1-click Continuity Audit to catch name typos & cast gaps, enjoy chapters in Cozy Reader & Audiobook Mode, or export EPUB 3, Print/PDF, Web Book (.html), Markdown (.md), or a Playable CYOA Web Game (.html)!',
    ],
    followUpIds: ['multi-volume-queue', 'proofreader-guide', 'manga-studio'],
  },
  {
    id: 'multi-volume-queue',
    category: 'books',
    question: 'How do Multi-Volume Prompt Queues and Continuity Bridges work?',
    keywords: ['volume', 'multi-volume', 'queue', 'split', 'truncation', 'cut off', 'handoff', 'bridge', 'long book', 'bulk import', 'pages'],
    answer:
      'AI chats have a per-reply output limit (~3,500–4,500 words). When you request a whole book or multi-volume series, ArcKeeper automatically splits it into safe sequential prompts so chapters never get rushed or cut off.',
    steps: [
      'Copy Prompt 1/N into Gemini or Claude and let it finish writing those chapters.',
      'Paste the AI’s reply into "Paste / Bulk Import Chapters" — ArcKeeper auto-splits every `## Chapter N` and `## Path A/B` heading and strips the handoff footer.',
      'Copy the short `[CONTINUITY HANDOFF]` paragraph from the bottom of the AI’s reply into the "Continuity Handoff Bridge" box in ArcKeeper before copying Prompt 2/N (even in a brand-new chat!).',
      'In the Export panel, export either the full Omnibus or any individual Volume (Volume 1 Only, Volume 2 Only, etc.).',
    ],
    followUpIds: ['book-studio', 'proofreader-guide'],
  },
  {
    id: 'manga-studio',
    category: 'books',
    question: 'How do I create an Illustrated Manga Mini-Volume (.CBZ / PDF / Reader)?',
    keywords: ['manga', 'comic', 'cbz', 'illustrated', 'images', 'cover', 'screentone', 'webtoon', 'panels', 'pages', 'reference sheet'],
    answer:
      'Inside "Book Studio", switch to "Illustrated Manga Studio (.CBZ / PDF)" to use Gemini’s 10-page illustrated mini-volume batch workflow — 100% locally in your browser at $0 cloud cost.',
    steps: [
      'Choose Volume #, Page Count (10 pages is the sweet spot), Batch Size (2–3 pages/turn), Art Finish (Full-Color, B&W Screentone, or Vertical Webtoon), and Reading Flow (RTL or LTR).',
      'Copy Turn 1 into Gemini to generate the full storyboard script, a Character Reference Sheet (locks faces & outfits), and the Volume Cover.',
      'In the same Gemini chat, run Turn 2, Turn 3, etc. (2–3 pages per batch) so character appearance and speech bubbles stay crisp and typo-free.',
      'Download the generated images, drag-and-drop them into the Manga Volume Assembler on the right (or click "Design Manga Cover" to compose a custom Tankōbon cover with volume stamp!), reorder pages if needed, and export .CBZ, Full-Bleed Manga PDF, or Interactive Manga Reader (.html)!',
    ],
    followUpIds: ['book-studio', 'bgm-art'],
  },
  {
    id: 'proofreader-guide',
    category: 'books',
    question: 'How do the Built-In Proofreader and AI Senior Editor passes work?',
    keywords: ['proofread', 'proofreader', 'editor', 'grammar', 'typo', 'polish', 'quality', 'imaginative', 'edit', 'readability', 'crutch'],
    answer:
      'Pro Proofreading & Imaginative Craft rules are automatically active in every RPG, Book, Web Novel, and Manga prompt — plus every saved chapter has an offline Proofreader Inspector right on its card!',
    steps: [
      'Open "Book Studio" and click "Proofread & Edit" on any saved chapter card.',
      'Review instant offline metrics (reading time, pacing badge, dialogue %, unmatched quotes, duplicate words, walls of text >95 words, and filler crutch words).',
      'Click "Auto-Polish Typography" for instant 1-click spacing, em-dash, and duplicate-word cleanup.',
      'For deeper editing, pick an AI Editor Pass (default: "Pro Proofread + Imaginative Elevation") and click "Copy AI Proofreader Prompt" to send to Gemini/Claude!',
    ],
    followUpIds: ['book-studio', 'multi-volume-queue'],
  },
  {
    id: 'rollback-branch',
    category: 'safety',
    question: 'How do Rollbacks, What-If Branches, and JSON Backups work?',
    keywords: ['rollback', 'undo', 'branch', 'what-if', 'fork', 'timeline', 'history', 'episode', 'backup', 'export', 'restore'],
    answer:
      'Every /save import and manual "Save Now" creates a full state snapshot in "Episodes & Checkpoints" so you can experiment fearlessly.',
    steps: [
      'Rollback: Click "Rollback" on any snapshot to restore that exact point (ArcKeeper auto-saves a safety backup of your current state first!).',
      'Multiverse Branch Tree: Click "Branch Timeline" on any checkpoint to fork a What-If story, then inspect your visual Episode rail & connected branches in "Episodes & Checkpoints" or switch the Library to "Multiverse Tree" view.',
      'JSON Backup: Click "Export Backup" / "Export JSON" anytime to download a complete portable archive of your story, episodes, chapters, and checkpoints.',
    ],
    followUpIds: ['local-vs-cloud'],
  },
  {
    id: 'local-vs-cloud',
    category: 'safety',
    question: 'Where is my data saved (Local Preview vs. Cloud Sync) and can I lose it?',
    keywords: ['local', 'cloud', 'firestore', 'firebase', 'login', 'google', 'sync', 'device', 'offline', 'cost', 'lose', 'data', 'private', 'saved'],
    answer:
      'Check the badge in the top-right bar: blue "Local Preview" saves in your current browser’s LocalStorage ($0 cost, no account needed), while green "Firestore Sync" syncs to Google Cloud across devices for the studio owner.',
    steps: [
      'In Local Preview Mode: clearing browser cookies/site data or switching devices won’t carry stories over — use "Export JSON" anytime to keep permanent offline backups or transfer devices!',
      'In Firestore Sync Mode: stories, episodes, snapshots, and unlimited book chapters are replicated in Google Cloud plus cached offline in IndexedDB.',
      'Privacy: Your cloud stories are strictly locked to the owner account; public visitors always stay in their own isolated browser sandbox.',
    ],
    followUpIds: ['rollback-branch'],
  },
  {
    id: 'bgm-art',
    category: 'start',
    question: 'How do Themes, Color Schemes, Ambient BGM, and /illustrate work?',
    keywords: ['theme', 'dark', 'mode', 'color', 'scheme', 'parchment', 'sakura', 'bgm', 'music', 'audio', 'sound', 'illustrate', 'art', 'visual', 'mood'],
    answer:
      'Customize your studio atmosphere in 1 click right from the top navigation bar — all 100% client-side and saved in your browser.',
    steps: [
      'Theme button (palette icon): Mix 4 Surface Themes (Bright Alabaster, Warm Parchment, Sakura Daylight, Midnight Novel Dark Mode) with 5 Accent Color Schemes.',
      'Ambient BGM button (speaker icon): Play soft synthesized anime/LN mood soundscapes (White Void Ethereal, Sunlit Academy, Boss Aura, Twilight Sanctuary).',
      'Quick /illustrate Prompt: Inside "Overview & Blueprint", copy an anime scene illustration prompt tailored to your story’s Visual Style and current location.',
    ],
    followUpIds: ['manga-studio', 'overwhelmed-start'],
  },
];

export function findBestHelpTopic(userQuery: string): HelpTopic | null {
  const q = userQuery.trim().toLowerCase();
  if (!q) return null;

  let best: HelpTopic | null = null;
  let bestScore = 0;

  for (const topic of HELP_TOPICS) {
    let score = 0;
    if (topic.question.toLowerCase().includes(q)) score += 7;
    for (const kw of topic.keywords) {
      if (q.includes(kw)) score += 4;
    }
    const words = q.split(/[^a-z0-9/]+/).filter((w) => w.length > 2);
    for (const w of words) {
      if (topic.keywords.some((kw) => kw.includes(w) || w.includes(kw))) score += 2.5;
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
