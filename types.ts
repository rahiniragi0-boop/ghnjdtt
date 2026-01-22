
export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  WON = 'WON',
  LOST = 'LOST'
}

export interface GuessRecord {
  value: number;
  feedback: 'too-low' | 'too-high' | 'correct';
  timestamp: number;
}

export interface Difficulty {
  name: string;
  min: number;
  max: number;
  maxAttempts: number;
  color: string;
}

export interface GameState {
  status: GameStatus;
  secretNumber: number;
  attempts: number;
  history: GuessRecord[];
  currentDifficulty: Difficulty;
  oracleHint: string | null;
  isLoadingHint: boolean;
  hintsRemaining: number;
}
