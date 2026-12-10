import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { API_URL } from '../core/api';
import { apiErrorMessage } from '../core/api-error';
import { DepartmentsService } from '../core/departments.service';
import { EmployeesService } from '../core/employees.service';
import { Department, Employee, Position } from '../core/models';
import { PositionsService } from '../core/positions.service';
import { ToastService } from '../core/toast.service';
import { ConfirmDialog } from '../shared/confirm-dialog';

@Component({
  selector: 'app-employees-list',
  imports: [RouterLink, DatePipe, ConfirmDialog],
  template: `
    <div class="page-header">
      <h1>Employés</h1>
      <a class="btn btn-primary" routerLink="/employes/nouveau">+ Nouvel employé</a>
    </div>

    @if (error()) {
      <p class="error">{{ error() }}</p>
    } @else if (loading()) {
      <p>Chargement…</p>
    } @else if (employees().length === 0) {
      <p class="empty">Aucun employé pour le moment.</p>
    } @else {
      <div class="toolbar">
        <input
          class="toolbar-search"
          type="search"
          placeholder="Rechercher (nom, prénom, matricule, e-mail)…"
          [value]="search()"
          (input)="onSearch($event)"
        />
        <select [value]="departmentFilter()" (change)="onDepartment($event)">
          <option value="">Tous les départements</option>
          @for (d of departments(); track d.id) {
            <option [value]="d.id">{{ d.nom }}</option>
          }
        </select>
        <select [value]="positionFilter()" (change)="onPosition($event)">
          <option value="">Tous les postes</option>
          @for (p of positions(); track p.id) {
            <option [value]="p.id">{{ p.intitule }}</option>
          }
        </select>
        @if (hasFilters()) {
          <button class="btn btn-secondary" type="button" (click)="reset()">Réinitialiser</button>
        }
      </div>

      <p class="count">{{ filtered().length }} employé(s) affiché(s) sur {{ employees().length }}</p>

      @if (filtered().length === 0) {
        <p class="empty">Aucun employé ne correspond à cette recherche.</p>
      } @else {
        <table class="table">
          <thead>
            <tr>
              <th>Matricule</th>
              <th>Nom</th>
              <th>Prénom</th>
              <th>Département</th>
              <th>Poste</th>
              <th>Embauche</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (e of filtered(); track e.id) {
              <tr>
                <td>{{ e.matricule }}</td>
                <td><a class="link" [routerLink]="['/employes', e.id]">{{ e.nom }}</a></td>
                <td>{{ e.prenom }}</td>
                <td>{{ e.department?.nom }}</td>
                <td>{{ e.position?.intitule }}</td>
                <td>{{ e.dateEmbauche | date: 'dd/MM/yyyy' : 'UTC' }}</td>
                <td>
                  <div class="row-actions">
                    <a class="link" [routerLink]="['/employes', e.id]">Voir</a>
                    <a class="link" [routerLink]="['/employes', e.id, 'modifier']">Modifier</a>
                    <button class="link link-danger" type="button" (click)="askDelete(e)">Supprimer</button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    }

    @if (toDelete(); as e) {
      <app-confirm-dialog
        title="Supprimer cet employé ?"
        [message]="'Voulez-vous vraiment supprimer ' + e.prenom + ' ' + e.nom + ' (' + e.matricule + ') ? Cette action est irréversible.'"
        [busy]="deleting()"
        [error]="deleteError()"
        (confirmed)="confirmDelete()"
        (dismissed)="closeDialog()"
      />
    }
  `,
})
export class EmployeesList {
  private employeesService = inject(EmployeesService);
  private departmentsService = inject(DepartmentsService);
  private positionsService = inject(PositionsService);
  private toast = inject(ToastService);

  employees = signal<Employee[]>([]);
  departments = signal<Department[]>([]);
  positions = signal<Position[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  search = signal('');
  departmentFilter = signal('');
  positionFilter = signal('');

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const dep = this.departmentFilter();
    const pos = this.positionFilter();
    return this.employees()
      .filter((e) => !dep || e.departmentId === dep)
      .filter((e) => !pos || e.positionId === pos)
      .filter(
        (e) =>
          !q ||
          [e.matricule, e.nom, e.prenom, e.email].some((v) => v.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.nom.localeCompare(b.nom) || a.prenom.localeCompare(b.prenom));
  });

  hasFilters = computed(() => !!(this.search() || this.departmentFilter() || this.positionFilter()));

  toDelete = signal<Employee | null>(null);
  deleting = signal(false);
  deleteError = signal<string | null>(null);

  constructor() {
    forkJoin({
      employees: this.employeesService.getAll(),
      departments: this.departmentsService.getAll(),
      positions: this.positionsService.getAll(),
    }).subscribe({
      next: (r) => {
        this.employees.set(r.employees);
        this.departments.set(r.departments);
        this.positions.set(r.positions);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(`Impossible de joindre l'API. Vérifiez que le serveur NestJS tourne sur ${API_URL}.`);
        this.loading.set(false);
      },
    });
  }

  onSearch(ev: Event) { this.search.set((ev.target as HTMLInputElement).value); }
  onDepartment(ev: Event) { this.departmentFilter.set((ev.target as HTMLSelectElement).value); }
  onPosition(ev: Event) { this.positionFilter.set((ev.target as HTMLSelectElement).value); }

  reset() {
    this.search.set('');
    this.departmentFilter.set('');
    this.positionFilter.set('');
  }

  askDelete(e: Employee) {
    this.deleteError.set(null);
    this.toDelete.set(e);
  }

  closeDialog() {
    this.toDelete.set(null);
    this.deleting.set(false);
    this.deleteError.set(null);
  }

  confirmDelete() {
    const e = this.toDelete();
    if (!e) return;
    this.deleting.set(true);
    this.deleteError.set(null);

    this.employeesService.remove(e.id).subscribe({
      next: () => {
        this.employees.update((list) => list.filter((x) => x.id !== e.id));
        this.closeDialog();
        this.toast.show('Employé supprimé');
      },
      error: (err) => {
        this.deleteError.set(apiErrorMessage(err));
        this.deleting.set(false);
      },
    });
  }
}
