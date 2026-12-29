import type { SlashCommand } from '../types/story';

export const DEFAULT_SLASH_COMMANDS: SlashCommand[] = [
  // Core RPG Commands (12)
  {
    id: 'cmd_r',
    command: 'R',
    description: 'Retry / Rewrite the last response with better pacing or tone.',
    behaviorRule:
      'Regenerate your previous narrative response from scratch while preserving canonical state, sharpening anime light-novel pacing, emotional subtext, and vivid sensory detail.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_ooc',
    command: '[OOC: ...]',
    description: 'Out-of-Character director note or adjustment without breaking immersion.',
    behaviorRule:
      'Treat anything enclosed in [OOC: ...] as direct authorial/GM direction. Acknowledge briefly out-of-character only if asked; otherwise seamlessly apply the guidance to the next narrative beat.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_status',
    command: '/status',
    description: 'Render the live RPG Character Sheet, HUD, Location, and Threat Level.',
    behaviorRule:
      'Output a crisp, cleanly formatted light-novel RPG status window showing Name, Title, Level, HP, Energy, Location, Threat Level, Core Stats with d20 modifiers, Active Authorities/Skills, and active status effects.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_codex',
    command: '/codex',
    description: 'Inspect unlocked lore, mysteries, clues, and techniques.',
    behaviorRule:
      'Summarize currently known Codex entries (or zoom in on a requested topic) categorized into Lore, Clues, Techniques, Locations, and Artifacts without spoiling unrevealed secrets.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_inventory',
    command: '/inventory',
    description: 'Display equipped gear, relics, consumables, and currency.',
    behaviorRule:
      'List all carried and equipped items with quantities, short anime item flavor descriptions, and notable passive effects.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_affinity',
    command: '/affinity',
    description: 'Inspect a specific character’s affinity meter and emotional standing.',
    behaviorRule:
      'Show the requested character’s (or present characters’) current affinity score (-100 Hostile to +100 Devoted), emotional tier, recent memory triggers, and subtle body-language cues.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_roll',
    command: '/roll',
    description: 'Perform a d20 skill or authority check with protagonist modifiers.',
    behaviorRule:
      'Roll 1d20 (or use the player’s provided roll), add the relevant protagonist stat modifier, compare against a fair DC, display the breakdown, and narrate the dramatic consequence.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_illustrate',
    command: '/illustrate',
    description: 'Generate an anime light-novel scene illustration prompt (or image).',
    behaviorRule:
      'Pause narrative progression and output a detailed anime light-novel key visual prompt (or generate the image if capable) matching the story’s bright, luminous Visual Style, depicting the exact current moment, lighting, and character expressions.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_animate',
    command: '/animate',
    description: 'Describe a sakuga anime storyboard / camera cut of the last moment.',
    behaviorRule:
      'Break down the previous beat as a 6-10 second high-budget anime sakuga cut: camera angles, impact frames, lighting bloom, sound effects, and motion choreography.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_bgm',
    command: '/bgm',
    description: 'Recommend or shift the scene’s anime OST background music cue.',
    behaviorRule:
      'Describe the ideal anime soundtrack cue for the current scene (instrumentation, tempo, mood, and a recognizable stylistic vibe) and note how the music swells with the tension.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_recap',
    command: '/recap',
    description: 'Compile a "Previously On..." anime episode recap & active threads.',
    behaviorRule:
      'Deliver a punchy anime "Previously On..." narrator recap covering the current arc, key player decisions, unresolved mysteries, and immediate stakes.',
    category: 'core',
    enabled: true,
  },
  {
    id: 'cmd_save',
    command: '/save',
    description: 'Export the strict ArcKeeper SaveSnapshot JSON block for syncing.',
    behaviorRule:
      'Output ONLY a single valid fenced ```json ... ``` block adhering strictly to the ArcKeeper SaveSnapshot JSON Contract (no prose inside the fence, valid double-quoted JSON, complete upserts for characters, factions, codex, HUD, inventory, and episodeRecap).',
    category: 'core',
    enabled: true,
  },

  // Narrative & OOC / Isekai Zero Commands (14)
  {
    id: 'cmd_relations',
    command: '/Relations',
    description: 'Map who feels what about me right now.',
    behaviorRule:
      'Present a structured Relationship Web of all relevant characters, showing their Affinity (-100 to +100), current emotional attitude toward the protagonist, unspoken tensions, and how they view each other.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_reputation',
    command: '/Reputation',
    description: 'How each group in this world currently sees me.',
    behaviorRule:
      'Summarize how every major faction, guild, kingdom, or order currently perceives the protagonist (reputation score, stance, circulating rumors, and looming political reactions).',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_admirer',
    command: '/Admirer',
    description: 'Someone new shows up and takes an interest in you.',
    behaviorRule:
      'Organically introduce a compelling new character into the current location who takes immediate curiosity, awe, rivalry, or romantic interest in the protagonist—complete with distinct visual design, quirk, and hook.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_povswitch',
    command: '/POVSwitch',
    description: 'Replay the last scene through another character’s eyes.',
    behaviorRule:
      'Rewrite the most recent scene strictly from the internal perspective of another character present (or specified), revealing how they interpreted the protagonist’s words, aura, and actions.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_inner',
    command: '/Inner',
    description: 'Show the character’s inner thoughts.',
    behaviorRule:
      'Pause the scene momentarily to reveal the unfiltered, raw internal monologue of the focal NPC(s) right at this second—contrasting their composed exterior with their true feelings.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_daydream',
    command: '/Daydream',
    description: 'The character’s private fantasy about you, unfiltered.',
    behaviorRule:
      'Briefly slip into the focal character’s private, unguarded daydream or idealized future scenario involving the protagonist, tailored accurately to their personality and current affinity tier, before snapping back to reality.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_audience',
    command: '/Audience',
    description: 'Imaginary viewers react to the scene you just played.',
    behaviorRule:
      'Display a lively anime episode discussion / live stream chat ("danmaku" / episode thread) of imaginary viewers reacting to the scene that just unfolded, quoting hype lines, shipping characters, and theorizing wildly.',
    category: 'meta',
    enabled: true,
  },
  {
    id: 'cmd_forum',
    command: '/Forum',
    description: 'See what an anonymous board is saying about this.',
    behaviorRule:
      'Generate an in-universe (or meta-anime) anonymous message board thread with numbered posts, wild rumors, eyewitness exaggerations, and heated debates reacting to the protagonist’s latest exploits.',
    category: 'meta',
    enabled: true,
  },
  {
    id: 'cmd_diary',
    command: '/Diary',
    description: 'Write today’s diary entry.',
    behaviorRule:
      'Write a dated, first-person diary entry from either the protagonist or a specified companion reflecting on today’s events, hidden doubts, and emotional highlights.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_continue',
    command: '/Continue',
    description: 'Move the scene forward without speaking for me.',
    behaviorRule:
      'Advance the scene naturally through NPC actions, dialogue, and environmental changes while NEVER hijacking the protagonist’s speech, inner decisions, or actions.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_advance',
    command: '/Advance',
    description: 'Break the lull — drop a new event into the scene.',
    behaviorRule:
      'Inject an immediate, high-momentum catalyst into the scene (an unexpected messenger, sudden anomaly, rival ambush, or shocking revelation) to raise stakes and break any pacing lull.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_transform',
    command: '/Transform',
    description: 'Turn a character into something else and play it out.',
    behaviorRule:
      'Trigger a dramatic physical, magical, conceptual, or comedic transformation on the target character (or protagonist) fitting the world’s logic, and immediately play out everyone’s startled reactions.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_luckyroll',
    command: '/LuckyRoll',
    description: 'Roll the dice — luck decides what happens next.',
    behaviorRule:
      'Roll a Fate/Luck d20 (factoring in LCK modifier): 1–4 triggers a chaotic complication, 5–10 a mixed twist, 11–16 a fortunate break, 17–19 a major windfall, and 20 a miraculous anime protagonist moment. Narrate the outcome immediately.',
    category: 'narrative',
    enabled: true,
  },
  {
    id: 'cmd_ending',
    command: '/Ending',
    description: 'Close the story with the ending my choices earned.',
    behaviorRule:
      'Bring the current arc or campaign to a resonant, light-novel finale epilogue earned strictly by the protagonist’s choices, affinities, and world consequences—complete with character epilogue cards and a final title card.',
    category: 'narrative',
    enabled: true,
  },
];

