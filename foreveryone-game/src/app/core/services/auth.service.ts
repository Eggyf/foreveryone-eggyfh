import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { SupabaseService } from './supabase.service';
import { User } from '../types/game.types';

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(private supabase: SupabaseService) {}

  get user$(): Observable<User | null> {
    return this.supabase.user$.pipe(
      map(u => u ? this.mapUser(u) : null)
    );
  }

  get session$() {
    return this.supabase.session$;
  }

  get isAuthenticated$(): Observable<boolean> {
    return this.user$.pipe(map(u => !!u));
  }

  get currentUser(): User | null {
    const u = this.supabase.currentUser;
    return u ? this.mapUser(u) : null;
  }

  async signUp(email: string, password: string, username: string) {
    return this.supabase.signUp(email, password, username);
  }

  async signIn(email: string, password: string) {
    return this.supabase.signIn(email, password);
  }

  async signOut() {
    return this.supabase.signOut();
  }

  private mapUser(u: any): User {
    return {
      id: u.id,
      email: u.email!,
      username: u.user_metadata?.username || u.email!.split('@')[0],
      avatar_url: u.user_metadata?.avatar_url,
      created_at: u.created_at,
      stats: {
        wins: 0,
        losses: 0,
        draws: 0,
        rating: 1000,
      },
    };
  }
}