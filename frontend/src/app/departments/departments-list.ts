import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { API_URL } from '../core/api';
import { apiErrorMessage } from '../core/api-error';
import { DepartmentsService } from '../core/departments.service';
import { EmployeesService } from '../core/employees.service';
import { Department } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ConfirmDialog } from '../shared/confirm-dialog';

interface DepartmentRow extends Department {
  employeeCount: number;
}

@Component({
  selector: 'app-departments-list',
  imports: [RouterLink, ConfirmDialog],
  template: `
    <div class="page-header">
      <h1>Départements</h1>
      <a class="btn btn-primary" routerLink="/departements/nouveau">+ Nouveau département</a>
    </div>

    @if (error()) {
      <p class="error">{{ error() }}</p>
    } @else if (loading()) {
      <p>Chargement…</p>
    } @else if (rows().length === 0) {
      <p class="empty">Aucun département pour le moment.</p>
    } @else {
      <table class="table">
        <thead>
          <tr>
            <th>Nom</th>
            <th>Responsable</th>
            <th>Employés</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (d of rows(); track d.id) {
            <tr>
              <td>{{ d.nom }}</td>
              <td>{{ d.responsable }}</td>
              <td>{{ d.employeeCount }}</td>
              <td>
                <div class="row-actions">
                  <a class="link" [routerLink]="['/departements', d.id, 'modifier']">Modifier</a>
                  <button class="link link-danger" type="button" (click)="askDelete(d)">Supprimer</button>
                </div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }

    @if (toDelete(); as d) {
      <app-confirm-dialog
        [title]="dialogTitle(d)"
        [message]="dialogMessage(d)"
        [blocked]="d.employeeCount > 0"
        [busy]="deleting()"
        [error]="deleteError()"
        (confirmed)="confirmDelete()"
        (dismissed)="closeDialog()"
      />
    }
  `,
})
export class DepartmentsList {
  private departments = inject(DepartmentsService);
  private employees = inject(EmployeesService);
  private toast = inject(ToastService);

  rows = signal<DepartmentRow[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  toDelete = signal<DepartmentRow | null>(null);
  deleting = signal(false);
  deleteError = signal<string | null>(null);

  constructor() {
    forkJoin({
      departments: this.departments.getAll(),
      employees: this.employees.getAll(),
    }).subscribe({
      next: ({ departments, employees }) => {
        this.rows.set(
          departments.map((d) => ({
            ...d,
            employeeCount: employees.filter((e) => e.departmentId === d.id).length,
          })),
        );
        this.loading.set(false);
      },
      error: () => {
        this.error.set(`Impossible de joindre l'API. Vérifiez que le serveur NestJS tourne sur ${API_URL}.`);
        this.loading.set(false);
      },
    });
  }

  askDelete(d: DepartmentRow) {
    this.deleteError.set(null);
    this.toDelete.set(d);
  }

  closeDialog() {
    this.toDelete.set(null);
    this.deleting.set(false);
    this.deleteError.set(null);
  }

  dialogTitle(d: DepartmentRow) {
    return d.employeeCount > 0 ? 'Suppression impossible' : 'Supprimer ce département ?';
  }

  dialogMessage(d: DepartmentRow) {
    return d.employeeCount > 0
      ? `Impossible de supprimer « ${d.nom} » : ${d.employeeCount} employé(s) dans ce département. Réaffectez-les ou supprimez-les d'abord.`
      : `Voulez-vous vraiment supprimer « ${d.nom} » ? Cette action est irréversible.`;
  }

  confirmDelete() {
    const d = this.toDelete();
    if (!d) return;
    this.deleting.set(true);
    this.deleteError.set(null);

    this.departments.remove(d.id).subscribe({
      next: () => {
        this.rows.update((rows) => rows.filter((r) => r.id !== d.id));
        this.closeDialog();
        this.toast.show('Département supprimé');
      },
      error: (e) => {
        this.deleteError.set(apiErrorMessage(e));
        this.deleting.set(false);
      },
    });
  }
}
