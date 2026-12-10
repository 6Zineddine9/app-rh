import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { PositionsService } from '../core/positions.service';
import { ToastService } from '../core/toast.service';
import { notBlank } from '../core/validators';

@Component({
  selector: 'app-position-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>{{ isEdit ? 'Modifier le poste' : 'Nouveau poste' }}</h1>

    @if (loading()) {
      <p>Chargement…</p>
    } @else if (loadFailed()) {
      <p class="error">{{ error() }}</p>
      <a class="btn btn-secondary" routerLink="/postes">Retour à la liste</a>
    } @else {
      <form class="form" [formGroup]="form" (ngSubmit)="submit()">
        @if (error()) {
          <p class="error">{{ error() }}</p>
        }

        <label class="field">
          <span>Intitulé</span>
          <input type="text" formControlName="intitule" />
          @if (intituleInvalid()) {
            <span class="field-error">L'intitulé est obligatoire.</span>
          }
        </label>

        <label class="field">
          <span>Salaire de base (TND)</span>
          <input type="number" formControlName="salaireBase" min="0" step="any" />
          @if (salaryMessage(); as m) {
            <span class="field-error">{{ m }}</span>
          }
        </label>

        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
          <a class="btn btn-secondary" routerLink="/postes">Annuler</a>
        </div>
      </form>
    }
  `,
})
export class PositionForm {
  private fb = inject(FormBuilder);
  private service = inject(PositionsService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  isEdit = this.id !== null;
  loading = signal(this.isEdit);
  loadFailed = signal(false);
  saving = signal(false);
  error = signal<string | null>(null);

  form = this.fb.group({
    intitule: this.fb.nonNullable.control('', [notBlank]),
    salaireBase: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
  });

  constructor() {
    if (this.id) {
      this.service.getOne(this.id).subscribe({
        next: (p) => {
          this.form.patchValue({ intitule: p.intitule, salaireBase: p.salaireBase });
          this.loading.set(false);
        },
        error: (e) => {
          this.error.set(apiErrorMessage(e));
          this.loadFailed.set(true);
          this.loading.set(false);
        },
      });
    }
  }

  intituleInvalid() {
    const c = this.form.controls.intitule;
    return c.invalid && c.touched;
  }

  salaryMessage(): string | null {
    const c = this.form.controls.salaireBase;
    if (!c.touched || c.valid) return null;
    if (c.errors?.['min']) return 'Le salaire ne peut pas être négatif.';
    return 'Le salaire de base est obligatoire.';
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const v = this.form.getRawValue();
    const data = { intitule: v.intitule.trim(), salaireBase: Number(v.salaireBase) };
    const request = this.id ? this.service.update(this.id, data) : this.service.create(data);

    request.subscribe({
      next: () => {
        this.toast.show('Enregistré');
        this.router.navigate(['/postes']);
      },
      error: (e) => {
        this.error.set(apiErrorMessage(e));
        this.saving.set(false);
      },
    });
  }
}
