import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { API_URL } from './api';

export interface AuthUser {
  id: string;
  email: string;
  nom: string;
}

interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

const TOKEN_KEY = 'rh_token';
const USER_KEY = 'rh_user';

function isExpired(token: string): boolean {
  try {
    const part = token.split('.')[1];
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const exp = JSON.parse(json).exp;
    return typeof exp === 'number' && exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    /* storage unavailable */
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private tokenSignal = signal<string | null>(this.initialToken());
  readonly user = signal<AuthUser | null>(this.initialUser());

  get token(): string | null {
    return this.tokenSignal();
  }

  isLoggedIn(): boolean {
    const t = this.tokenSignal();
    return !!t && !isExpired(t);
  }

  login(email: string, password: string) {
    return this.http.post<LoginResponse>(`${API_URL}/auth/login`, { email, password }).pipe(
      tap((r) => {
        write(TOKEN_KEY, r.accessToken);
        write(USER_KEY, JSON.stringify(r.user));
        this.tokenSignal.set(r.accessToken);
        this.user.set(r.user);
      }),
    );
  }

  logout(expired = false) {
    write(TOKEN_KEY, null);
    write(USER_KEY, null);
    this.tokenSignal.set(null);
    this.user.set(null);
    this.router.navigate(['/login'], expired ? { queryParams: { expired: 1 } } : {});
  }

  private initialToken(): string | null {
    const t = read(TOKEN_KEY);
    if (t && !isExpired(t)) return t;
    if (t) {
      write(TOKEN_KEY, null);
      write(USER_KEY, null);
    }
    return null;
  }

  private initialUser(): AuthUser | null {
    if (!this.tokenSignal()) return null;
    try {
      return JSON.parse(read(USER_KEY) ?? 'null');
    } catch {
      return null;
    }
  }
}
