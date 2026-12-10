import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { EmployeesService } from '../core/employees.service';
import { Employee } from '../core/models';
import { ToastService } from '../core/toast.service';
import { ConfirmDialog } from '../shared/confirm-dialog';

@Component({
  selector: 'app-employee-detail',
  imports: [RouterLink, DatePipe, DecimalPipe, ConfirmDialog],
  template: `
    @if (error()) {
      <p class="error">{{ error() }}</p>
      <a class="btn btn-secondary" routerLink="/employes">Retour à la liste</a>
    } @else if (employee(); as e) {
      <div class="page-header">
        <h1>{{ e.prenom }} {{ e.nom }}</h1>
        <div class="row-actions">
          <a class="btn btn-primary" [routerLink]="['/employes', e.id, 'modifier']">Modifier</a>
          <button class="btn btn-danger" type="button" (click)="askDelete()">Supprimer</button>
        </div>
      </div>

      <section class="detail">
        <dl>
          <dt>Matricule</dt><dd>{{ e.matricule }}</dd>
          <dt>Nom</dt><dd>{{ e.nom }}</dd>
          <dt>Prénom</dt><dd>{{ e.prenom }}</dd>
          <dt>E-mail</dt><dd>{{ e.email }}</dd>
          <dt>Téléphone</dt><dd>{{ e.telephone }}</dd>
          <dt>Date d'embauche</dt><dd>{{ e.dateEmbauche | date: 'dd/MM/yyyy' : 'UTC' }}</dd>
          <dt>Département</dt><dd>{{ e.department?.nom }}</dd>
          <dt>Responsable du département</dt><dd>{{ e.department?.responsable }}</dd>
          <dt>Poste</dt><dd>{{ e.position?.intitule }}</dd>
          <dt>Salaire de base</dt><dd>{{ e.position?.salaireBase | number: '1.0-2' }} TND</dd>
        </dl>
      </section>

      <p><a class="link" routerLink="/employes">← Retour à la liste</a></p>
    } @else {
      <p>Chargement…</p>
    }

    @if (confirming() && employee(); as e) {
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
export class EmployeeDetail {
  private service = inject(EmployeesService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  employee = signal<Employee | null>(null);
  error = signal<string | null>(null);

  confirming = signal(false);
  deleting = signal(false);
  deleteError = signal<string | null>(null);

  constructor() {
    this.service.getOne(this.id).subscribe({
      next: (e) => this.employee.set(e),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  askDelete() {
    this.deleteError.set(null);
    this.confirming.set(true);
  }

  closeDialog() {
    this.confirming.set(false);
    this.deleting.set(false);
    this.deleteError.set(null);
  }

  confirmDelete() {
    this.deleting.set(true);
    this.deleteError.set(null);
    this.service.remove(this.id).subscribe({
      next: () => {
        this.toast.show('Employé supprimé');
        this.router.navigate(['/employes']);
      },
      error: (err) => {
        this.deleteError.set(apiErrorMessage(err));
        this.deleting.set(false);
      },
    });
  }
}
