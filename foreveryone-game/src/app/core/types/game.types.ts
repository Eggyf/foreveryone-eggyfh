export interface User {
  id: string;
  email: string;
  username: string;
  avatar_url?: string;
  created_at: string;
  stats: UserStats;
}

export interface UserStats {
  wins: number;
  losses: number;
  draws: number;
  rating: number;
}

export type GameType = 'realtime' | 'turnbased';
export type GameStatus = 'waiting' | 'active' | 'finished' | 'abandoned';
export type PlayerRole = 'player1' | 'player2' | 'spectator';

export interface Game {
  id: string;
  type: GameType;
  status: GameStatus;
  player1_id: string;
  player2_id?: string;
  current_turn?: string;
  board_state: BoardState;
  winner_id?: string;
  created_at: string;
  updated_at: string;
  started_at?: string;
  finished_at?: string;
}

export interface BoardState {
  cells: (string | null)[];
  size: number;
  winning_line?: number[];
}

export interface GameMove {
  id: string;
  game_id: string;
  player_id: string;
  move_data: MoveData;
  turn_number: number;
  created_at: string;
}

export interface MoveData {
  cell_index: number;
  symbol: 'X' | 'O';
}

export interface LobbyGame {
  id: string;
  type: GameType;
  host: Pick<User, 'id' | 'username' | 'avatar_url'>;
  status: GameStatus;
  player_count: number;
  max_players: number;
  created_at: string;
}

export interface RealtimePayload<T = unknown> {
  event: 'INSERT' | 'UPDATE' | 'DELETE';
  new: T;
  old: T;
  schema: string;
  table: string;
}