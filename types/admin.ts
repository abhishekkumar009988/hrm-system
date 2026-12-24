export interface RoleRecord {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoleOption {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
}

export interface EmployeeLinkOption {
  id: number;
  employeeCode: string;
  fullName: string;
  email: string;
}

export interface SystemUserRecord {
  id: number;
  employeeId: number | null;
  employeeCode: string | null;
  employeeName: string | null;
  username: string;
  email: string;
  roleId: number | null;
  roleCode: string;
  roleLabel: string;
  isActive: boolean;
  createdAt: string;
}
