import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './api';
import { Employee, EmployeeInput } from './models';

@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private http = inject(HttpClient);
  private url = `${API_URL}/employees`;

  getAll() { return this.http.get<Employee[]>(this.url); }
  getOne(id: string) { return this.http.get<Employee>(`${this.url}/${id}`); }
  create(data: EmployeeInput) { return this.http.post<Employee>(this.url, data); }
  update(id: string, data: Partial<EmployeeInput>) { return this.http.patch<Employee>(`${this.url}/${id}`, data); }
  remove(id: string) { return this.http.delete<Employee>(`${this.url}/${id}`); }
}
