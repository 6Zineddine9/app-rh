import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { apiErrorMessage } from '../core/api-error';
import { DepartmentsService } from '../core/departments.service';
import { EmployeesService } from '../core/employees.service';
import { Department, Employee, Position } from '../core/models';
import { PositionsService } from '../core/positions.service';
import { ToastService } from '../core/toast.service';
import { notBlank } from '../core/validators';

type Field =
  | 'matricule'
  | 'nom'
  | 'prenom'
  | 'email'
  | 'telephone'
  | 'dateEmbauche'
  | 'departmentId'
  | 'positionId';

const REQUIRED: Record<Field, string> = {
  matricule: 'Le matricule est obligatoire.',
  nom: 'Le nom est obligatoire.',
  prenom: 'Le prénom est obligatoire.',
  email: "L'e-mail est obligatoire.",
  telephone: 'Le téléphone est obligatoire.',
  dateEmbauche: "La date d'embauche est obligatoire.",
  departmentId: 'Choisissez un département.',
  positionId: 'Choisissez un poste.',
};

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>{{ isEdit ? "Modifier l'employé" : 'Nouvel employé' }}</h1>

    @if (loading()) {
      <p>Chargement…</p>
    } @else if (loadFailed()) {
      <p class="error">{{ error() }}</p>
      <a class="btn btn-secondary" routerLink="/employes">Retour à la liste</a>
    } @else if (departments().length === 0 || positions().length === 0) {
      <p class="empty">
        Pour enregistrer un employé, il faut d'abord créer au moins un
        <a class="link" routerLink="/departements/nouveau">département</a> et un
        <a class="link" routerLink="/postes/nouveau">poste</a>.
      </p>
    } @else {
      <form class="form form-wide" [formGroup]="form" (ngSubmit)="submit()">
        @if (error()) {
          <p class="error">{{ error() }}</p>
        }

        <div class="form-grid">
          <label class="field">
            <span>Matricule</span>
            <input type="text" formControlName="matricule" />
            @if (message('matricule'); as m) { <span class="field-error">{{ m }}</span> }
          </label>

          <label class="field">
            <span>Date d'embauche</span>
            <input type="date" formControlName="dateEmbauche" />
            @if (message('dateEmbauche'); as m) { <span class="field-error">{{ m }}</span> }
          </label>

          <label class="field">
            <span>Nom</span>
            <input type="text" formControlName="nom" />
            @if (message('nom'); as m) { <span class="field-error">{{ m }}</span> }
          </label>

          <label class="field">
            <span>Prénom</span>
            <input type="text" formControlName="prenom" />
            @if (message('prenom'); as m) { <span class="field-error">{{ m }}</span> }
          </label>

          <label class="field">
            <span>E-mail</span>
            <input type="email" formControlName="email" />
            @if (message('email'); as m) { <span class="field-error">{{ m }}</span> }
          </label>

          <label class="field">
            <span>Téléphone</span>
            <input type="tel" formControlName="telephone" />
            @if (message('telephone'); as m) { <span class="field-error">{{ m }}</span> }
          </label>

          <label class="field">
            <span>Département</span>
            <select formControlName="departmentId">
              <option value="">— Choisir —</option>
              @for (d of departments(); track d.id) {
                <option [value]="d.id">{{ d.nom }}</option>
              }
            </select>
            @if (message('departmentId'); as m) { <span class="field-error">{{ m }}</span> }
          </label>

          <label class="field">
            <span>Poste</span>
            <select formControlName="positionId">
              <option value="">— Choisir —</option>
              @for (p of positions(); track p.id) {
                <option [value]="p.id">{{ p.intitule }}</option>
              }
            </select>
            @if (message('positionId'); as m) { <span class="field-error">{{ m }}</span> }
          </label>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
          <a class="btn btn-secondary" routerLink="/employes">Annuler</a>
        </div>
      </form>
    }
  `,
})
export class EmployeeForm {
  private fb = inject(FormBuilder);
  private employees = inject(EmployeesService);
  private departmentsService = inject(DepartmentsService);
  private positionsService = inject(PositionsService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  isEdit = this.id !== null;
  loading = signal(true);
  loadFailed = signal(false);
  saving = signal(false);
  error = signal<string | null>(null);

  departments = signal<Department[]>([]);
  positions = signal<Position[]>([]);

  form = this.fb.nonNullable.group({
    matricule: ['', [notBlank]],
    nom: ['', [notBlank]],
    prenom: ['', [notBlank]],
    email: ['', [Validators.required, Validators.email]],
    telephone: ['', [Validators.required, Validators.pattern(/^\+?[0-9\s]{8,15}$/)]],
    dateEmbauche: ['', [Validators.required]],
    departmentId: ['', [Validators.required]],
    positionId: ['', [Validators.required]],
  });

  constructor() {
    const employee$: Observable<Employee | null> = this.id ? this.employees.getOne(this.id) : of(null);

    forkJoin({
      departments: this.departmentsService.getAll(),
      positions: this.positionsService.getAll(),
      employee: employee$,
    }).subscribe({
      next: ({ departments, positions, employee }) => {
        this.departments.set(departments);
        this.positions.set(positions);
        if (employee) {
          this.form.patchValue({
            matricule: employee.matricule,
            nom: employee.nom,
            prenom: employee.prenom,
            email: employee.email,
            telephone: employee.telephone,
            dateEmbauche: employee.dateEmbauche.slice(0, 10),
            departmentId: employee.departmentId,
            positionId: employee.positionId,
          });
        }
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(apiErrorMessage(e));
        this.loadFailed.set(true);
        this.loading.set(false);
      },
    });
  }

  message(name: Field): string | null {
    const c = this.form.controls[name];
    if (!c.touched || c.valid) return null;
    if (name === 'email' && c.errors?.['email']) return 'E-mail invalide.';
    if (name === 'telephone' && c.errors?.['pattern']) {
      return 'Téléphone invalide (8 à 15 chiffres, « + » et espaces autorisés).';
    }
    return REQUIRED[name];
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    const v = this.form.getRawValue();
    const data = {
      matricule: v.matricule.trim(),
      nom: v.nom.trim(),
      prenom: v.prenom.trim(),
      email: v.email.trim().toLowerCase(),
      telephone: v.telephone.trim(),
      dateEmbauche: v.dateEmbauche,
      departmentId: v.departmentId,
      positionId: v.positionId,
    };
    const request = this.id ? this.employees.update(this.id, data) : this.employees.create(data);

    request.subscribe({
      next: () => {
        this.toast.show('Enregistré');
        this.router.navigate(['/employes']);
      },
      error: (e) => {
        this.error.set(apiErrorMessage(e));
        this.saving.set(false);
      },
    });
  }
}