/**
 * OOC Slash Command Hub — Extra community-style command packs users can install in 1 click.
 */
export const COMMAND_HUB_PACK: Omit<SlashCommand, 'id' | 'enabled'>[] = [
  {
    command: '/BossIntro',
    description: 'Trigger a dramatic anime boss title card & threat aura.',
    behaviorRule:
      'Introduce the looming adversary with an iconic light-novel title card, epithet, visible mana/aura distortion, and a breakdown of the terrifying pressure they exert on the room.',
    category: 'narrative',
  },
  {
    command: '/SystemAlert',
    description: 'Fire a glowing isekai System notification or hidden quest.',
    behaviorRule:
      'Display a crisp translucent [SYSTEM NOTIFICATION] box announcing a newly unlocked Title, Hidden Quest, Skill Evolution, or World Announcement triggered by recent deeds.',
    category: 'meta',
  },
  {
    command: '/Flashback',
    description: 'Cut to a poignant anime flashback revealing hidden backstory.',
    behaviorRule:
      'Temporarily shift to a sepia/sunlit flashback scene revealing a pivotal memory of the focal character or world history that recontextualizes the current confrontation.',
    category: 'narrative',
  },
  {
    command: '/Timeskip',
    description: 'Montage forward in time and summarize off-screen changes.',
    behaviorRule:
      'Advance the timeline by the requested duration (days, weeks, or months) using an atmospheric light-novel montage, updating character growth, rumors, and political shifts.',
    category: 'narrative',
  },
  {
    command: '/Interlude',
    description: 'Cut away to villains or distant allies plotting off-screen.',
    behaviorRule:
      'Deliver a dramatic "Meanwhile..." light-novel interlude from the perspective of an unseen rival, royal court, or antagonist reacting to news of the protagonist.',
    category: 'narrative',
  },
  {
    command: '/Whisper',
    description: 'Receive a secret telepathic hint or intuition whisper.',
    behaviorRule:
      'Offer a subtle, atmospheric in-character intuition or Authority whisper highlighting one hidden detail in the scene that an ordinary observer would miss.',
    category: 'narrative',
  },
  {
    command: '/Gacha',
    description: 'Invoke a fate/relic summon pull with rarity tiers.',
    behaviorRule:
      'Perform an in-world Fate Summon / Relic Appraisal roll (Common → Rare → SR → SSR → EX-Tier) with dramatic visual buildup, awarding an item, blessing, or quirky encounter.',
    category: 'meta',
  },
  {
    command: '/TimelineAudit',
    description: 'Audit continuity, unresolved promises, and foreshadowing.',
    behaviorRule:
      'Perform an out-of-character continuity audit listing active promises, unresolved clues, character locations, and upcoming deadlines to keep long-running arcs airtight.',
    category: 'meta',
  },
];
