export interface Department {
  id: string;
  nom: string;
  responsable: string;
}

export interface Position {
  id: string;
  intitule: string;
  salaireBase: number;
}

export interface Employee {
  id: string;
  matricule: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  dateEmbauche: string; // ISO date string sent by the API
  departmentId: string;
  positionId: string;
  department?: Department;
  position?: Position;
}

export type DepartmentInput = Omit<Department, 'id'>;
export type PositionInput = Omit<Position, 'id'>;
export type EmployeeInput = Omit<Employee, 'id' | 'department' | 'position'>;
