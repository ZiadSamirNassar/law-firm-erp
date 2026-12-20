-- Run once on every database (local + production). Back up first.

-- 0) PRE-CHECK: must return 0 rows, otherwise fix these clients before step 1.
SELECT id FROM clients WHERE national_id IS NULL AND passport IS NULL;

-- 1) clients: audit columns + identity CHECK (MySQL 8.0.16+)
ALTER TABLE clients
  ADD COLUMN created_by INT NULL,
  ADD COLUMN updated_by INT NULL;

ALTER TABLE clients
  ADD CONSTRAINT fk_clients_created_by
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_clients_updated_by
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE clients
  ADD CONSTRAINT clients_identity_check
    CHECK (national_id IS NOT NULL OR passport IS NOT NULL);

-- 2) attachments: CLIENT type, audit columns, soft delete
ALTER TABLE attachments
  MODIFY COLUMN attachable_type ENUM('CASE','FEE','POA','CLIENT') NOT NULL,
  ADD COLUMN created_by INT NULL,
  ADD COLUMN updated_by INT NULL,
  ADD COLUMN deleted_at DATETIME NULL;

ALTER TABLE attachments
  ADD CONSTRAINT fk_attachments_created_by
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_attachments_updated_by
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;

-- 3) power_of_attorneys
CREATE TABLE power_of_attorneys (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  power_number VARCHAR(255) NOT NULL,
  power_letter VARCHAR(255) NOT NULL,
  power_date DATE NOT NULL,
  created_by INT NULL,
  updated_by INT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  UNIQUE KEY uq_poa_letter_number_date (power_letter, power_number, power_date),
  CONSTRAINT fk_poa_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_poa_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4) poa_clients (strict XOR: client_id OR guest_client_name)
CREATE TABLE poa_clients (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  poa_id INT NOT NULL,
  client_id INT NULL,
  guest_client_name VARCHAR(255) NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  UNIQUE KEY uq_poa_clients_poa_client (poa_id, client_id),
  CONSTRAINT fk_poa_clients_poa FOREIGN KEY (poa_id) REFERENCES power_of_attorneys(id) ON DELETE CASCADE,
  CONSTRAINT fk_poa_clients_client FOREIGN KEY (client_id) REFERENCES clients(id),
  CONSTRAINT poa_clients_xor_check CHECK (
    (client_id IS NOT NULL AND guest_client_name IS NULL) OR
    (client_id IS NULL AND guest_client_name IS NOT NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- If your MySQL rejects the CHECK together with the FK, drop poa_clients_xor_check:
-- the service layer and the model validator already enforce the XOR.