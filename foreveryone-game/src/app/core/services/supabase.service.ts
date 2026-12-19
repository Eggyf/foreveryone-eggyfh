import { Injectable } from '@angular/core';
import { createClient, SupabaseClient, Session, User } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { BehaviorSubject, Observable, from, map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private client: SupabaseClient;
  private sessionSubject = new BehaviorSubject<Session | null>(null);
  private userSubject = new BehaviorSubject<User | null>(null);

  constructor() {
    this.client = createClient(environment.supabaseUrl, environment.supabaseAnonKey);
    this.initAuthListener();
  }

  get clientInstance(): SupabaseClient {
    return this.client;
  }

  get session$(): Observable<Session | null> {
    return this.sessionSubject.asObservable();
  }

  get user$(): Observable<User | null> {
    return this.userSubject.asObservable();
  }

  get currentSession(): Session | null {
    return this.sessionSubject.value;
  }

  get currentUser(): User | null {
    return this.userSubject.value;
  }

  private async initAuthListener(): Promise<void> {
    const { data: { session } } = await this.client.auth.getSession();
    this.sessionSubject.next(session);
    this.userSubject.next(session?.user ?? null);

    this.client.auth.onAuthStateChange((_event, session) => {
      this.sessionSubject.next(session);
      this.userSubject.next(session?.user ?? null);
    });
  }

  async signUp(email: string, password: string, username: string) {
    const { data, error } = await this.client.auth.signUp({ email, password });
    if (error) throw error;

    if (data.user) {
      await this.createProfile(data.user.id, username);
    }
    return data;
  }

  async signIn(email: string, password: string) {
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async signOut() {
    const { error } = await this.client.auth.signOut();
    if (error) throw error;
  }

  async createProfile(userId: string, username: string) {
    const { error } = await this.client.from('profiles').insert({
      id: userId,
      username,
      wins: 0,
      losses: 0,
      draws: 0,
      rating: 1000,
    });
    if (error) throw error;
  }

  async getProfile(userId: string) {
    const { data, error } = await this.client.from('profiles').select('*').eq('id', userId).single();
    if (error) throw error;
    return data;
  }

  async updateProfile(userId: string, updates: Partial<{ username: string; avatar_url: string }>) {
    const { data, error } = await this.client.from('profiles').update(updates).eq('id', userId).select().single();
    if (error) throw error;
    return data;
  }
}