-- Crea la base de datos y las tablas de Barbería turnos.
-- Se puede correr las veces que quieras: no borra nada que ya exista.

CREATE DATABASE IF NOT EXISTS barberia_turnos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE barberia_turnos;

CREATE TABLE IF NOT EXISTS usuarios (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(100) NOT NULL,
  email       VARCHAR(255) NOT NULL UNIQUE,
  contrasena  VARCHAR(255) NOT NULL,          -- acá va el HASH de bcrypt, nunca la contraseña real
  rol         ENUM('cliente', 'barbero', 'admin') NOT NULL DEFAULT 'cliente',
  creado_en   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS barberos (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(60) NOT NULL,
  especialidad  VARCHAR(80) NOT NULL DEFAULT '',
  activo        BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS servicios (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre    VARCHAR(80) NOT NULL,
  duracion  SMALLINT UNSIGNED NOT NULL,        -- en minutos
  precio    INT UNSIGNED NOT NULL,             -- en pesos
  activo    BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE = InnoDB;

-- inicio y fin están en hora de la barbería (ver src/config/barberia.ts).
-- precio se copia del servicio al reservar: si después sube, los turnos viejos no cambian.
CREATE TABLE IF NOT EXISTS turnos (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cliente_id   INT UNSIGNED NOT NULL,
  barbero_id   INT UNSIGNED NOT NULL,
  servicio_id  INT UNSIGNED NOT NULL,
  inicio       DATETIME NOT NULL,
  fin          DATETIME NOT NULL,
  precio       INT UNSIGNED NOT NULL,
  estado       ENUM('confirmado', 'completado', 'ausente', 'cancelado') NOT NULL DEFAULT 'confirmado',
  creado_en    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cliente_id) REFERENCES usuarios (id),
  FOREIGN KEY (barbero_id) REFERENCES barberos (id),
  FOREIGN KEY (servicio_id) REFERENCES servicios (id),
  INDEX turnos_barbero_inicio (barbero_id, inicio),
  INDEX turnos_cliente_inicio (cliente_id, inicio),
  INDEX turnos_inicio (inicio)
) ENGINE = InnoDB;

-- Turnos que anota el jefe para alguien sin cuenta (llamó o entró a la barbería):
-- cliente_id queda vacío y se guardan el nombre y, si lo dio, el teléfono.
ALTER TABLE turnos
  MODIFY cliente_id INT UNSIGNED NULL,
  ADD COLUMN IF NOT EXISTS cliente_nombre VARCHAR(100) NULL AFTER cliente_id,
  ADD COLUMN IF NOT EXISTS cliente_telefono VARCHAR(30) NULL AFTER cliente_nombre;

-- Feriados, vacaciones y horas sueltas en las que no se atiende.
-- barbero_id vacío = toda la barbería. "hasta" no está incluido.
CREATE TABLE IF NOT EXISTS bloqueos (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  barbero_id  INT UNSIGNED NULL,
  desde       DATETIME NOT NULL,
  hasta       DATETIME NOT NULL,
  motivo      VARCHAR(80) NOT NULL DEFAULT '',
  FOREIGN KEY (barbero_id) REFERENCES barberos (id),
  INDEX bloqueos_hasta (hasta)
) ENGINE = InnoDB;

-- Datos de arranque: solo se cargan si la tabla está vacía. Editalos desde el panel.
INSERT INTO barberos (nombre, especialidad)
SELECT * FROM (
  SELECT 'Nico' AS nombre, 'Degradés' AS especialidad
  UNION ALL SELECT 'Tomi', 'Barba y navaja'
  UNION ALL SELECT 'Facu', 'Cortes clásicos'
) AS iniciales
WHERE NOT EXISTS (SELECT 1 FROM barberos);

INSERT INTO servicios (nombre, duracion, precio)
SELECT * FROM (
  SELECT 'Corte clásico' AS nombre, 30 AS duracion, 8000 AS precio
  UNION ALL SELECT 'Degradé', 40, 9500
  UNION ALL SELECT 'Barba', 20, 5000
  UNION ALL SELECT 'Corte + barba', 45, 12000
  UNION ALL SELECT 'Perfilado de cejas', 10, 2500
  UNION ALL SELECT 'Afeitado con navaja', 30, 7000
) AS iniciales
WHERE NOT EXISTS (SELECT 1 FROM servicios);
