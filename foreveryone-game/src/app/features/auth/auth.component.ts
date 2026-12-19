import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <h1>{{ isLogin ? 'Iniciar Sesión' : 'Registrarse' }}</h1>
        
        <form (ngSubmit)="onSubmit()" #form="ngForm">
          <div class="form-group" *ngIf="!isLogin">
            <label for="username">Usuario</label>
            <input 
              id="username" 
              type="text" 
              [(ngModel)]="username" 
              name="username"
              required
              minlength="3"
              #usernameInput="ngModel"
            >
            <span class="error" *ngIf="usernameInput.invalid && usernameInput.touched">
              Usuario requerido (mín. 3 caracteres)
            </span>
          </div>

          <div class="form-group">
            <label for="email">Email</label>
            <input 
              id="email" 
              type="email" 
              [(ngModel)]="email" 
              name="email"
              required
              email
              #emailInput="ngModel"
            >
            <span class="error" *ngIf="emailInput.invalid && emailInput.touched">
              Email válido requerido
            </span>
          </div>

          <div class="form-group">
            <label for="password">Contraseña</label>
            <input 
              id="password" 
              type="password" 
              [(ngModel)]="password" 
              name="password"
              required
              minlength="6"
              #passwordInput="ngModel"
            >
            <span class="error" *ngIf="passwordInput.invalid && passwordInput.touched">
              Contraseña requerida (mín. 6 caracteres)
            </span>
          </div>

          <div class="error" *ngIf="error()">{{ error() }}</div>

          <button type="submit" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Cargando...' : (isLogin ? 'Entrar' : 'Crear cuenta') }}
          </button>
        </form>

        <p class="switch">
          {{ isLogin ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?' }}
          <button type="button" (click)="toggleMode()">
            {{ isLogin ? 'Regístrate' : 'Inicia sesión' }}
          </button>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
    }
    .auth-card {
      background: white;
      border-radius: 16px;
      padding: 40px;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    h1 { text-align: center; margin-bottom: 24px; color: #333; }
    .form-group { margin-bottom: 20px; }
    label { display: block; margin-bottom: 8px; font-weight: 500; color: #555; }
    input {
      width: 100%;
      padding: 12px 16px;
      border: 2px solid #e1e5e9;
      border-radius: 8px;
      font-size: 16px;
      transition: border-color 0.2s;
      box-sizing: border-box;
    }
    input:focus { outline: none; border-color: #667eea; }
    input.ng-invalid.ng-touched { border-color: #e74c3c; }
    .error { color: #e74c3c; font-size: 14px; margin-top: 4px; display: block; }
    button[type="submit"] {
      width: 100%;
      padding: 14px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    button[type="submit"]:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
    }
    button[type="submit"]:disabled { opacity: 0.6; cursor: not-allowed; }
    .switch { text-align: center; margin-top: 20px; color: #666; }
    .switch button {
      background: none; border: none; color: #667eea; font-weight: 600; cursor: pointer;
    }
    .switch button:hover { text-decoration: underline; }
  `]
})
export class AuthComponent {
  isLogin = true;
  loading = signal(false);
  error = signal('');
  email = '';
  password = '';
  username = '';

  constructor(private auth: AuthService, private router: Router) {}

  toggleMode() {
    this.isLogin = !this.isLogin;
    this.error.set('');
  }

  async onSubmit() {
    this.loading.set(true);
    this.error.set('');

    try {
      if (this.isLogin) {
        await this.auth.signIn(this.email, this.password);
      } else {
        await this.auth.signUp(this.email, this.password, this.username);
      }
      this.router.navigate(['/lobby']);
    } catch (e: any) {
      this.error.set(e.message || 'Error de autenticación');
    } finally {
      this.loading.set(false);
    }
  }
}