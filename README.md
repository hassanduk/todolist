# Todo Diario

Aplicación web local tipo Todo List para XAMPP, con frontend React + Vite + Tailwind CSS y backend PHP nativo con PDO sobre MySQL/MariaDB.

## Estructura

```text
todolist/
  api/                 API REST PHP
  database/schema.sql  Base de datos y tablas
  frontend/            App React + Vite
```

## 1. Crear la base de datos

1. Abre XAMPP y levanta Apache y MySQL.
2. Entra a `http://localhost/phpmyadmin`.
3. Importa el archivo `database/schema.sql`.
4. El script crea la base de datos `todolist_app` y las tablas `users`, `todos` y `subtasks`.

Si ya tenías la base creada con una versión anterior, no necesitas recrearla:
la API agrega automáticamente la tabla de usuarios, la columna `user_id` en
`todos`, las columnas de continuidad diaria y los índices necesarios al volver
a cargar la aplicación. Las tareas antiguas quedan asignadas al usuario local
`local@todolist.test` con contraseña `todolist123`.

## 2. Configurar conexión PHP

Edita `api/config/database.php` si tu MySQL local no usa los valores por defecto:

```php
private string $host = '127.0.0.1';
private string $database = 'todolist_app';
private string $username = 'root';
private string $password = '';
```

## 3. Probar la API

Con Apache levantado, la API queda disponible en:

```text
http://localhost/todolist/api
```

Endpoint de ejemplo:

```text
http://localhost/todolist/api/todos?date=2026-06-25
```

Los endpoints de tareas requieren una sesión iniciada. Desde el frontend puedes
registrar usuarios nuevos o entrar con el usuario local creado para conservar
datos anteriores.

## 4. Ejecutar el frontend

```bash
cd frontend
npm install
npm run dev
```

Vite mostrará una URL local, normalmente:

```text
http://localhost:5173
```

El frontend consume por defecto la API del mismo dominio:

```text
/api
```

En local, si tu API está bajo XAMPP en `http://localhost/todolist/api`, crea
`frontend/.env`:

```text
VITE_API_BASE_URL=http://localhost/todolist/api
```

En producción, si el frontend y la carpeta `api/` están juntos en
`public_html`, no necesitas definir `VITE_API_BASE_URL`.

Si necesitas cambiar la URL de la API para otro dominio o subcarpeta, crea
`frontend/.env` antes de compilar:

```bash
VITE_API_BASE_URL=https://tudominio.com/api
```

## Continuidad de tareas pendientes

Cuando abres una fecha hábil, la API duplica automáticamente las tareas no
completadas desde su última versión abierta. Los sábados y domingos se saltan.
Al completar cualquier copia, se cierra toda la cadena de la tarea y queda
registrada su duración total en días hábiles.

## Endpoints principales

```text
GET    /api/auth/me
POST   /api/auth/register
POST   /api/auth/login
PUT    /api/auth/profile
POST   /api/auth/logout

GET    /api/todos?date=YYYY-MM-DD
GET    /api/calendar?month=YYYY-MM
POST   /api/todos
PUT    /api/todos/{id}
DELETE /api/todos/{id}
PATCH  /api/todos/{id}/complete

POST   /api/subtasks
PUT    /api/subtasks/{id}
DELETE /api/subtasks/{id}
PATCH  /api/subtasks/{id}/toggle
PATCH  /api/subtasks/{id}/move
```
