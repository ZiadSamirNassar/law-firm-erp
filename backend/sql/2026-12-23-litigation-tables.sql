-- Litigation tables (DATABASE.md 2.1-2.5). MySQL 8.0.16+. Back up first.
-- Safe to re-run: only creates missing tables; never alters or touches existing data.
-- Requires `users` and `clients`. `attachments.attachable_type` already allows CASE and FEE.
-- CREATE TABLE IF NOT EXISTS skips a table that already exists, even if its columns differ.

CREATE TABLE IF NOT EXISTS cases (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_number VARCHAR(255) NOT NULL,
  case_date VARCHAR(255) NOT NULL,
  case_type VARCHAR(255) NOT NULL,
  court VARCHAR(255) NOT NULL,
  case_subject TEXT NULL,
  created_by INT NULL,
  updated_by INT NULL,
  deleted_by INT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  UNIQUE KEY uq_cases_number_date_court (case_number, case_date, court),
  CONSTRAINT fk_cases_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_cases_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_cases_deleted_by FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_clients (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT NOT NULL,
  client_id INT NULL,
  guest_client_name VARCHAR(255) NULL,
  client_state VARCHAR(255) NOT NULL,
  created_by INT NULL,
  updated_by INT NULL,
  deleted_by INT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  KEY idx_case_clients_case_id (case_id),
  KEY idx_case_clients_client_id (client_id),
  CONSTRAINT fk_case_clients_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_case_clients_client FOREIGN KEY (client_id) REFERENCES clients(id),
  CONSTRAINT fk_case_clients_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_case_clients_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_case_clients_deleted_by FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT case_clients_xor_check CHECK (
    (client_id IS NOT NULL AND guest_client_name IS NULL) OR
    (client_id IS NULL AND guest_client_name IS NOT NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_opponents (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT NOT NULL,
  opponent_name VARCHAR(255) NOT NULL,
  opponent_state VARCHAR(255) NULL,
  created_by INT NULL,
  updated_by INT NULL,
  deleted_by INT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  KEY idx_case_opponents_case_id (case_id),
  CONSTRAINT fk_case_opponents_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_case_opponents_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_case_opponents_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_case_opponents_deleted_by FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_sessions (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT NOT NULL,
  session_date DATE NOT NULL,
  session_time TIME NOT NULL,
  session_status VARCHAR(255) NULL,
  session_requirements TEXT NULL,
  session_decision TEXT NULL,
  session_notes TEXT NULL,
  created_by INT NULL,
  updated_by INT NULL,
  deleted_by INT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  UNIQUE KEY uq_case_sessions_slot (case_id, session_date, session_time),
  CONSTRAINT fk_case_sessions_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_case_sessions_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_case_sessions_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_case_sessions_deleted_by FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_fees (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  case_id INT NOT NULL,
  fees_amount DECIMAL(10,2) NOT NULL,
  fees_date DATE NOT NULL,
  fees_description TEXT NULL,
  created_by INT NULL,
  updated_by INT NULL,
  deleted_by INT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  KEY idx_case_fees_case_id (case_id),
  CONSTRAINT fk_case_fees_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_case_fees_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_case_fees_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_case_fees_deleted_by FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT case_fees_amount_check CHECK (fees_amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
