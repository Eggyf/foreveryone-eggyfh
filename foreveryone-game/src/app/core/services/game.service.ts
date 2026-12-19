import { Injectable } from '@angular/core';
import { SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import { BehaviorSubject, Observable, from, Subject, map, filter } from 'rxjs';
import { SupabaseService } from './supabase.service';
import {
  Game,
  GameType,
  GameStatus,
  BoardState,
  GameMove,
  MoveData,
  LobbyGame,
  RealtimePayload,
  PlayerRole,
} from '../types/game.types';

@Injectable({ providedIn: 'root' })
export class GameService {
  private client: SupabaseClient;
  private gameChannel?: RealtimeChannel;
  private movesChannel?: RealtimeChannel;

  private currentGameSubject = new BehaviorSubject<Game | null>(null);
  private lobbyGamesSubject = new BehaviorSubject<LobbyGame[]>([]);
  private myRoleSubject = new BehaviorSubject<PlayerRole | null>(null);
  private connectionStatusSubject = new BehaviorSubject<'connected' | 'disconnected' | 'connecting'>('disconnected');

  currentGame$ = this.currentGameSubject.asObservable();
  lobbyGames$ = this.lobbyGamesSubject.asObservable();
  myRole$ = this.myRoleSubject.asObservable();
  connectionStatus$ = this.connectionStatusSubject.asObservable();

  constructor(private supabase: SupabaseService) {
    this.client = supabase.clientInstance;
  }

  async createGame(type: GameType): Promise<Game> {
    const user = this.supabase.currentUser;
    if (!user) throw new Error('Not authenticated');

    const boardState: BoardState = {
      cells: Array(9).fill(null),
      size: 3,
    };

    const { data, error } = await this.client
      .from('games')
      .insert({
        type,
        status: 'waiting',
        player1_id: user.id,
        board_state: boardState,
      })
      .select()
      .single();

    if (error) throw error;

    this.subscribeToGame(data.id);
    this.myRoleSubject.next('player1');
    return data;
  }

  async joinGame(gameId: string): Promise<Game> {
    const user = this.supabase.currentUser;
    if (!user) throw new Error('Not authenticated');

    const { data: game, error: fetchError } = await this.client
      .from('games')
      .select('*')
      .eq('id', gameId)
      .single();

    if (fetchError) throw fetchError;
    if (game.player2_id) throw new Error('Game already full');
    if (game.player1_id === user.id) throw new Error('Already in this game');

    const { data, error } = await this.client
      .from('games')
      .update({ player2_id: user.id, status: 'active', started_at: new Date().toISOString() })
      .eq('id', gameId)
      .select()
      .single();

    if (error) throw error;

    this.subscribeToGame(gameId);
    this.myRoleSubject.next('player2');
    return data;
  }

  async makeMove(gameId: string, cellIndex: number): Promise<GameMove> {
    const user = this.supabase.currentUser;
    if (!user) throw new Error('Not authenticated');

    const game = this.currentGameSubject.value;
    if (!game) throw new Error('No active game');
    if (game.status !== 'active') throw new Error('Game not active');
    if (game.current_turn !== user.id) throw new Error('Not your turn');

    const cells = [...game.board_state.cells];
    if (cells[cellIndex] !== null) throw new Error('Cell occupied');

    const symbol = game.player1_id === user.id ? 'X' : 'O';
    cells[cellIndex] = symbol;

    const winner = this.checkWinner(cells);
    const isDraw = !winner && cells.every(c => c !== null);
    const newStatus: GameStatus = winner ? 'finished' : isDraw ? 'finished' : 'active';
    const nextTurn = winner || isDraw ? undefined : (game.player1_id === user.id ? game.player2_id : game.player1_id);

    const { data: move, error: moveError } = await this.client
      .from('game_moves')
      .insert({
        game_id: gameId,
        player_id: user.id,
        move_data: { cell_index: cellIndex, symbol },
        turn_number: (game.board_state.cells.filter(c => c !== null).length) + 1,
      })
      .select()
      .single();

    if (moveError) throw moveError;

    const { error: gameError } = await this.client
      .from('games')
      .update({
        board_state: { ...game.board_state, cells, winning_line: winner },
        current_turn: nextTurn,
        status: newStatus,
        winner_id: winner ? user.id : isDraw ? 'draw' : undefined,
        finished_at: newStatus === 'finished' ? new Date().toISOString() : undefined,
      })
      .eq('id', gameId);

    if (gameError) throw gameError;

    if (newStatus === 'finished') {
      await this.updateStats(user.id, winner ? 'win' : isDraw ? 'draw' : 'loss');
      if (nextTurn) {
        await this.updateStats(nextTurn, winner ? 'loss' : 'draw');
      }
    }

    return move;
  }

  private checkWinner(cells: (string | null)[]): number[] | null {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];
    for (const line of lines) {
      const [a, b, c] = line;
      if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
        return line;
      }
    }
    return null;
  }

  private async updateStats(userId: string, result: 'win' | 'loss' | 'draw') {
    const { data: profile } = await this.client.from('profiles').select('*').eq('id', userId).single();
    if (!profile) return;

    const updates = {
      wins: profile.wins + (result === 'win' ? 1 : 0),
      losses: profile.losses + (result === 'loss' ? 1 : 0),
      draws: profile.draws + (result === 'draw' ? 1 : 0),
      rating: profile.rating + (result === 'win' ? 25 : result === 'loss' ? -25 : 0),
    };
    await this.client.from('profiles').update(updates).eq('id', userId);
  }

  private subscribeToGame(gameId: string): void {
    this.unsubscribe();

    this.gameChannel = this.client
      .channel(`game:${gameId}`)
      .on(
        'postgres_changes' as any,
        { event: '*', schema: 'public', table: 'games', filter: `id=eq.${gameId}` },
        (payload: any) => {
          if (payload.eventType === 'UPDATE' && payload.new) {
            this.currentGameSubject.next(payload.new as Game);
          }
        }
      )
      .subscribe((status) => {
        this.connectionStatusSubject.next(status === 'SUBSCRIBED' ? 'connected' : 'disconnected');
      });

    this.movesChannel = this.client
      .channel(`moves:${gameId}`)
      .on(
        'postgres_changes' as any,
        { event: 'INSERT', schema: 'public', table: 'game_moves', filter: `game_id=eq.${gameId}` },
        () => {
          // Trigger refresh via game channel
        }
      )
      .subscribe();
  }

  unsubscribe(): void {
    if (this.gameChannel) {
      this.client.removeChannel(this.gameChannel);
      this.gameChannel = undefined;
    }
    if (this.movesChannel) {
      this.client.removeChannel(this.movesChannel);
      this.movesChannel = undefined;
    }
    this.currentGameSubject.next(null);
    this.myRoleSubject.next(null);
    this.connectionStatusSubject.next('disconnected');
  }

  async fetchLobbyGames(type?: GameType): Promise<LobbyGame[]> {
    let query = this.client
      .from('games')
      .select(`
        id, type, status, player1_id, player2_id, created_at,
        player1:profiles!games_player1_id_fkey(id, username, avatar_url)
      `)
      .eq('status', 'waiting')
      .order('created_at', { ascending: false })
      .limit(20);

    if (type) query = query.eq('type', type);

    const { data, error } = await query;
    if (error) throw error;

    const lobbyGames: LobbyGame[] = (data || []).map((g: any) => ({
      id: g.id,
      type: g.type,
      host: Array.isArray(g.player1) ? g.player1[0] : g.player1,
      status: g.status,
      player_count: g.player2_id ? 2 : 1,
      max_players: 2,
      created_at: g.created_at,
    }));

    this.lobbyGamesSubject.next(lobbyGames);
    return lobbyGames;
  }

  async getGameHistory(userId: string): Promise<Game[]> {
    const { data, error } = await this.client
      .from('games')
      .select('*')
      .or(`player1_id.eq.${userId},player2_id.eq.${userId}`)
      .eq('status', 'finished')
      .order('finished_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return data || [];
  }
}