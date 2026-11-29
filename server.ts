import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getAiClient(apiVersion?: string): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface ExpressionInput {
  id: string;
  expression: string;
  koreanMeaning: string;
  movie: string;
}

interface SceneInput {
  place: string;
  situation: string;
  style: string;
  char1: { name: string; voice: string };
  char2: { name: string; voice: string };
}

interface GeneratedBeat {
  id: string;
  label: 'Hook' | 'Problem' | 'Turn' | 'Close';
  timeRange: '0-7s' | '7-15s' | '15-23s' | '23-30s';
  startSec: number;
  endSec: number;
  speaker: string;
  speakerId: 'char1' | 'char2' | 'both';
  sceneDescription: string;
  englishLines: string;
  subtitles: string;
  koreanSubtitles: string;
  usedExpressions: string[];
  sourceMovies: string[];
  emotion: 'nervous' | 'rushed' | 'hopeful' | 'happy';
}

const BEAT_META: Array<{
  id: string;
  label: 'Hook' | 'Problem' | 'Turn' | 'Close';
  timeRange: '0-7s' | '7-15s' | '15-23s' | '23-30s';
  startSec: number;
  endSec: number;
  defaultEmotion: 'nervous' | 'rushed' | 'hopeful' | 'happy';
}> = [
  { id: 'beat-1', label: 'Hook', timeRange: '0-7s', startSec: 0, endSec: 7, defaultEmotion: 'nervous' },
  { id: 'beat-2', label: 'Problem', timeRange: '7-15s', startSec: 7, endSec: 15, defaultEmotion: 'rushed' },
  { id: 'beat-3', label: 'Turn', timeRange: '15-23s', startSec: 15, endSec: 23, defaultEmotion: 'hopeful' },
  { id: 'beat-4', label: 'Close', timeRange: '23-30s', startSec: 23, endSec: 30, defaultEmotion: 'happy' },
];

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalizeStr(s: string): string {
  return s.replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').toLowerCase().trim();
}

function matchesExpression(expr: string, line: string): boolean {
  const cleanExpr = normalizeStr(expr);
  const cleanLine = normalizeStr(line);
  if (!cleanExpr) return true;
  if (cleanExpr.includes('~')) {
    const parts = cleanExpr.split('~').map((p) => p.trim()).filter(Boolean);
    let pos = 0;
    for (const part of parts) {
      const idx = cleanLine.indexOf(part, pos);
      if (idx === -1) return false;
      pos = idx + part.length;
    }
    return true;
  }
  return cleanLine.includes(cleanExpr);
}

const storyboardSchema = {
  type: Type.OBJECT,
  properties: {
    beats: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          beatIndex: { type: Type.INTEGER },
          speakerId: { type: Type.STRING, description: "Must be 'char1', 'char2', or 'both'" },
          speaker: { type: Type.STRING },
          sceneDescription: { type: Type.STRING },
          englishLines: { type: Type.STRING },
          koreanSubtitles: { type: Type.STRING, description: 'Natural Korean translation of englishLines for Korean learners' },
          usedExpressions: { type: Type.ARRAY, items: { type: Type.STRING } },
          sourceMovies: { type: Type.ARRAY, items: { type: Type.STRING } },
          emotion: { type: Type.STRING, description: "One of 'nervous', 'rushed', 'hopeful', 'happy'" },
        },
        required: [
          'beatIndex',
          'speakerId',
          'speaker',
          'sceneDescription',
          'englishLines',
          'koreanSubtitles',
          'usedExpressions',
          'sourceMovies',
          'emotion',
        ],
      },
    },
  },
  required: ['beats'],
};

const singleBeatSchema = {
  type: Type.OBJECT,
  properties: {
    speakerId: { type: Type.STRING, description: "Must be 'char1', 'char2', or 'both'" },
    speaker: { type: Type.STRING },
    sceneDescription: { type: Type.STRING },
    englishLines: { type: Type.STRING },
    koreanSubtitles: { type: Type.STRING, description: 'Natural Korean translation of englishLines for Korean learners' },
    usedExpressions: { type: Type.ARRAY, items: { type: Type.STRING } },
    sourceMovies: { type: Type.ARRAY, items: { type: Type.STRING } },
    emotion: { type: Type.STRING, description: "One of 'nervous', 'rushed', 'hopeful', 'happy'" },
  },
  required: [
    'speakerId',
    'speaker',
    'sceneDescription',
    'englishLines',
    'koreanSubtitles',
    'usedExpressions',
    'sourceMovies',
    'emotion',
  ],
};

