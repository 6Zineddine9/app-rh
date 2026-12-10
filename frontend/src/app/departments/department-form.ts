import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { DepartmentsService } from '../core/departments.service';
import { ToastService } from '../core/toast.service';
import { notBlank } from '../core/validators';

@Component({
  selector: 'app-department-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>{{ isEdit ? 'Modifier le département' : 'Nouveau département' }}</h1>

    @if (loading()) {
      <p>Chargement…</p>
    } @else if (loadFailed()) {
      <p class="error">{{ error() }}</p>
      <a class="btn btn-secondary" routerLink="/departements">Retour à la liste</a>
    } @else {
      <form class="form" [formGroup]="form" (ngSubmit)="submit()">
        @if (error()) {
          <p class="error">{{ error() }}</p>
        }

        <label class="field">
          <span>Nom</span>
          <input type="text" formControlName="nom" />
          @if (showError('nom')) {
            <span class="field-error">Le nom est obligatoire.</span>
          }
        </label>

        <label class="field">
          <span>Responsable</span>
          <input type="text" formControlName="responsable" />
          @if (showError('responsable')) {
            <span class="field-error">Le responsable est obligatoire.</span>
          }
        </label>

        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
          <a class="btn btn-secondary" routerLink="/departements">Annuler</a>
        </div>
      </form>
    }
  `,
})
export class DepartmentForm {
  private fb = inject(FormBuilder);
  private service = inject(DepartmentsService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  isEdit = this.id !== null;
  loading = signal(this.isEdit);
  loadFailed = signal(false);
  saving = signal(false);
  error = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    nom: ['', [notBlank]],
    responsable: ['', [notBlank]],
  });

  constructor() {
    if (this.id) {
      this.service.getOne(this.id).subscribe({
        next: (d) => {
          this.form.patchValue({ nom: d.nom, responsable: d.responsable });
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

  showError(name: 'nom' | 'responsable') {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const v = this.form.getRawValue();
    const data = { nom: v.nom.trim(), responsable: v.responsable.trim() };
    const request = this.id ? this.service.update(this.id, data) : this.service.create(data);

    request.subscribe({
      next: () => {
        this.toast.show('Enregistré');
        this.router.navigate(['/departements']);
      },
      error: (e) => {
        this.error.set(apiErrorMessage(e));
        this.saving.set(false);
      },
    });
  }
}
