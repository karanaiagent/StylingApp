import type { SkinAnalysisResult } from '@/data/mock-style-profile';

export function paletteGroupLabels(analysis: SkinAnalysisResult): {
  accent: string;
  neutral: string;
} {
  switch (analysis.undertone) {
    case 'cool':
      return {
        accent: analysis.season_palette.includes('Summer') ? 'SOFT & COOL' : 'COOL & CLEAR',
        neutral: 'SOFT & NEUTRAL',
      };
    case 'olive':
      return { accent: 'EARTHY & MUTED', neutral: 'SOFT & NEUTRAL' };
    case 'neutral':
      return { accent: 'BALANCED ACCENTS', neutral: 'SOFT & NEUTRAL' };
    case 'warm':
    default:
      return {
        accent: analysis.season_palette.includes('Spring') ? 'CLEAR & WARM' : 'RICH & WARM',
        neutral: 'SOFT & NEUTRAL',
      };
  }
}
