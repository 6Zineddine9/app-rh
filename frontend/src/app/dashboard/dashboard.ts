import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { API_URL } from '../core/api';
import { DepartmentsService } from '../core/departments.service';
import { EmployeesService } from '../core/employees.service';
import { Employee } from '../core/models';
import { PositionsService } from '../core/positions.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe],
  template: `
    <h1>Tableau de bord</h1>

    @if (error()) {
      <p class="error">{{ error() }}</p>
    }

    @if (counts(); as c) {
      <section class="cards">
        <a class="card" routerLink="/employes"><strong>{{ c.employees }}</strong><span>Employés</span></a>
        <a class="card" routerLink="/departements"><strong>{{ c.departments }}</strong><span>Départements</span></a>
        <a class="card" routerLink="/postes"><strong>{{ c.positions }}</strong><span>Postes</span></a>
      </section>

      <div class="actions-row">
        <a class="btn btn-primary" routerLink="/employes/nouveau">+ Nouvel employé</a>
        <a class="btn btn-secondary" routerLink="/departements/nouveau">+ Nouveau département</a>
        <a class="btn btn-secondary" routerLink="/postes/nouveau">+ Nouveau poste</a>
      </div>

      <h2>Dernières enregistrements</h2>
      @if (recent().length === 0) {
        <p class="empty">Aucun employé pour le moment.</p>
      } @else {
        <table class="table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Département</th>
              <th>Poste</th>
              <th>Embauche</th>
            </tr>
          </thead>
          <tbody>
            @for (e of recent(); track e.id) {
              <tr>
                <td><a class="link" [routerLink]="['/employes', e.id]">{{ e.prenom }} {{ e.nom }}</a></td>
                <td>{{ e.department?.nom }}</td>
                <td>{{ e.position?.intitule }}</td>
                <td>{{ e.dateEmbauche | date: 'dd/MM/yyyy' : 'UTC' }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    }

    @if (!error() && !counts()) {
      <p>Chargement…</p>
    }
  `,
  styles: `
    .cards { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
    .card {
      display: flex; flex-direction: column; gap: 4px;
      min-width: 200px; padding: 20px 24px;
      background: #fff; border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
      color: inherit; text-decoration: none;
    }
    .card strong { font-size: 2rem; color: #1f4e79; }
    .actions-row { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 32px; }
    h2 { margin: 0 0 16px; font-size: 1.2rem; }
  `,
})
export class Dashboard {
  private employees = inject(EmployeesService);
  private departments = inject(DepartmentsService);
  private positions = inject(PositionsService);

  counts = signal<{ employees: number; departments: number; positions: number } | null>(null);
  recent = signal<Employee[]>([]);
  error = signal<string | null>(null);

  constructor() {
    forkJoin({
      employees: this.employees.getAll(),
      departments: this.departments.getAll(),
      positions: this.positions.getAll(),
    }).subscribe({
      next: (r) => {
        this.counts.set({
          employees: r.employees.length,
          departments: r.departments.length,
          positions: r.positions.length,
        });
        this.recent.set(
          [...r.employees]
            .sort((a, b) => b.dateEmbauche.localeCompare(a.dateEmbauche))
            .slice(0, 5),
        );
      },
      error: () =>
        this.error.set(`Impossible de joindre l'API. Vérifiez que le serveur NestJS tourne sur ${API_URL}.`),
    });
  }
}
