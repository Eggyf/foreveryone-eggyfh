import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { GameService } from '../../core/services/game.service';
import { AuthService } from '../../core/services/auth.service';
import { Game, PlayerRole } from '../../core/types/game.types';

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="game-container" *ngIf="game(); else loading">
      <header class="game-header">
        <button class="btn-back" (click)="leaveGame()">← Volver</button>
        <h1>{{ game()?.type === 'realtime' ? '⚡ Partida en Tiempo Real' : '🎯 Partida por Turnos' }}</h1>
        <div class="game-status">
          <span class="status-badge" [class.active]="game()?.status === 'active'" [class.waiting]="game()?.status === 'waiting'">
            {{ statusText() }}
          </span>
        </div>
      </header>

      <main class="game-main">
        <div class="players-bar">
          <div class="player-info" [class.current]="isMyTurn()">
            <span class="symbol">X</span>
            <span class="name">{{ player1Name() }}</span>
            <span class="badge" *ngIf="isMyTurn()">Turno</span>
          </div>
          <div class="vs">VS</div>
          <div class="player-info" [class.current]="!isMyTurn() && game()?.status === 'active'">
            <span class="symbol">O</span>
            <span class="name">{{ player2Name() }}</span>
            <span class="badge" *ngIf="!isMyTurn() && game()?.status === 'active'">Turno</span>
          </div>
        </div>

        <div class="board" [class.disabled]="!canPlay()">
          <div 
            class="cell" 
            *ngFor="let cell of game()?.board_state?.cells; let i = index"
            [class.x]="cell === 'X'"
            [class.o]="cell === 'O'"
            [class.winning]="isWinningCell(i)"
            (click)="makeMove(i)"
          >
            <span class="cell-content" *ngIf="cell">{{ cell }}</span>
          </div>
        </div>

        <div class="game-result" *ngIf="game()?.status === 'finished'">
          <h2>{{ resultText() }}</h2>
          <button class="btn-replay" (click)="backToLobby()">Volver al Lobby</button>
        </div>

        <div class="connection-status">
          <span class="dot" [class.connected]="connectionStatus() === 'connected'"></span>
          {{ connectionStatus() === 'connected' ? 'Conectado' : 'Desconectado' }}
        </div>
      </main>
    </div>

    <ng-template #loading>
      <div class="loading-screen">
        <div class="spinner"></div>
        <p>Cargando partida...</p>
      </div>
    </ng-template>
  `,
  styles: [`
    .game-container { min-height: 100vh; background: #f5f7fa; }
    .game-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 24px; background: white; box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }
    .btn-back {
      padding: 8px 16px; background: none; border: 2px solid #e1e5e9; border-radius: 8px;
      cursor: pointer; font-weight: 500;
    }
    .btn-back:hover { border-color: #667eea; color: #667eea; }
    h1 { font-size: 20px; color: #333; }
    .status-badge {
      padding: 6px 12px; border-radius: 20px; font-size: 13px; font-weight: 600;
    }
    .status-badge.active { background: #e8f5e9; color: #2e7d32; }
    .status-badge.waiting { background: #fff3e0; color: #ef6c00; }
    .game-main { max-width: 500px; margin: 0 auto; padding: 32px 20px; }
    .players-bar {
      display: flex; align-items: center; justify-content: center; gap: 24px;
      margin-bottom: 32px; padding: 20px; background: white; border-radius: 16px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }
    .player-info {
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      padding: 12px 20px; border-radius: 12px; transition: all 0.3s;
    }
    .player-info.current { background: #f0f2ff; border: 2px solid #667eea; }
    .symbol { font-size: 24px; font-weight: 700; color: #667eea; }
    .name { font-weight: 600; }
    .badge {
      font-size: 11px; background: #667eea; color: white; padding: 2px 8px; border-radius: 10px;
    }
    .vs { font-weight: 700; color: #ccc; font-size: 18px; }
    .board {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
      background: white; padding: 16px; border-radius: 16px; box-shadow: 0 4px 16px rgba(0,0,0,0.1);
    }
    .board.disabled .cell { cursor: not-allowed; }
    .cell {
      aspect-ratio: 1; display: flex; align-items: center; justify-content: center;
      background: #f5f7fa; border-radius: 12px; cursor: pointer; transition: all 0.2s;
      font-size: 48px; font-weight: 700; border: 3px solid transparent;
    }
    .cell:hover:not(.x):not(.o) { background: #e8ecff; transform: scale(1.02); }
    .cell.x { color: #667eea; }
    .cell.o { color: #e74c3c; }
    .cell.winning { background: #c8e6c9; border-color: #4caf50; animation: pulse 0.5s ease; }
    @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
    .cell-content { user-select: none; }
    .game-result {
      margin-top: 24px; text-align: center; padding: 24px;
      background: white; border-radius: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }
    .game-result h2 { margin-bottom: 16px; color: #333; }
    .btn-replay {
      padding: 12px 32px; background: linear-gradient(135deg, #667eea, #764ba2);
      color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;
    }
    .connection-status {
      margin-top: 16px; text-align: center; font-size: 13px; color: #888;
      display: flex; align-items: center; justify-content: center; gap: 6px;
    }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #ccc; }
    .dot.connected { background: #4caf50; }
    .loading-screen {
      min-height: 100vh; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 16px;
    }
    .spinner {
      width: 40px; height: 40px; border: 4px solid #e1e5e9; border-top-color: #667eea;
      border-radius: 50%; animation: spin 1s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class GameComponent implements OnInit, OnDestroy {
  game = signal<Game | null>(null);
  myRole = signal<PlayerRole | null>(null);
  connectionStatus = signal<'connected' | 'disconnected' | 'connecting'>('disconnected');

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private gameService: GameService,
    private auth: AuthService
  ) {}

  ngOnInit() {
    const gameId = this.route.snapshot.paramMap.get('id');
    if (!gameId) {
      this.router.navigate(['/lobby']);
      return;
    }

    // Subscribe to game updates
    this.gameService.currentGame$.subscribe(game => {
      this.game.set(game);
    });

    this.gameService.myRole$.subscribe(role => {
      this.myRole.set(role);
    });

    this.gameService.connectionStatus$.subscribe(status => {
      this.connectionStatus.set(status);
    });

    // Fetch initial game state
    this.loadGame(gameId);
  }

  ngOnDestroy() {
    this.gameService.unsubscribe();
  }

  private async loadGame(gameId: string) {
    try {
      const { data, error } = await this.gameService['client']
        .from('games')
        .select('*')
        .eq('id', gameId)
        .single();

      if (error) throw error;
      this.game.set(data);

      const user = this.auth.currentUser;
      if (user) {
        const role = data.player1_id === user.id ? 'player1' : data.player2_id === user.id ? 'player2' : 'spectator';
        this.myRole.set(role as PlayerRole);
      }
    } catch (e) {
      console.error('Error loading game:', e);
    }
  }

  isMyTurn(): boolean {
    const user = this.auth.currentUser;
    const game = this.game();
    return !!user && !!game && game.current_turn === user.id && game.status === 'active';
  }

  canPlay(): boolean {
    return this.isMyTurn() && this.game()?.status === 'active';
  }

  isWinningCell(index: number): boolean {
    const game = this.game();
    return !!game?.board_state?.winning_line?.includes(index);
  }

  statusText(): string {
    const status = this.game()?.status;
    switch (status) {
      case 'waiting': return 'Esperando jugador...';
      case 'active': return 'En juego';
      case 'finished': return 'Finalizada';
      case 'abandoned': return 'Abandonada';
      default: return '';
    }
  }

  resultText(): string {
    const game = this.game();
    if (!game) return '';
    if (game.winner_id === 'draw') return '¡Empate!';
    const user = this.auth.currentUser;
    if (game.winner_id === user?.id) return '¡Ganaste! 🎉';
    return 'Perdiste 😢';
  }

  player1Name(): string {
    return this.game()?.player1_id === this.auth.currentUser?.id ? 'Tú' : 'Jugador 1';
  }

  player2Name(): string {
    const game = this.game();
    if (!game?.player2_id) return 'Esperando...';
    return game.player2_id === this.auth.currentUser?.id ? 'Tú' : 'Jugador 2';
  }

  async makeMove(cellIndex: number) {
    if (!this.canPlay()) return;

    const game = this.game();
    if (!game) return;

    try {
      await this.gameService.makeMove(game.id, cellIndex);
    } catch (e: any) {
      alert(e.message || 'Error haciendo jugada');
    }
  }

  leaveGame() {
    this.gameService.unsubscribe();
    this.router.navigate(['/lobby']);
  }

  backToLobby() {
    this.gameService.unsubscribe();
    this.router.navigate(['/lobby']);
  }
}