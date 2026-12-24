-- NexaHR Enterprise HRM & Administration - MySQL 8.x Schema
-- Run this file in MySQL Workbench (File -> Open SQL Script -> Execute)
-- or via MySQL CLI to create the database, tables, and starter seed data.

CREATE DATABASE IF NOT EXISTS `hrm_system`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `hrm_system`;

CREATE TABLE IF NOT EXISTS `departments` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(20) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `cost_center` VARCHAR(40) NULL,
  `lead_name` VARCHAR(100) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_departments_code` (`code`),
  UNIQUE KEY `uq_departments_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `designations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(20) NOT NULL,
  `title` VARCHAR(100) NOT NULL,
  `grade_level` VARCHAR(30) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_designations_code` (`code`),
  UNIQUE KEY `uq_designations_title` (`title`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `employees` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_code` VARCHAR(24) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(32) NULL,
  `department_id` INT UNSIGNED NULL,
  `designation_id` INT UNSIGNED NULL,
  `employment_status` ENUM('active', 'on_leave', 'probation', 'exited') NOT NULL DEFAULT 'active',
  `hire_date` DATE NOT NULL,
  `base_salary` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_employees_code` (`employee_code`),
  UNIQUE KEY `uq_employees_email` (`email`),
  KEY `idx_employees_department` (`department_id`),
  KEY `idx_employees_designation` (`designation_id`),
  KEY `idx_employees_status` (`employment_status`),
  CONSTRAINT `fk_employees_department`
    FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_employees_designation`
    FOREIGN KEY (`designation_id`) REFERENCES `designations` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `attendance_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `work_date` DATE NOT NULL,
  `check_in` TIME NULL,
  `check_out` TIME NULL,
  `status` ENUM('present', 'late', 'half_day', 'absent') NOT NULL DEFAULT 'present',
  `notes` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_attendance_employee_date` (`employee_id`, `work_date`),
  CONSTRAINT `fk_attendance_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `leave_requests` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `leave_type` ENUM('annual', 'sick', 'casual', 'unpaid') NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `reason` VARCHAR(255) NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_leave_employee_status` (`employee_id`, `status`),
  CONSTRAINT `fk_leave_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payroll_runs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `period_label` VARCHAR(40) NOT NULL,
  `pay_date` DATE NOT NULL,
  `status` ENUM('draft', 'processed', 'paid') NOT NULL DEFAULT 'draft',
  `total_gross` DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payroll_period` (`period_label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pay_slips` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `payroll_run_id` INT UNSIGNED NOT NULL,
  `employee_id` INT UNSIGNED NOT NULL,
  `gross_salary` DECIMAL(12, 2) NOT NULL,
  `deductions` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `net_salary` DECIMAL(12, 2) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payslip_run_employee` (`payroll_run_id`, `employee_id`),
  CONSTRAINT `fk_payslip_run`
    FOREIGN KEY (`payroll_run_id`) REFERENCES `payroll_runs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_payslip_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_roles_code` (`code`),
  UNIQUE KEY `uq_roles_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `system_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NULL,
  `username` VARCHAR(60) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `role_id` INT UNSIGNED NULL,
  `role_name` VARCHAR(60) NOT NULL DEFAULT 'hr_viewer',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_system_users_username` (`username`),
  UNIQUE KEY `uq_system_users_email` (`email`),
  KEY `idx_system_users_role` (`role_id`),
  CONSTRAINT `fk_system_users_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_system_users_role`
    FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial reference data
INSERT IGNORE INTO `departments` (`id`, `code`, `name`, `cost_center`, `lead_name`) VALUES
  (1, 'ENG', 'Engineering', 'CC-100', 'Ayesha Khan'),
  (2, 'HR', 'Human Resources', 'CC-200', 'Bilal Ahmed'),
  (3, 'FIN', 'Finance & Payroll', 'CC-300', 'Sara Raza'),
  (4, 'OPS', 'Operations', 'CC-400', 'Usman Tariq');

INSERT IGNORE INTO `designations` (`id`, `code`, `title`, `grade_level`) VALUES
  (1, 'SWE-SR', 'Senior Software Engineer', 'L5'),
  (2, 'HR-MGR', 'HR Manager', 'M2'),
  (3, 'FIN-AN', 'Payroll Analyst', 'L4'),
  (4, 'OPS-LD', 'Operations Lead', 'M1');

INSERT IGNORE INTO `employees`
  (`id`, `employee_code`, `full_name`, `email`, `phone`, `department_id`, `designation_id`, `employment_status`, `hire_date`, `base_salary`)
VALUES
  (1, 'EMP-1001', 'Ayesha Khan', 'ayesha.khan@nexahr.local', '+92-300-5550101', 1, 1, 'active', '2024-03-15', 185000.00),
  (2, 'EMP-1002', 'Bilal Ahmed', 'bilal.ahmed@nexahr.local', '+92-300-5550102', 2, 2, 'active', '2023-11-01', 165000.00),
  (3, 'EMP-1003', 'Sara Raza', 'sara.raza@nexahr.local', '+92-300-5550103', 3, 3, 'probation', '2026-09-10', 120000.00),
  (4, 'EMP-1004', 'Usman Tariq', 'usman.tariq@nexahr.local', '+92-300-5550104', 4, 4, 'on_leave', '2025-01-20', 145000.00);

INSERT IGNORE INTO `roles` (`id`, `code`, `name`, `description`, `is_active`) VALUES
  (1, 'super_admin', 'Super Admin', 'Full access to all HRM, payroll, and administration modules.', 1),
  (2, 'hr_admin', 'HR Admin', 'Manage employees, departments, attendance, leave, and user accounts.', 1),
  (3, 'department_lead', 'Department Lead', 'View team records and approve department leave requests.', 1),
  (4, 'payroll_officer', 'Payroll Officer', 'Manage salary cycles, pay runs, and employee pay slips.', 1),
  (5, 'hr_viewer', 'HR Viewer', 'Read-only access to basic employee directory views.', 1);

INSERT IGNORE INTO `system_users` (`id`, `employee_id`, `username`, `email`, `role_id`, `role_name`, `is_active`) VALUES
  (1, 2, 'bilal.hr', 'bilal.ahmed@nexahr.local', 2, 'hr_admin', 1),
  (2, 1, 'ayesha.eng', 'ayesha.khan@nexahr.local', 3, 'department_lead', 1);

CREATE TABLE IF NOT EXISTS `role_permissions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_id` INT UNSIGNED NOT NULL,
  `module_key` VARCHAR(40) NOT NULL,
  `can_read` TINYINT(1) NOT NULL DEFAULT 0,
  `can_write` TINYINT(1) NOT NULL DEFAULT 0,
  `can_delete` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_role_module` (`role_id`, `module_key`),
  CONSTRAINT `fk_role_permissions_role`
    FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_name` VARCHAR(80) NOT NULL DEFAULT 'System',
  `action` VARCHAR(40) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` VARCHAR(40) NULL,
  `summary` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_entity` (`entity_type`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(120) NOT NULL,
  `message` VARCHAR(255) NOT NULL,
  `severity` ENUM('info', 'success', 'warning', 'danger') NOT NULL DEFAULT 'info',
  `target_nav_id` VARCHAR(60) NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_read` (`is_read`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `employee_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `doc_type` VARCHAR(40) NOT NULL,
  `title` VARCHAR(140) NOT NULL,
  `file_ref` VARCHAR(255) NULL,
  `expiry_date` DATE NULL,
  `status` ENUM('valid', 'expiring_soon', 'expired') NOT NULL DEFAULT 'valid',
  `notes` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_documents_employee` (`employee_id`),
  CONSTRAINT `fk_documents_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `employee_exits` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id` INT UNSIGNED NOT NULL,
  `exit_type` ENUM('resignation', 'termination', 'retirement', 'contract_end') NOT NULL DEFAULT 'resignation',
  `resignation_date` DATE NOT NULL,
  `last_working_day` DATE NOT NULL,
  `clearance_status` ENUM('pending', 'in_progress', 'completed') NOT NULL DEFAULT 'pending',
  `settlement_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `exit_notes` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_employee_exit` (`employee_id`),
  CONSTRAINT `fk_exits_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
