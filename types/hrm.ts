export type EmploymentStatus = "active" | "on_leave" | "probation" | "exited";

export interface EmployeeRecord {
  id: number;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  departmentId: number | null;
  departmentName: string | null;
  designationId: number | null;
  designationTitle: string | null;
  employmentStatus: EmploymentStatus;
  hireDate: string;
  baseSalary: number;
}

export interface DepartmentOption {
  id: number;
  code: string;
  name: string;
}

export interface DesignationOption {
  id: number;
  code: string;
  title: string;
  gradeLevel: string | null;
}

export interface DbHealthResponse {
  connected: boolean;
  config: {
    host: string;
    port: number;
    user: string;
    database: string;
    passwordConfigured: boolean;
  };
  serverVersion?: string;
  activeDatabase?: string;
  tables?: Array<{ name: string; rows: number }>;
  latencyMs: number;
  error?: string;
  code?: string;
}
