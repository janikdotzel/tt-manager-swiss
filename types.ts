
export interface Player {
  id: string;
  name: string;
  club?: string;
  points: number;
  buchholz: number;
  setsWon: number;
  setsLost: number;
  playedOpponents: string[];
  hadBye: boolean;
}

export interface Match {
  id: string;
  player1Id: string;
  player2Id: string | null; // null for BYE
  player1Sets: number;
  player2Sets: number;
  isCompleted: boolean;
}

export interface Round {
  id: number;
  matches: Match[];
}

export enum TournamentStatus {
  SETUP = 'SETUP',
  IN_PROGRESS = 'IN_PROGRESS',
  FINISHED = 'FINISHED'
}

export interface Tournament {
  name: string;
  players: Player[];
  rounds: Round[];
  status: TournamentStatus;
  maxRounds: number;
  currentRoundIndex: number;
}
