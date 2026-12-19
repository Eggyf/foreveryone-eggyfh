import { Component, OnInit, OnDestroy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { GameService } from '../../core/services/game.service';
import { GameType, LobbyGame } from '../../core/types/game.types';

@Component({
  selector: 'app-lobby',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="lobby-container">
      <header class="lobby-header">
        <div class="user-info">
          <div class="avatar" *ngIf="user()?.avatar_url; else initial">{{ user()?.avatar_url }}</div>
          <ng-template #initial>
            <div class="avatar initial">{{ user()?.username?.[0]?.toUpperCase() }}</div>
          </ng-template>
          <div>
            <span class="username">{{ user()?.username }}</span>
            <span class="rating" *ngIf="user()?.stats">Rating: {{ user()?.stats?.rating }}</span>
          </div>
        </div>
        <button class="btn-logout" (click)="logout()">Salir</button>
      </header>

      <main class="lobby-main">
        <section class="create-game">
          <h2>Crear Partida</h2>
          <div class="game-type-tabs">
            <button 
              class="tab" 
              [class.active]="selectedType() === 'realtime'" 
              (click)="selectedType.set('realtime')"
            >
              ⚡ Tiempo Real
            </button>
            <button 
              class="tab" 
              [class.active]="selectedType() === 'turnbased'" 
              (click)="selectedType.set('turnbased')"
            >
              🎯 Por Turnos
            </button>
          </div>
          <button class="btn-create" (click)="createGame()" [disabled]="creating()">
            {{ creating() ? 'Creando...' : 'Crear Partida' }}
          </button>
        </section>

        <section class="lobby-games">
          <div class="section-header">
            <h2>Partidas Disponibles</h2>
            <select [(ngModel)]="filterType" (change)="loadGames()" class="filter-select">
              <option value="">Todos</option>
              <option value="realtime">Tiempo Real</option>
              <option value="turnbased">Por Turnos</option>
            </select>
          </div>

          <div class="games-list" *ngIf="!loading(); else loadingTpl">
            <div class="game-card" *ngFor="let game of filteredGames()" (click)="joinGame(game.id)">
              <div class="game-type-badge" [class.realtime]="game.type === 'realtime'" [class.turnbased]="game.type === 'turnbased'">
                {{ game.type === 'realtime' ? '⚡' : '🎯' }}
              </div>
              <div class="game-info">
                <span class="host">{{ game.host.username }}</span>
                <span class="status">{{ game.status }}</span>
              </div>
              <div class="players">{{ game.player_count }}/{{ game.max_players }}</div>
            </div>
            <div class="empty-state" *ngIf="filteredGames().length === 0">
              No hay partidas disponibles. ¡Crea una!
            </div>
          </div>
          <ng-template #loadingTpl>
            <div class="loading">Cargando partidas...</div>
          </ng-template>
        </section>
      </main>
    </div>
  `,
  styles: [`
    .lobby-container {
      min-height: 100vh;
      background: #f5f7fa;
    }
    .lobby-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 32px;
      background: white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.05);
    }
    .user-info { display: flex; align-items: center; gap: 12px; }
    .avatar {
      width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, #667eea, #764ba2);
      display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 18px;
    }
    .username { font-weight: 600; font-size: 16px; }
    .rating { font-size: 13px; color: #667eea; font-weight: 500; }
    .btn-logout {
      padding: 10px 20px; background: #fff; border: 2px solid #e1e5e9; border-radius: 8px;
      cursor: pointer; font-weight: 500; transition: all 0.2s;
    }
    .btn-logout:hover { border-color: #e74c3c; color: #e74c3c; }
    .lobby-main { max-width: 800px; margin: 0 auto; padding: 32px 20px; }
    section { background: white; border-radius: 16px; padding: 24px; margin-bottom: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
    h2 { margin-bottom: 16px; color: #333; }
    .game-type-tabs { display: flex; gap: 12px; margin-bottom: 16px; }
    .tab {
      flex: 1; padding: 12px; border: 2px solid #e1e5e9; background: white; border-radius: 8px;
      cursor: pointer; font-weight: 500; transition: all 0.2s;
    }
    .tab.active { border-color: #667eea; background: #f0f2ff; color: #667eea; }
    .btn-create {
      width: 100%; padding: 14px; background: linear-gradient(135deg, #667eea, #764ba2); color: white;
      border: none; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer;
    }
    .btn-create:disabled { opacity: 0.6; cursor: not-allowed; }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .filter-select { padding: 8px 12px; border: 2px solid #e1e5e9; border-radius: 8px; background: white; }
    .games-list { display: flex; flex-direction: column; gap: 12px; }
    .game-card {
      display: flex; align-items: center; gap: 16px; padding: 16px; border: 2px solid #e1e5e9;
      border-radius: 12px; cursor: pointer; transition: all 0.2s;
    }
    .game-card:hover { border-color: #667eea; transform: translateX(4px); }
    .game-type-badge { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 20px; }
    .game-type-badge.realtime { background: #fff3e0; }
    .game-type-badge.turnbased { background: #e8f5e9; }
    .game-info { flex: 1; display: flex; flex-direction: column; gap: 4px; }
    .host { font-weight: 600; }
    .status { font-size: 13px; color: #888; text-transform: capitalize; }
    .players { font-weight: 500; color: #666; }
    .empty-state { text-align: center; padding: 40px; color: #888; }
    .loading { text-align: center; padding: 40px; color: #667eea; }
  `]
})
export class LobbyComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private gameService = inject(GameService);
  private router = inject(Router);

  user = toSignal(this.auth.user$, { initialValue: null });
  selectedType = signal<GameType>('realtime');
  filterType: GameType | '' = '';
  loading = signal(false);
  creating = signal(false);
  games = signal<LobbyGame[]>([]);

  filteredGames = computed(() => {
    if (!this.filterType) return this.games();
    return this.games().filter(g => g.type === this.filterType);
  });

  async ngOnInit() {
    await this.loadGames();
    // Poll for updates
    this.pollInterval = setInterval(() => this.loadGames(), 5000);
  }

  ngOnDestroy() {
    if (this.pollInterval) clearInterval(this.pollInterval);
  }

  private pollInterval: any;

  async loadGames() {
    try {
      this.loading.set(true);
      const games = await this.gameService.fetchLobbyGames(this.filterType || undefined);
      this.games.set(games);
    } catch (e) {
      console.error('Error loading games:', e);
    } finally {
      this.loading.set(false);
    }
  }

  async createGame() {
    this.creating.set(true);
    try {
      const game = await this.gameService.createGame(this.selectedType());
      this.router.navigate(['/game', game.id]);
    } catch (e: any) {
      alert(e.message || 'Error creando partida');
    } finally {
      this.creating.set(false);
    }
  }

  async joinGame(gameId: string) {
    try {
      const game = await this.gameService.joinGame(gameId);
      this.router.navigate(['/game', game.id]);
    } catch (e: any) {
      alert(e.message || 'Error uniéndose a la partida');
    }
  }

  async logout() {
    await this.auth.signOut();
    this.router.navigate(['/auth']);
  }
}