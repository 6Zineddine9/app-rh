import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },

      {
        path: 'employes',
        loadComponent: () => import('./employees/employees-list').then((m) => m.EmployeesList),
      },
      {
        path: 'employes/nouveau',
        loadComponent: () => import('./employees/employee-form').then((m) => m.EmployeeForm),
      },
      {
        path: 'employes/:id/modifier',
        loadComponent: () => import('./employees/employee-form').then((m) => m.EmployeeForm),
      },
      {
        path: 'employes/:id',
        loadComponent: () => import('./employees/employee-detail').then((m) => m.EmployeeDetail),
      },

      {
        path: 'departements',
        loadComponent: () => import('./departments/departments-list').then((m) => m.DepartmentsList),
      },
      {
        path: 'departements/nouveau',
        loadComponent: () => import('./departments/department-form').then((m) => m.DepartmentForm),
      },
      {
        path: 'departements/:id/modifier',
        loadComponent: () => import('./departments/department-form').then((m) => m.DepartmentForm),
      },

      {
        path: 'postes',
        loadComponent: () => import('./positions/positions-list').then((m) => m.PositionsList),
      },
      {
        path: 'postes/nouveau',
        loadComponent: () => import('./positions/position-form').then((m) => m.PositionForm),
      },
      {
        path: 'postes/:id/modifier',
        loadComponent: () => import('./positions/position-form').then((m) => m.PositionForm),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
