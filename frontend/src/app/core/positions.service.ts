import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './api';
import { Position, PositionInput } from './models';

@Injectable({ providedIn: 'root' })
export class PositionsService {
  private http = inject(HttpClient);
  private url = `${API_URL}/positions`;

  getAll() { return this.http.get<Position[]>(this.url); }
  getOne(id: string) { return this.http.get<Position>(`${this.url}/${id}`); }
  create(data: PositionInput) { return this.http.post<Position>(this.url, data); }
  update(id: string, data: Partial<PositionInput>) { return this.http.patch<Position>(`${this.url}/${id}`, data); }
  remove(id: string) { return this.http.delete<Position>(`${this.url}/${id}`); }
}
