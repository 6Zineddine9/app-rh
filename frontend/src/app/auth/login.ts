import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-wrap">
      <form class="form login-card" [formGroup]="form" (ngSubmit)="submit()">
        <h1>RH Gestion</h1>
        <p class="subtitle">Connexion réservée à l'équipe RH</p>

        @if (expired) {
          <p class="error">Votre session a expiré. Veuillez vous reconnecter.</p>
        }
        @if (error()) {
          <p class="error">{{ error() }}</p>
        }

        <label class="field">
          <span>E-mail</span>
          <input type="email" formControlName="email" autocomplete="username" />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <span class="field-error">Saisissez une adresse e-mail valide.</span>
          }
        </label>

        <label class="field">
          <span>Mot de passe</span>
          <input type="password" formControlName="password" autocomplete="current-password" />
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <span class="field-error">Le mot de passe est obligatoire.</span>
          }
        </label>

        <button class="btn btn-primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Connexion…' : 'Se connecter' }}
        </button>
      </form>
    </div>
  `,
  styles: `
    .login-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: calc(100vh - 64px);
    }
    .login-card { width: min(420px, 100%); }
    .login-card h1 { margin: 0; }
    .subtitle { margin: 0 0 8px; color: #6b7280; }
  `,
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  expired = inject(ActivatedRoute).snapshot.queryParamMap.get('expired') === '1';
  saving = signal(false);
  error = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const { email, password } = this.form.getRawValue();
    this.auth.login(email.trim(), password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => {
        this.error.set(apiErrorMessage(e));
        this.saving.set(false);
      },
    });
  }
}