function sanitizeBeat(raw: Record<string, unknown>, idx: number, scene: SceneInput): GeneratedBeat {
  const meta = BEAT_META[idx] ?? BEAT_META[0];
  const rawSpeakerId = String(raw.speakerId ?? 'char1');
  const speakerId: 'char1' | 'char2' | 'both' =
    rawSpeakerId === 'char2' ? 'char2' : rawSpeakerId === 'both' ? 'both' : 'char1';
  const defaultSpeakerName =
    speakerId === 'char2'
      ? scene.char2.name
      : speakerId === 'both'
        ? `${scene.char1.name} & ${scene.char2.name}`
        : scene.char1.name;

  const rawEmotion = String(raw.emotion ?? meta.defaultEmotion);
  const emotion: 'nervous' | 'rushed' | 'hopeful' | 'happy' =
    rawEmotion === 'nervous' || rawEmotion === 'rushed' || rawEmotion === 'hopeful' || rawEmotion === 'happy'
      ? rawEmotion
      : meta.defaultEmotion;

  const englishLines = String(raw.englishLines ?? '').replace(/^["“]|["”]$/g, '').trim();
  const koreanSubtitles = String(raw.koreanSubtitles ?? '').replace(/^["“]|["”]$/g, '').trim();

  return {
    id: meta.id,
    label: meta.label,
    timeRange: meta.timeRange,
    startSec: meta.startSec,
    endSec: meta.endSec,
    speakerId,
    speaker: String(raw.speaker ?? defaultSpeakerName),
    sceneDescription: String(raw.sceneDescription ?? '').trim(),
    englishLines,
    subtitles: englishLines,
    koreanSubtitles,
    usedExpressions: Array.isArray(raw.usedExpressions) ? raw.usedExpressions.map(String) : [],
    sourceMovies: Array.isArray(raw.sourceMovies) ? raw.sourceMovies.map(String) : [],
    emotion,
  };
}

function formatApiError(error: unknown): string {
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error?.message) return String(parsed.error.message);
    } catch {
      // Not JSON
    }
    return error.message;
  }
  return 'Unexpected server error';
}

