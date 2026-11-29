export type AppStep = 'input' | 'scene' | 'storyboard' | 'video' | 'final';

export type VisualStyle = '2d' | 'clay' | 'watercolor' | 'live-action';

export type VoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export interface ExpressionItem {
  id: string;
  expression: string;
  koreanMeaning: string;
  movie: string;
}

export interface CharacterConfig {
  id: 'char1' | 'char2';
  name: string;
  topColor: string;
  bottomColor: string;
  hairColor: string;
  skinColor: string;
  hairStyle: 'shoulder' | 'short';
  voice: VoiceName;
}

export interface SceneConfig {
  place: string;
  situation: string;
  style: VisualStyle;
  char1: CharacterConfig;
  char2: CharacterConfig;
  authorName: string;
}

export interface BeatItem {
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

export interface BeatAudioData {
  beatId: string;
  audioBase64: string;
  mimeType: string;
  durationSec: number;
}

export interface QuizQuestion {
  id: string;
  expression: string;
  sentenceFromVideo: string;
  options: string[];
  correctIndex: number;
  explanationKo: string;
}

