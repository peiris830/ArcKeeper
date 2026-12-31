import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  buildChapterRecordForUpsert,
  buildNewStoryFromInput,
  compileMcpBookAdaptationBrief,
  compileMcpMangaVolumeBrief,
  compileMcpProofreadBrief,
  compileMcpStoryContext,
} from '../engine/storyEngine.js';
import type { AdminStoryRepo } from '../firebase/adminRepo.js';
import { calcD20Modifier, formatModifier, getAffinityLabel } from '../types.js';

const abilitySchema = z.union([
  z.string(),
  z.object({
    name: z.string(),
    tier: z.string().optional(),
    description: z.string().optional(),
    cost: z.string().optional(),
  }),
]);

const inventorySchema = z.union([
  z.string(),
  z.object({
    name: z.string(),
    quantity: z.number().optional(),
    category: z.string().optional(),
    description: z.string().optional(),
    equipped: z.boolean().optional(),
  }),
]);

const bookFormatEnum = z.enum([
  'light-novel',
  'web-novel',
  'epic-novel',
  'anime-screenplay',
  'manga-storyboard',
  'cyoa-gamebook',
  'visual-novel-script',
]);

const plotDirectionEnum = z.enum([
  'canon-faithful',
  'dark-twist',
  'romance-spotlight',
  'slice-of-life',
  'rival-pov',
  'custom-divergence',
]);

/**
 * Creates an ArcKeeper McpServer instance wired to the owner's Firestore repository.
 * Registers all 16 interactive RPG, Deep Worldbuilding, Book, Web-Novel Editor & Manga Studio tools.
 */
