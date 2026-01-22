
import { Difficulty } from './types';

export const DIFFICULTIES: Difficulty[] = [
  { name: 'Apprentice', min: 1, max: 50, maxAttempts: 7, color: 'text-emerald-400 border-emerald-400/30' },
  { name: 'Seeker', min: 1, max: 100, maxAttempts: 10, color: 'text-sky-400 border-sky-400/30' },
  { name: 'Master', min: 1, max: 500, maxAttempts: 12, color: 'text-purple-400 border-purple-400/30' },
  { name: 'Grandmaster', min: 1, max: 1000, maxAttempts: 15, color: 'text-rose-400 border-rose-400/30' },
];

export const INITIAL_HINTS = 3;
