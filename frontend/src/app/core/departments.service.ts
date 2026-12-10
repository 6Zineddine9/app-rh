import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './api';
import { Department, DepartmentInput } from './models';

@Injectable({ providedIn: 'root' })
export class DepartmentsService {
  private http = inject(HttpClient);
  private url = `${API_URL}/departments`;

  getAll() { return this.http.get<Department[]>(this.url); }
  getOne(id: string) { return this.http.get<Department>(`${this.url}/${id}`); }
  create(data: DepartmentInput) { return this.http.post<Department>(this.url, data); }
  update(id: string, data: Partial<DepartmentInput>) { return this.http.patch<Department>(`${this.url}/${id}`, data); }
  remove(id: string) { return this.http.delete<Department>(`${this.url}/${id}`); }
}