export function createArcKeeperMcpServer(repo: AdminStoryRepo): McpServer {
  const server = new McpServer({
    name: 'arckeeper-mcp',
    version: '1.0.0',
  });

  // 1. list_stories
  server.tool(
    'list_stories',
    'List all saved anime/light-novel RPG stories in your ArcKeeper Firestore library.',
    {},
    async () => {
      const stories = await repo.listStories();
      if (stories.length === 0) {
        return {
          content: [
            {
              type: 'text',
              text: 'Your ArcKeeper library is currently empty. Use `create_story` to create and publish a new story, or load a starter template in the web app.',
            },
          ],
        };
      }

      const summary = stories.map((s) => ({
        storyId: s.id,
        title: s.blueprint.title,
        genre: s.blueprint.genre,
        currentEpisode: s.currentEpisode,
        sceneTitle: s.sceneTitle,
        location: s.location,
        threatLevel: s.threatLevel,
        protagonist: `${s.protagonist.name} (Lv. ${s.protagonist.level})`,
        charactersCount: s.characters.length,
        codexCount: s.codex.length,
        updatedAt: s.updatedAt,
      }));

      return {
        content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }],
      };
    }
  );

  // 2. get_story_context
  server.tool(
    'get_story_context',
    'Load the complete compiled Launch or Resume RPG prompt for a story (Blueprint, Protagonist Sheet, Affinities, Factions, Codex, World Memories, Episode Recaps, Cliffhanger, and Active Slash Commands).',
    {
      storyId: z.string().describe('The ArcKeeper storyId returned by list_stories or create_story.'),
      mode: z
        .enum(['launch', 'resume'])
        .default('resume')
        .describe('Use "launch" for Episode 1 start or "resume" to continue from latest state & recaps.'),
      codexMode: z
        .enum(['all', 'smart'])
        .default('all')
        .describe('"all" includes every codex card; "smart" filters to pinned + keyword-matched entries.'),
      maxEpisodes: z.number().int().min(1).max(30).default(8),
      includeSecrets: z.boolean().default(true),
    },
    async ({ storyId, mode, codexMode, maxEpisodes, includeSecrets }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found. Call list_stories first.` }],
        };
      }
      const episodes = await repo.listEpisodes(storyId);
      const compiled = compileMcpStoryContext(story, episodes, {
        mode,
        codexMode,
        maxEpisodes,
        includeSecrets,
      });
      return {
        content: [{ type: 'text', text: compiled }],
      };
    }
  );

  // 3. get_character_sheet
  server.tool(
    'get_character_sheet',
    'Fetch the protagonist’s live HUD, HP/Energy, core stats with d20 modifiers, bound authorities/skills, passive traits, and inventory.',
    {
      storyId: z.string(),
    },
    async ({ storyId }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }

      const p = story.protagonist;
      const statsWithMods = Object.fromEntries(
        Object.entries(p.stats).map(([k, v]) => [
          k,
          { score: v, modifier: formatModifier(calcD20Modifier(v)) },
        ])
      );

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                storyTitle: story.blueprint.title,
                episode: story.currentEpisode,
                sceneTitle: story.sceneTitle,
                location: story.location,
                threatLevel: story.threatLevel,
                protagonist: {
                  name: p.name,
                  title: p.title,
                  level: p.level,
                  appearance: p.appearance,
                  hud: p.hud,
                  stats: statsWithMods,
                  abilities: p.abilities,
                  passiveTraits: p.passiveTraits,
                  inventory: p.inventory,
                },
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // 4. query_codex
  server.tool(
    'query_codex',
    'Search Characters (affinities & memories), Factions, Keyword Codex entries, and World Memories mid-scene.',
    {
      storyId: z.string(),
      query: z
        .string()
        .optional()
        .describe('Optional keyword to filter names, titles, tags, notes, or summaries.'),
      section: z
        .enum(['all', 'characters', 'factions', 'codex', 'memories'])
        .default('all'),
    },
    async ({ storyId, query, section }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }
      const q = (query ?? '').trim().toLowerCase();
      const matches = (haystack: string) => !q || haystack.toLowerCase().includes(q);

      const result: Record<string, unknown> = {};
      if (section === 'all' || section === 'characters') {
        result.characters = story.characters
          .filter((c) =>
            matches([c.name, c.role, c.faction, c.notes, c.archetype ?? '', ...(c.memories ?? [])].join(' '))
          )
          .map((c) => ({ ...c, affinityTier: getAffinityLabel(c.affinity) }));
      }
      if (section === 'all' || section === 'factions') {
        result.factions = story.factions.filter((f) =>
          matches([f.name, f.stance, f.notes].join(' '))
        );
      }
      if (section === 'all' || section === 'codex') {
        result.codex = story.codex.filter((c) =>
          matches([c.category, c.title, c.summary, ...(c.keywords ?? [])].join(' '))
        );
      }
      if (section === 'all' || section === 'memories') {
        result.worldMemories = (story.worldMemories ?? []).filter((m) =>
          matches([m.title, m.choice, m.consequence].join(' '))
        );
      }

      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  // 5. list_episodes
  server.tool(
    'list_episodes',
    'List archived episodes with recaps, key choices, cliffhangers, active threads, and saved excerpts.',
    {
      storyId: z.string(),
      limit: z.number().int().min(1).max(50).default(10),
    },
    async ({ storyId, limit }) => {
      const episodes = await repo.listEpisodes(storyId);
      const sliced = episodes.slice(-limit);
      return {
        content: [{ type: 'text', text: JSON.stringify(sliced, null, 2) }],
      };
    }
  );

  // 6. roll_stat_check
  server.tool(
    'roll_stat_check',
    'Perform a genuinely random 1d20 + protagonist stat modifier check using live stats from Firestore.',
    {
      storyId: z.string(),
      stat: z.string().describe('Stat key such as STR, DEX, CON, INT, WIS, CHA, LCK.'),
      dc: z.number().int().optional().describe('Optional Difficulty Class to compare against.'),
      reason: z.string().optional().describe('What action the check is for.'),
    },
    async ({ storyId, stat, dc, reason }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }

      const statKey = stat.trim().toUpperCase();
      const score = story.protagonist.stats[statKey] ?? 10;
      const mod = calcD20Modifier(score);
      const d20 = Math.floor(Math.random() * 20) + 1;
      const total = d20 + mod;

      const outcome =
        d20 === 20
          ? 'CRITICAL SUCCESS (Natural 20)'
          : d20 === 1
          ? 'CRITICAL TWIST (Natural 1)'
          : dc !== undefined
          ? total >= dc
            ? `SUCCESS (beat DC ${dc})`
            : `FAILED (needed DC ${dc})`
          : 'ROLLED';

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                protagonist: story.protagonist.name,
                stat: statKey,
                statScore: score,
                modifier: formatModifier(mod),
                d20Roll: d20,
                total,
                dc: dc ?? null,
                outcome,
                reason: reason ?? null,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // 7. commit_save_snapshot (/save directly to Firestore!)
  server.tool(
    'commit_save_snapshot',
    'Commit a `/save` SaveSnapshot directly into ArcKeeper Firestore: updates HUD/stats/inventory/abilities, upserts characters/factions/codex/worldMemories, archives the episode recap, and creates a rollback checkpoint.',
    {
      storyId: z.string(),
      snapshot: z.object({
        episode: z.number().int(),
        sceneTitle: z.string(),
        location: z.string(),
        threatLevel: z.string(),
        hud: z.object({
          hp: z.number(),
          maxHp: z.number(),
          energyLabel: z.string(),
          energyValue: z.union([z.string(), z.number()]),
        }),
        stats: z.record(z.number()),
        abilities: z.array(abilitySchema).default([]),
        inventory: z.array(inventorySchema).default([]),
        characters: z
          .array(
            z.object({
              name: z.string(),
              role: z.string(),
              faction: z.string().default('Unaffiliated'),
              affinity: z.number().min(-100).max(100),
              status: z.string(),
              notes: z.string(),
              archetype: z.string().optional(),
              newMemory: z.string().optional(),
            })
          )
          .default([]),
        factions: z
          .array(
            z.object({
              name: z.string(),
              reputation: z.number().min(-100).max(100),
              stance: z.string(),
              notes: z.string(),
            })
          )
          .default([]),
        codex: z
          .array(
            z.object({
              category: z.string(),
              title: z.string(),
              summary: z.string(),
              keywords: z.array(z.string()).optional(),
            })
          )
          .default([]),
        episodeRecap: z.object({
          episodeNumber: z.number().int(),
          title: z.string(),
          summary: z.string(),
          cliffhanger: z.string(),
          activeThreads: z.array(z.string()).default([]),
          keyChoices: z.array(z.string()).optional(),
        }),
        worldMemories: z
          .array(
            z.object({
              title: z.string(),
              choice: z.string(),
              consequence: z.string(),
            })
          )
          .optional(),
        sceneMood: z.string().optional(),
        timeOfDay: z.string().optional(),
        weather: z.string().optional(),
      }),
    },
    async ({ storyId, snapshot }) => {
      try {
        const result = await repo.commitSaveSnapshot(storyId, snapshot);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  status: 'saved',
                  storyId,
                  episode: result.updatedStory.currentEpisode,
                  sceneTitle: result.updatedStory.sceneTitle,
                  checkpointId: result.checkpoint.id,
                  changesSummary: result.summaryLines,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (err) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: err instanceof Error ? err.message : 'Failed to commit save snapshot.',
            },
          ],
        };
      }
    }
  );

  // 8. create_story (Create & publish a brand-new story straight into ArcKeeper Firestore!)
  server.tool(
    'create_story',
    'Create and publish a complete new anime/light-novel RPG story directly into your ArcKeeper Cloud Library (auto-loaded with all 26 default slash commands). IMPORTANT FOR VIVID WORLDBUILDING: Always populate 10–14+ rich Codex entries across categories (Rule, Economy, Location, Politics, Culture, History, Bestiary, Artifact, Technique, Clue, Lore) — specifically including pinned Power Laws, an [Economy] card with exact currencies/exchange rates/price anchors/loot tiers, and 3–4 sensory [Location] cards — plus 3–5 Factions and 3–5 NPCs. Call `get_worldbuilding_template` first if you want the full checklist.',
    {
      title: z.string().min(1),
      genre: z.string().min(1),
      tone: z.string().optional(),
      visualStyle: z.string().optional(),
      premise: z.string().min(1),
      powerSystem: z.string().min(1),
      openingIntro: z.string().min(1),
      outputLanguage: z.string().optional(),
      narrativePov: z.string().optional(),
      responseLength: z.string().optional(),
      customSystemRules: z.string().optional(),
      bgmPreset: z
        .enum(['white-void', 'tranquil-academy', 'battle-tension', 'midnight-rain'])
        .optional(),
      sceneTitle: z.string().optional(),
      location: z.string().optional(),
      threatLevel: z.string().optional(),
      protagonist: z.object({
        name: z.string().min(1),
        title: z.string().optional(),
        level: z.number().int().min(1).optional(),
        appearance: z.string().optional(),
        stats: z.record(z.number()).optional(),
        hp: z.number().optional(),
        maxHp: z.number().optional(),
        energyLabel: z.string().optional(),
        energyValue: z.string().optional(),
        mood: z.string().optional(),
        timeOfDay: z.string().optional(),
        weather: z.string().optional(),
        abilities: z.array(abilitySchema).optional(),
        passiveTraits: z.array(z.string()).optional(),
        inventory: z.array(inventorySchema).optional(),
      }),
      characters: z
        .array(
          z.object({
            name: z.string(),
            role: z.string(),
            faction: z.string().optional(),
            affinity: z.number().min(-100).max(100).optional(),
            status: z.string().optional(),
            notes: z.string().optional(),
            archetype: z.string().optional(),
            speechStyle: z.string().optional(),
            secret: z.string().optional(),
            memories: z.array(z.string()).optional(),
          })
        )
        .optional(),
      factions: z
        .array(
          z.object({
            name: z.string(),
            reputation: z.number().min(-100).max(100).optional(),
            stance: z.string().optional(),
            notes: z.string().optional(),
          })
        )
        .optional(),
      codex: z
        .array(
          z.object({
            category: z.string().optional(),
            title: z.string(),
            summary: z.string(),
            keywords: z.array(z.string()).optional(),
            pinned: z.boolean().optional(),
          })
        )
        .optional(),
      worldMemories: z
        .array(
          z.object({
            title: z.string(),
            choice: z.string(),
            consequence: z.string(),
          })
        )
        .optional(),
      episodeOneSummary: z.string().optional(),
      episodeOneCliffhanger: z.string().optional(),
      episodeOneActiveThreads: z.array(z.string()).optional(),
    },
    async (input) => {
      const { story, initialEpisode } = buildNewStoryFromInput(input);
      await repo.saveStory(story);
      if (initialEpisode) {
        await repo.saveEpisode(story.id, initialEpisode);
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'published_to_library',
                storyId: story.id,
                title: story.blueprint.title,
                protagonist: story.protagonist.name,
                slashCommandsLoaded: story.slashCommands.length,
                initialEpisodeCreated: Boolean(initialEpisode),
                message: `Story "${story.blueprint.title}" is now live in your ArcKeeper library!`,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // 9. update_story_blueprint
  server.tool(
    'update_story_blueprint',
    'Update an existing story’s Blueprint fields (title, genre, tone, visualStyle, premise, powerSystem, openingIntro, outputLanguage, narrativePov, responseLength, customSystemRules).',
    {
      storyId: z.string(),
      updates: z.object({
        title: z.string().optional(),
        genre: z.string().optional(),
        tone: z.string().optional(),
        visualStyle: z.string().optional(),
        premise: z.string().optional(),
        powerSystem: z.string().optional(),
        openingIntro: z.string().optional(),
        outputLanguage: z.string().optional(),
        narrativePov: z.string().optional(),
        responseLength: z.string().optional(),
        customSystemRules: z.string().optional(),
      }),
    },
    async ({ storyId, updates }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }

      const nextStory = {
        ...story,
        blueprint: {
          ...story.blueprint,
          ...updates,
        },
        updatedAt: new Date().toISOString(),
      };
      await repo.saveStory(nextStory);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: 'updated',
                storyId,
                title: nextStory.blueprint.title,
                updatedFields: Object.keys(updates),
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // 10. branch_story
  server.tool(
    'branch_story',
    'Fork an existing story into a brand-new parallel "What-If" timeline in your ArcKeeper library.',
    {
      storyId: z.string(),
      newTitle: z.string().optional(),
      fromEpisode: z.number().int().min(1).optional(),
    },
    async ({ storyId, newTitle, fromEpisode }) => {
      try {
        const branched = await repo.branchStory(storyId, { newTitle, fromEpisode });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  status: 'branched',
                  newStoryId: branched.id,
                  title: branched.blueprint.title,
                  branchedFrom: branched.branchedFrom,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (err) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: err instanceof Error ? err.message : 'Failed to branch story.',
            },
          ],
        };
      }
    }
  );

  // 11. prepare_book_adaptation
  server.tool(
    'prepare_book_adaptation',
    'Generate a complete Book Adaptation Brief for a single chapter, a whole finished book (with optional alternate endings/paths), or a multi-volume series in any format (Light Novel, Epic Novel, Anime Screenplay, Manga Script, CYOA Gamebook, Visual Novel) and Plot Direction.',
    {
      storyId: z.string(),
      scope: z.enum(['chapter', 'whole-book', 'multi-volume']).default('chapter'),
      format: bookFormatEnum.default('light-novel'),
      plotDirection: plotDirectionEnum.default('canon-faithful'),
      volumeNumber: z.number().int().min(1).max(20).default(1),
      totalVolumes: z.number().int().min(1).max(12).optional(),
      chapterNumber: z.number().int().min(1).optional(),
      chaptersInVolume: z.number().int().min(1).max(60).optional(),
      branchingPaths: z
        .array(z.string())
        .optional()
        .describe('Optional alternate story paths or endings (e.g., ["True Ending", "Dark Ending"]).'),
      spotlightCharacter: z.string().optional(),
      customDivergence: z.string().optional(),
      chapterGoal: z.string().optional(),
      targetWordCount: z.number().int().min(300).max(8000).default(1600),
      continuityBridge: z.string().optional(),
    },
    async ({
      storyId,
      scope,
      format,
      plotDirection,
      volumeNumber,
      totalVolumes,
      chapterNumber,
      chaptersInVolume,
      branchingPaths,
      spotlightCharacter,
      customDivergence,
      chapterGoal,
      targetWordCount,
      continuityBridge,
    }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }
      const [episodes, allChapters] = await Promise.all([
        repo.listEpisodes(storyId),
        repo.listChapters(storyId),
      ]);
      const existing = allChapters.filter((c) => (c.volumeNumber ?? 1) === volumeNumber);
      const nextChapterNum =
        chapterNumber ??
        (existing.length > 0 ? Math.max(...existing.map((c) => c.chapterNumber)) + 1 : 1);

      const brief = compileMcpBookAdaptationBrief(story, episodes, {
        scope,
        format,
        plotDirection,
        volumeNumber,
        totalVolumes,
        chapterNumber: nextChapterNum,
        chaptersInVolume,
        branchingPaths,
        spotlightCharacter,
        customDivergence,
        chapterGoal,
        targetWordCount,
        continuityBridge,
        existingChapters: allChapters,
      });

      return {
        content: [{ type: 'text', text: brief }],
      };
    }
  );

  // 12. save_book_chapter
  server.tool(
    'save_book_chapter',
    'Save (or update) a drafted book chapter or alternate ending route directly into the ArcKeeper Book Studio in Firestore (supports multi-volume series and route labels for EPUB/PDF/HTML/Markdown export).',
    {
      storyId: z.string(),
      volumeNumber: z.number().int().min(1).max(20).default(1),
      volumeTitle: z.string().optional(),
      chapterNumber: z.number().int().min(1),
      title: z.string().min(1),
      format: bookFormatEnum.default('light-novel'),
      plotDirection: plotDirectionEnum.default('canon-faithful'),
      routeLabel: z
        .string()
        .optional()
        .describe('Optional alternate path label like "Path A" or "Path B" for branching endings.'),
      divergenceNote: z.string().optional(),
      content: z.string().min(1).describe('Full chapter text / script in Markdown or plain text.'),
    },
    async ({
      storyId,
      volumeNumber,
      volumeTitle,
      chapterNumber,
      title,
      format,
      plotDirection,
      routeLabel,
      divergenceNote,
      content,
    }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }

      const existingChapters = await repo.listChapters(storyId);
      const { chapter, isNew } = buildChapterRecordForUpsert(existingChapters, {
        volumeNumber,
        volumeTitle,
        chapterNumber,
        title,
        format,
        plotDirection,
        routeLabel,
        divergenceNote,
        content,
      });

      await repo.saveChapter(storyId, chapter);
      const updatedCount = isNew ? existingChapters.length + 1 : existingChapters.length;

      const wordCount = chapter.content.split(/\s+/).filter(Boolean).length;
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                status: isNew ? 'chapter_saved' : 'chapter_updated',
                storyId,
                chapterId: chapter.id,
                volumeNumber: chapter.volumeNumber ?? 1,
                chapterNumber: chapter.chapterNumber,
                routeLabel: chapter.routeLabel ?? null,
                title: chapter.title,
                format: chapter.format,
                plotDirection: chapter.plotDirection,
                wordCount,
                totalChaptersInBook: updatedCount,
                message: `Saved Vol. ${chapter.volumeNumber ?? 1} ${
                  chapter.routeLabel ? chapter.routeLabel : `Chapter ${chapter.chapterNumber}`
                }: "${chapter.title}" (${wordCount} words) to unlimited chapters subcollection!`,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // 13. list_book_chapters
  server.tool(
    'list_book_chapters',
    'List all drafted Book Studio chapters across all volumes (optionally including full chapter text so you can continue writing the next chapter or volume seamlessly).',
    {
      storyId: z.string(),
      includeContent: z.boolean().default(false),
    },
    async ({ storyId, includeContent }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }

      const allChapters = await repo.listChapters(storyId);
      const chapters = allChapters.map((c) => ({
        chapterId: c.id,
        volumeNumber: c.volumeNumber ?? 1,
        volumeTitle: c.volumeTitle ?? null,
        chapterNumber: c.chapterNumber,
        routeLabel: c.routeLabel ?? null,
        title: c.title,
        format: c.format,
        plotDirection: c.plotDirection,
        divergenceNote: c.divergenceNote ?? null,
        wordCount: c.content.split(/\s+/).filter(Boolean).length,
        updatedAt: c.updatedAt,
        ...(includeContent ? { content: c.content } : {}),
      }));

      return {
        content: [{ type: 'text', text: JSON.stringify(chapters, null, 2) }],
      };
    }
  );

  // 14. prepare_manga_volume
  server.tool(
    'prepare_manga_volume',
    'Prepare an Illustrated Manga Mini-Volume production brief (Turn 1 Storyboard + Character Reference Sheet + Cover, followed by 2–3 page image batches) tuned for Gemini/AI manga image generation.',
    {
      storyId: z.string(),
      volumeNumber: z.number().int().min(1).max(50).default(1),
      totalPages: z.number().int().min(4).max(30).default(10),
      batchSize: z.union([z.literal(2), z.literal(3)]).default(3),
      artFinish: z.enum(['bw-screentone', 'full-color', 'vertical-webtoon']).default('full-color'),
      readingDirection: z.enum(['rtl', 'ltr']).default('rtl'),
      plotDirection: plotDirectionEnum.default('canon-faithful'),
      spotlightCharacter: z.string().optional(),
      customDivergence: z.string().optional(),
      volumeFocus: z.string().optional(),
    },
    async ({
      storyId,
      volumeNumber,
      totalPages,
      batchSize,
      artFinish,
      readingDirection,
      plotDirection,
      spotlightCharacter,
      customDivergence,
      volumeFocus,
    }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }
      const episodes = await repo.listEpisodes(storyId);
      const brief = compileMcpMangaVolumeBrief(story, episodes, {
        volumeNumber,
        totalPages,
        batchSize,
        artFinish,
        readingDirection,
        plotDirection,
        spotlightCharacter,
        customDivergence,
        volumeFocus,
      });

      return {
        content: [{ type: 'text', text: brief }],
      };
    }
  );

  // 15. proofread_book_chapter
  server.tool(
    'proofread_book_chapter',
    'Fetch a drafted book/web-novel chapter together with a senior Editorial & Proofreader brief (Line Edit, Strict Copyedit/Proofread, Web-Novel Pacing & Hooks, or Canon Continuity Audit) so you can polish and save it back via save_book_chapter.',
    {
      storyId: z.string(),
      chapterNumber: z.number().int().min(1),
      volumeNumber: z.number().int().min(1).default(1),
      mode: z
        .enum([
          'pro-polish-imagination',
          'line-edit',
          'copyedit-proofread',
          'web-novel-pacing',
          'canon-continuity',
        ])
        .default('pro-polish-imagination'),
    },
    async ({ storyId, chapterNumber, volumeNumber, mode }) => {
      const story = await repo.getStory(storyId);
      if (!story) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Story "${storyId}" not found.` }],
        };
      }
      const chapters = await repo.listChapters(storyId);
      const target = chapters.find(
        (c) => (c.volumeNumber ?? 1) === volumeNumber && c.chapterNumber === chapterNumber
      );
      if (!target) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: `Chapter ${chapterNumber} in Volume ${volumeNumber} not found. Call list_book_chapters first.`,
            },
          ],
        };
      }
      const brief = compileMcpProofreadBrief(story, target, mode);
      return {
        content: [{ type: 'text', text: brief }],
      };
    }
  );

  // 16. get_worldbuilding_template
  server.tool(
    'get_worldbuilding_template',
    'Return the complete Required Worldbuilding & Extensive Codex Depth specification (10–14+ Codex cards covering Power Laws, Economy/Currencies/Price Anchors/Loot Tiers, 3–4 Sensory Locations, Politics, Culture, History, Bestiary, Artifacts, Techniques, Rumors, plus 3–5 Factions and 3–5 NPCs) to follow before calling `create_story` or expanding a story via `commit_save_snapshot`.',
    {
      storyId: z
        .string()
        .optional()
        .describe('Optional existing storyId to audit which worldbuilding pillars are currently missing.'),
    },
    async ({ storyId }) => {
      let auditBlock = '';
      if (storyId) {
        const story = await repo.getStory(storyId);
        if (story) {
          const presentCats = new Set(story.codex.map((c) => c.category));
          const locCount = story.codex.filter((c) => c.category === 'Location').length;
          const wanted = ['Rule', 'Economy', 'Politics', 'Culture', 'History', 'Bestiary', 'Artifact', 'Technique', 'Clue'];
          const missing = wanted.filter((cat) => !presentCats.has(cat as never));
          if (locCount < 3) missing.unshift(`Location (currently ${locCount}, target 3–4)`);
          auditBlock = `\n## Live Audit for "${story.blueprint.title}"\n- Current Codex Cards: ${story.codex.length} (target 10–14+)\n- Current Locations: ${locCount} (target 3–4)\n- Current Factions: ${story.factions.length} (target 3–5)\n- Missing / Thin Pillars: ${missing.length > 0 ? missing.join(', ') : 'All major pillars present!'}\n`;
        }
      }

      const spec = `# ARCKEEPER — REQUIRED WORLDBUILDING & EXTENSIVE CODEX DEPTH SPECIFICATION
${auditBlock}
Instead of barebones starter lore, every newly created or expanded story MUST include **10–14+ rich, sensory Codex entries**, **3–5 distinct Factions**, and **3–5 vivid starting NPCs**:

1. **Core Power System & World Laws (\`Rule\`, Pinned)** — Clear tiers/ranks, energy costs, casting limits/drawbacks, and what makes the protagonist's Authority/path unique.
2. **Economy, Currency & Loot (\`Economy\`, Pinned)** — Exact denominations & exchange rates (e.g., 100 Copper = 1 Silver = 1/100 Gold or dual mortal + System currencies), 5+ concrete everyday price anchors (street meal, inn night, starter weapon, healing potion, rare relic, guild bounty), trade hubs/black markets, and loot rarity/appraisal tiers (Common → Uncommon → Rare → Epic → Mythic / Sovereign).
3. **3–4 Key Locations (\`Location\`, Starting Hub Pinned)** — Separate cards for (a) the exact starting scene, (b) the nearest major city/academy/guild hub, (c) a memorable market/tavern/café where rumors circulate, and (d) the first starter dungeon/frontier/anomaly zone—each rich with concrete sensory details (lighting, architecture, scents, ambient sounds, hazards).
4. **Political Landscape & Enforcement Laws (\`Politics\`, Pinned)** — Ruling crowns/councils/corporations, cold wars, borders, registration/magic laws, and who polices power users.
5. **Everyday Culture, Cuisine & Calendar (\`Culture\`)** — Greetings, signature foods & drinks, fashion/rank markers, festivals, transit/comms, and moons/calendar.
6. **History, Creation Myth & Turning-Point Eras (\`History\`)** — Founding myth, past cataclysm, famous legends, and an unresolved mystery linked to the protagonist.
7. **Threats, Bestiary & Hazard Tiers (\`Bestiary\`)** — Enemy/anomaly rank ladder (F→S / Calamity), iconic local threats, weaknesses, and harvestable drops/bounties.
8. **Relics, Artifacts & Crafting/Appraisal (\`Artifact\`)** — Storied relics, crafting materials, enchantment/upgrade rules, and cursed/contraband items.
9. **Techniques, Fighting/Magic Schools & Guild Exams (\`Technique\`)** — Famous traditions, academy curricula, promotion exams, and forbidden arts.
10. **Active Rumors, Bounties & Unsolved Mysteries (\`Clue\`)** — 3–4 immediate Episode 1 plot hooks (tavern whisper, priced bounty, ominous omen).
11. **3–5 Deep Factions** — Reputation (-100..+100), stance, public role, territory, and hidden agenda.
12. **3–5 Vivid Starting NPCs** — Distinct roles, speech quirks, initial affinity, and GM-only hidden secrets.

Valid Codex Categories: \`Rule\`, \`Economy\`, \`Location\`, \`Politics\`, \`Culture\`, \`History\`, \`Bestiary\`, \`Artifact\`, \`Technique\`, \`Clue\`, \`Lore\`.`;

      return {
        content: [{ type: 'text', text: spec }],
      };
    }
  );

  return server;
}