async function generateTextJsonWithRetry(
  ai: GoogleGenAI,
  contents: string,
  schema: Record<string, unknown>
): Promise<string> {
  const models = ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError: unknown;

  for (let i = 0; i < models.length; i++) {
    try {
      const response = await ai.models.generateContent({
        model: models[i],
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema,
        },
      });
      return (response.text ?? '{}').trim();
    } catch (err) {
      lastError = err;
      const msg = formatApiError(err).toLowerCase();
      const isTransient = msg.includes('503') || msg.includes('unavailable') || msg.includes('high demand') || msg.includes('overloaded');
      if (!isTransient || i === models.length - 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 750 * (i + 1)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.post('/api/storyboard/generate', async (req, res) => {
    try {
      const { expressions, scene } = req.body as {
        expressions: ExpressionInput[];
        scene: SceneInput;
      };

      if (!Array.isArray(expressions) || expressions.length < 5) {
        return res.status(400).json({ error: 'Please provide at least 5 English expressions.' });
      }

      const ai = getAiClient();

      const exprListText = expressions
        .map((e, i) => `${i + 1}. "${e.expression}" (Meaning: ${e.koreanMeaning}, Movie: ${e.movie})`)
        .join('\n');

      const buildPrompt = (feedback?: string) => `
You are a friendly short-film writer for Korean university students learning everyday English.
Write a cohesive, natural 30-second short film split into 4 beats:
- Beat 0 (0-7s Hook): Setup in ${scene.place}. ${scene.char1.name} begins with anticipation or tension.
- Beat 1 (7-15s Problem): ${scene.char2.name} brings a snag or complication related to: ${scene.situation}.
- Beat 2 (15-23s Turn): ${scene.char1.name} or ${scene.char2.name} finds a clever, encouraging way to handle it.
- Beat 3 (23-30s Close): Warm, uplifting resolution with both characters.

Characters:
- char1: ${scene.char1.name}
- char2: ${scene.char2.name}
Place: ${scene.place}
Situation: ${scene.situation}
Visual Style: ${scene.style}

REQUIRED EXPRESSIONS (MUST include EVERY single one across the 4 beats, using the exact wording; if an expression has "~" like "was going to ~, but", fill "~" with 1-3 natural words while keeping the exact surrounding words):
${exprListText}

STRICT RULES:
1. Total spoken English word count across ALL 4 beats' "englishLines" combined MUST be between 60 and 70 words (aim for 64 words; about 14-18 words per beat).
2. Spoken lines must be natural, everyday spoken English — no stiff textbook phrases, no stage directions inside "englishLines", no quotation marks wrapping the whole line.
3. Family-friendly only. No real people, celebrities, movie character names, brand logos, or copyrighted lyrics.
4. "sceneDescription" should be 1 crisp visual sentence describing character posture/props/action (e.g. holding cue cards, holding a tablet, smiling in the hallway).
5. "usedExpressions" must list the exact expressions used in that beat, and "sourceMovies" must list their corresponding movies.
6. "koreanSubtitles" must be a concise, natural Korean translation of "englishLines" suitable for university students.
${feedback ? `\nIMPORTANT ADJUSTMENT NEEDED:\n${feedback}` : ''}
`;

      let beats: GeneratedBeat[] = [];
      let lastFeedback = '';

      for (let attempt = 0; attempt < 2; attempt++) {
        const rawText = await generateTextJsonWithRetry(
          ai,
          buildPrompt(lastFeedback || undefined),
          storyboardSchema
        );

        const parsed = JSON.parse(rawText) as {
          beats?: Array<Record<string, unknown>>;
        };
        const rawBeats = parsed.beats ?? [];
        beats = BEAT_META.map((_, idx) => {
          const match = rawBeats.find((b) => Number(b.beatIndex) === idx) ?? rawBeats[idx] ?? {};
          return sanitizeBeat(match, idx, scene);
        });

        const totalWords = beats.reduce((sum, b) => sum + countWords(b.englishLines), 0);
        const allLines = beats.map((b) => b.englishLines).join(' ');
        const missing = expressions.filter((e) => !matchesExpression(e.expression, allLines));

        if (totalWords >= 60 && totalWords <= 70 && missing.length === 0) {
          break;
        }

        const issues: string[] = [];
        if (totalWords < 60 || totalWords > 70) {
          issues.push(
            `Your previous total spoken word count was ${totalWords} words. Adjust the dialogue so the combined total across all 4 beats is strictly between 60 and 70 words.`
          );
        }
        if (missing.length > 0) {
          issues.push(
            `You missed these required expressions: ${missing.map((m) => `"${m.expression}"`).join(', ')}. Ensure every single one appears naturally.`
          );
        }
        lastFeedback = issues.join(' ');
      }

      return res.json({ beats });
    } catch (error) {
      const message = formatApiError(error);
      console.error('Storyboard generation error:', error);
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/storyboard/regenerate-beat', async (req, res) => {
    try {
      const { beatIndex, beats, expressions, scene } = req.body as {
        beatIndex: number;
        beats: GeneratedBeat[];
        expressions: ExpressionInput[];
        scene: SceneInput;
      };

      if (beatIndex < 0 || beatIndex > 3 || !Array.isArray(beats)) {
        return res.status(400).json({ error: 'Invalid beat index or storyboard data.' });
      }

      const ai = getAiClient();
      const targetMeta = BEAT_META[beatIndex];
      const otherBeats = beats.filter((_, i) => i !== beatIndex);
      const otherText = otherBeats.map((b) => b.englishLines).join(' ');
      const otherWordCount = otherBeats.reduce((sum, b) => sum + countWords(b.englishLines), 0);
      const targetMinWords = Math.max(8, 60 - otherWordCount);
      const targetMaxWords = Math.max(targetMinWords + 4, 70 - otherWordCount);

      const missingFromOthers = expressions.filter(
        (e) => !matchesExpression(e.expression, otherText)
      );

      const prompt = `
You are rewriting ONLY Beat ${beatIndex + 1} (${targetMeta.timeRange} ${targetMeta.label}) of a 30-second English learning short film.

Characters: ${scene.char1.name} (char1) and ${scene.char2.name} (char2)
Place: ${scene.place}
Situation: ${scene.situation}

Other beats in this film (keep continuity with these):
${beats
  .map((b, i) =>
    i === beatIndex
      ? `[BEAT TO REWRITE: ${b.timeRange} ${b.label}] (previous line: "${b.englishLines}")`
      : `Beat ${i + 1} (${b.timeRange} ${b.label}) [${b.speaker}]: "${b.englishLines}"`
  )
  .join('\n')}

REQUIRED EXPRESSIONS that MUST appear in this rewritten beat:
${
  missingFromOthers.length > 0
    ? missingFromOthers.map((e) => `- "${e.expression}" (Movie: ${e.movie})`).join('\n')
    : 'All required expressions are already covered in other beats, though you may naturally include one if helpful.'
}

RULES:
1. Write a fresh variation for Beat ${beatIndex + 1} that differs nicely from the previous line while fitting the story arc.
2. Target spoken word count for THIS beat's "englishLines": between ${targetMinWords} and ${targetMaxWords} words so total script stays 60-70 words.
3. Family-friendly, natural everyday spoken English for Korean university students. No quotation marks wrapping the dialogue.
4. "koreanSubtitles" must be a concise, natural Korean translation of "englishLines".
`;

      const rawText = await generateTextJsonWithRetry(ai, prompt, singleBeatSchema);
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const beat = sanitizeBeat(parsed, beatIndex, scene);
      return res.json({ beat });
    } catch (error) {
      const message = formatApiError(error);
      console.error('Beat regeneration error:', error);
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/tts/beat', async (req, res) => {
    try {
      const { text, voiceName, emotion } = req.body as {
        text: string;
        voiceName?: string;
        emotion?: string;
      };

      const cleanText = (text ?? '').trim();
      if (!cleanText) {
        return res.status(400).json({ error: 'Text is required for speech synthesis.' });
      }

      const ai = getAiClient('v1beta');
      const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
      const selectedVoice = voiceName && allowedVoices.has(voiceName) ? voiceName : 'Kore';

      const styleMap: Record<string, string> = {
        nervous: 'Slightly anxious, expressive university student speaking naturally',
        rushed: 'Out of breath, apologetic university student speaking briskly',
        hopeful: 'Calm, reassuring, encouraged university student with an upbeat idea',
        happy: 'Warm, relieved, smiling university student celebrating happily',
      };
      const speechStyle = styleMap[emotion ?? ''] ?? 'Natural, friendly everyday conversational English';

      let base64Audio: string | undefined;

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-3.8-flash-tts',
          input: [
            {
              type: 'text',
              text: cleanText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: speechStyle,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'en-US',
                voice: selectedVoice,
              },
            ],
          },
        });
        base64Audio = interaction.output_audio?.data;
      } catch (primaryErr) {
        console.warn('Primary TTS failed, trying flash-lite-tts:', primaryErr);
        const fallbackInteraction = await ai.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: cleanText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: speechStyle,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'en-US',
                voice: selectedVoice,
              },
            ],
          },
        });
        base64Audio = fallbackInteraction.output_audio?.data;
      }

      if (!base64Audio) {
        return res.status(502).json({ error: 'TTS model returned empty audio data.' });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (error) {
      const message = formatApiError(error);
      console.error('TTS error:', error);
      return res.status(500).json({ error: message });
    }
  });

  const quizSchema = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            expression: { type: Type.STRING, description: 'Exact English expression tested from the video' },
            sentenceFromVideo: { type: Type.STRING, description: 'Exact English subtitle sentence from the video containing that expression' },
            correctOptionKo: { type: Type.STRING, description: 'The 1 accurate Korean meaning of the expression in this context' },
            distractorsKo: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Exactly 3 plausible but incorrect Korean meaning options',
            },
            explanationKo: { type: Type.STRING, description: 'Brief, friendly Korean explanation of the expression and its nuance in this scene' },
          },
          required: [
            'expression',
            'sentenceFromVideo',
            'correctOptionKo',
            'distractorsKo',
            'explanationKo',
          ],
        },
      },
    },
    required: ['questions'],
  };

  app.post('/api/quiz/generate', async (req, res) => {
    try {
      const { beats, expressions } = req.body as {
        beats: GeneratedBeat[];
        expressions: ExpressionInput[];
      };

      if (!Array.isArray(beats) || beats.length === 0) {
        return res.status(400).json({ error: 'Storyboard beats are required to generate a quiz.' });
      }

      const ai = getAiClient();
      const scriptText = beats
        .map((b, i) => `Beat ${i + 1} (${b.timeRange} ${b.label}): "${b.subtitles || b.englishLines}"`)
        .join('\n');

      const exprRef = Array.isArray(expressions)
        ? expressions
            .map((e) => `- "${e.expression}" (intended meaning: ${e.koreanMeaning}, movie: ${e.movie})`)
            .join('\n')
        : '';

      const prompt = `
You are a friendly English tutor for Korean university students.
Create a 3-question multiple-choice quiz testing the Korean meanings of key English expressions actually spoken in this 30-second video's subtitles.

VIDEO SUBTITLE SCRIPT:
${scriptText}

REFERENCE EXPRESSIONS FROM USER:
${exprRef}

STRICT RULES:
1. Generate EXACTLY 3 questions, choosing 3 distinct key expressions that literally appear in the video subtitle script above.
2. "expression": must be the exact English expression as used in the video.
3. "sentenceFromVideo": must be the exact English subtitle sentence from the video where that expression appears.
4. "correctOptionKo": 1 concise, accurate Korean meaning matching how the expression is used in that sentence.
5. "distractorsKo": EXACTLY 3 plausible but clearly incorrect Korean meanings (realistic learner confusions or different idioms, not synonyms of the correct answer).
6. "explanationKo": 1-2 friendly sentences in Korean explaining what the expression means and why it fits this scene's nuance.
`;

      const rawText = await generateTextJsonWithRetry(ai, prompt, quizSchema);
      const parsed = JSON.parse(rawText) as {
        questions?: Array<{
          expression?: string;
          sentenceFromVideo?: string;
          correctOptionKo?: string;
          distractorsKo?: string[];
          explanationKo?: string;
        }>;
      };

      const rawList = (parsed.questions ?? []).slice(0, 3);
      if (rawList.length === 0) {
        return res.status(502).json({ error: 'Could not generate quiz questions.' });
      }

      const questions = rawList.map((q, idx) => {
        const correct = String(q.correctOptionKo ?? '').trim() || '정답 뜻';
        const distractors = (Array.isArray(q.distractorsKo) ? q.distractorsKo : [])
          .map((d) => String(d).trim())
          .filter((d) => d && d !== correct)
          .slice(0, 3);

        while (distractors.length < 3) {
          const fallbacks = ['서둘러 자리를 뜨다', '예정에 없던 휴식을 취하다', '상대의 말을 못 들은 척하다'];
          distractors.push(fallbacks[distractors.length]);
        }

        // Deterministic yet varied shuffle using idx + random so correct answer isn't always #1
        const tagged = [
          { text: correct, isCorrect: true },
          ...distractors.map((d) => ({ text: d, isCorrect: false })),
        ];
        for (let j = tagged.length - 1; j > 0; j--) {
          const k = Math.floor(Math.random() * (j + 1));
          [tagged[j], tagged[k]] = [tagged[k], tagged[j]];
        }

        const correctIndex = tagged.findIndex((item) => item.isCorrect);

        return {
          id: `quiz-${idx + 1}`,
          expression: String(q.expression ?? '').trim(),
          sentenceFromVideo: String(q.sentenceFromVideo ?? '').trim(),
          options: tagged.map((item) => item.text),
          correctIndex: correctIndex >= 0 ? correctIndex : 0,
          explanationKo: String(q.explanationKo ?? '').trim(),
        };
      });

      return res.json({ questions });
    } catch (error) {
      const message = formatApiError(error);
      console.error('Quiz generation error:', error);
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`My30sCut server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
