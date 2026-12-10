import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { API_URL } from '../core/api';
import { apiErrorMessage } from '../core/api-error';
import { EmployeesService } from '../core/employees.service';
import { Position } from '../core/models';
import { PositionsService } from '../core/positions.service';
import { ToastService } from '../core/toast.service';
import { ConfirmDialog } from '../shared/confirm-dialog';

interface PositionRow extends Position {
  employeeCount: number;
}

@Component({
  selector: 'app-positions-list',
  imports: [RouterLink, DecimalPipe, ConfirmDialog],
  template: `
    <div class="page-header">
      <h1>Postes</h1>
      <a class="btn btn-primary" routerLink="/postes/nouveau">+ Nouveau poste</a>
    </div>

    @if (error()) {
      <p class="error">{{ error() }}</p>
    } @else if (loading()) {
      <p>Chargement…</p>
    } @else if (rows().length === 0) {
      <p class="empty">Aucun poste pour le moment.</p>
    } @else {
      <table class="table">
        <thead>
          <tr>
            <th>Intitulé</th>
            <th>Salaire de base</th>
            <th>Employés</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (p of rows(); track p.id) {
            <tr>
              <td>{{ p.intitule }}</td>
              <td>{{ p.salaireBase | number: '1.0-2' }} TND</td>
              <td>{{ p.employeeCount }}</td>
              <td>
                <div class="row-actions">
                  <a class="link" [routerLink]="['/postes', p.id, 'modifier']">Modifier</a>
                  <button class="link link-danger" type="button" (click)="askDelete(p)">Supprimer</button>
                </div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }

    @if (toDelete(); as p) {
      <app-confirm-dialog
        [title]="dialogTitle(p)"
        [message]="dialogMessage(p)"
        [blocked]="p.employeeCount > 0"
        [busy]="deleting()"
        [error]="deleteError()"
        (confirmed)="confirmDelete()"
        (dismissed)="closeDialog()"
      />
    }
  `,
})
export class PositionsList {
  private positions = inject(PositionsService);
  private employees = inject(EmployeesService);
  private toast = inject(ToastService);

  rows = signal<PositionRow[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  toDelete = signal<PositionRow | null>(null);
  deleting = signal(false);
  deleteError = signal<string | null>(null);

  constructor() {
    forkJoin({
      positions: this.positions.getAll(),
      employees: this.employees.getAll(),
    }).subscribe({
      next: ({ positions, employees }) => {
        this.rows.set(
          positions.map((p) => ({
            ...p,
            employeeCount: employees.filter((e) => e.positionId === p.id).length,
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

  askDelete(p: PositionRow) {
    this.deleteError.set(null);
    this.toDelete.set(p);
  }

  closeDialog() {
    this.toDelete.set(null);
    this.deleting.set(false);
    this.deleteError.set(null);
  }

  dialogTitle(p: PositionRow) {
    return p.employeeCount > 0 ? 'Suppression impossible' : 'Supprimer ce poste ?';
  }

  dialogMessage(p: PositionRow) {
    return p.employeeCount > 0
      ? `Impossible de supprimer « ${p.intitule} » : ${p.employeeCount} employé(s) occupent ce poste. Réaffectez-les d'abord.`
      : `Voulez-vous vraiment supprimer « ${p.intitule} » ? Cette action est irréversible.`;
  }

  confirmDelete() {
    const p = this.toDelete();
    if (!p) return;
    this.deleting.set(true);
    this.deleteError.set(null);

    this.positions.remove(p.id).subscribe({
      next: () => {
        this.rows.update((rows) => rows.filter((r) => r.id !== p.id));
        this.closeDialog();
        this.toast.show('Poste supprimé');
      },
      error: (e) => {
        this.deleteError.set(apiErrorMessage(e));
        this.deleting.set(false);
      },
    });
  }
}
