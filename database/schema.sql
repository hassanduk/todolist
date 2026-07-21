CREATE DATABASE IF NOT EXISTS todolist_app
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE todolist_app;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS todos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  root_todo_id INT NULL,
  carried_from_todo_id INT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  original_task_date DATE NULL,
  task_date DATE NOT NULL,
  status ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending',
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  completed_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_todos_user_id (user_id),
  INDEX idx_todos_root_todo_id (root_todo_id),
  INDEX idx_todos_carried_from_todo_id (carried_from_todo_id),
  INDEX idx_todos_task_date (task_date),
  INDEX idx_todos_status (status),
  INDEX idx_todos_priority (priority),
  CONSTRAINT fk_todos_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_todos_root
    FOREIGN KEY (root_todo_id) REFERENCES todos(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_todos_carried_from
    FOREIGN KEY (carried_from_todo_id) REFERENCES todos(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subtasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  todo_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  is_completed BOOLEAN DEFAULT FALSE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_subtasks_todo_id (todo_id),
  CONSTRAINT fk_subtasks_todo
    FOREIGN KEY (todo_id) REFERENCES todos(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
