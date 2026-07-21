<?php

declare(strict_types=1);

require_once __DIR__ . '/config/database.php';

session_start();

header('Content-Type: application/json; charset=utf-8');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
header("Access-Control-Allow-Origin: {$origin}");
header('Access-Control-Allow-Credentials: true');
header('Vary: Origin');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function jsonResponse(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) {
        return [];
    }

    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonResponse(['success' => false, 'message' => 'JSON inválido.'], 400);
    }

    return $decoded;
}

function cleanString(?string $value): ?string
{
    if ($value === null) {
        return null;
    }

    $trimmed = trim($value);
    return $trimmed === '' ? null : $trimmed;
}

function requireInt(mixed $value, string $field): int
{
    if (!is_numeric($value) || (int) $value < 1) {
        jsonResponse(['success' => false, 'message' => "El campo {$field} es obligatorio."], 422);
    }

    return (int) $value;
}

function validateDate(string $date): bool
{
    $dt = DateTime::createFromFormat('Y-m-d', $date);
    return $dt !== false && $dt->format('Y-m-d') === $date;
}

function validateMonth(string $month): bool
{
    $dt = DateTime::createFromFormat('Y-m', $month);
    return $dt !== false && $dt->format('Y-m') === $month;
}

function ensureSchema(PDO $pdo): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            email VARCHAR(180) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uq_users_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $seed = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $seed->execute(['email' => 'local@todolist.test']);
    $defaultUserId = $seed->fetchColumn();
    if (!$defaultUserId) {
        $insert = $pdo->prepare(
            'INSERT INTO users (name, email, password_hash) VALUES (:name, :email, :password_hash)'
        );
        $insert->execute([
            'name' => 'Usuario local',
            'email' => 'local@todolist.test',
            'password_hash' => password_hash('todolist123', PASSWORD_DEFAULT),
        ]);
        $defaultUserId = (int) $pdo->lastInsertId();
    }

    $columns = [];
    $stmt = $pdo->query('SHOW COLUMNS FROM todos');
    foreach ($stmt->fetchAll() as $column) {
        $columns[$column['Field']] = true;
    }

    $additions = [
        'user_id' => 'ADD COLUMN user_id INT NULL AFTER id',
        'root_todo_id' => 'ADD COLUMN root_todo_id INT NULL AFTER id',
        'carried_from_todo_id' => 'ADD COLUMN carried_from_todo_id INT NULL AFTER root_todo_id',
        'original_task_date' => 'ADD COLUMN original_task_date DATE NULL AFTER description',
        'completed_at' => 'ADD COLUMN completed_at DATETIME NULL AFTER priority',
    ];

    foreach ($additions as $column => $sql) {
        if (!isset($columns[$column])) {
            $pdo->exec("ALTER TABLE todos {$sql}");
        }
    }

    $pdo->exec('UPDATE todos SET user_id = ' . (int) $defaultUserId . ' WHERE user_id IS NULL');
    $userIdInfo = $pdo->query("SHOW COLUMNS FROM todos LIKE 'user_id'")->fetch();
    if ($userIdInfo && strtoupper((string) $userIdInfo['Null']) === 'YES') {
        $pdo->exec('ALTER TABLE todos MODIFY user_id INT NOT NULL');
    }

    $indexes = [];
    $indexStmt = $pdo->query('SHOW INDEX FROM todos');
    foreach ($indexStmt->fetchAll() as $index) {
        $indexes[$index['Key_name']] = true;
    }
    if (!isset($indexes['idx_todos_user_id'])) {
        $pdo->exec('ALTER TABLE todos ADD INDEX idx_todos_user_id (user_id)');
    }
    $constraint = $pdo->prepare(
        "SELECT COUNT(*)
         FROM information_schema.TABLE_CONSTRAINTS
         WHERE CONSTRAINT_SCHEMA = DATABASE()
            AND TABLE_NAME = 'todos'
            AND CONSTRAINT_NAME = 'fk_todos_user'"
    );
    $constraint->execute();
    if ((int) $constraint->fetchColumn() === 0) {
        $pdo->exec('ALTER TABLE todos ADD CONSTRAINT fk_todos_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE');
    }
}

function publicUser(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
    ];
}

function fetchUserById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT id, name, email FROM users WHERE id = :id');
    $stmt->execute(['id' => $id]);
    $user = $stmt->fetch();

    return $user ?: null;
}

function currentUser(PDO $pdo): ?array
{
    $userId = $_SESSION['user_id'] ?? null;
    if (!is_numeric($userId)) {
        return null;
    }

    return fetchUserById($pdo, (int) $userId);
}

function requireUser(PDO $pdo): array
{
    $user = currentUser($pdo);
    if (!$user) {
        jsonResponse(['success' => false, 'message' => 'Debes iniciar sesión.'], 401);
    }

    return $user;
}

function routeSegments(): array
{
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
    $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
    $route = $base !== '' && str_starts_with($path, $base) ? substr($path, strlen($base)) : $path;
    $route = preg_replace('#^/index\.php#', '', $route) ?: '/';
    $route = trim($route, '/');

    return $route === '' ? [] : explode('/', $route);
}

function fetchTodo(PDO $pdo, int $id, int $userId): ?array
{
    $stmt = $pdo->prepare(
        "SELECT
            t.*,
            COUNT(s.id) AS total_subtasks,
            COALESCE(SUM(CASE WHEN s.is_completed = 1 THEN 1 ELSE 0 END), 0) AS completed_subtasks
        FROM todos t
        LEFT JOIN subtasks s ON s.todo_id = t.id
        WHERE t.id = :id AND t.user_id = :user_id
        GROUP BY t.id"
    );
    $stmt->execute(['id' => $id, 'user_id' => $userId]);
    $todo = $stmt->fetch();

    if (!$todo) {
        return null;
    }

    $todo['subtasks'] = fetchSubtasks($pdo, [$id])[$id] ?? [];
    return decorateTodo($todo);
}

function fetchSubtasks(PDO $pdo, array $todoIds): array
{
    if ($todoIds === []) {
        return [];
    }

    $placeholders = implode(',', array_fill(0, count($todoIds), '?'));
    $stmt = $pdo->prepare("SELECT * FROM subtasks WHERE todo_id IN ({$placeholders}) ORDER BY sort_order ASC, id ASC");
    $stmt->execute($todoIds);

    $grouped = [];
    foreach ($stmt->fetchAll() as $subtask) {
        $subtask['id'] = (int) $subtask['id'];
        $subtask['todo_id'] = (int) $subtask['todo_id'];
        $subtask['is_completed'] = (bool) $subtask['is_completed'];
        $subtask['sort_order'] = (int) $subtask['sort_order'];
        $grouped[$subtask['todo_id']][] = $subtask;
    }

    return $grouped;
}

function decorateTodo(array $todo): array
{
    $totalSubtasks = (int) ($todo['total_subtasks'] ?? 0);
    $completedSubtasks = (int) ($todo['completed_subtasks'] ?? 0);
    $progress = $totalSubtasks > 0
        ? (int) round(($completedSubtasks / $totalSubtasks) * 100)
        : ($todo['status'] === 'completed' ? 100 : 0);

    $todo['id'] = (int) $todo['id'];
    $todo['total_subtasks'] = $totalSubtasks;
    $todo['completed_subtasks'] = $completedSubtasks;
    $todo['progress_percentage'] = $progress;
    $todo['subtasks'] = $todo['subtasks'] ?? [];
    $todo['root_todo_id'] = isset($todo['root_todo_id']) ? (int) $todo['root_todo_id'] : null;
    $todo['carried_from_todo_id'] = isset($todo['carried_from_todo_id']) ? (int) $todo['carried_from_todo_id'] : null;
    $todo['original_task_date'] = $todo['original_task_date'] ?: $todo['task_date'];
    $endDate = $todo['completed_at'] ? substr((string) $todo['completed_at'], 0, 10) : $todo['task_date'];
    $todo['duration_calendar_days'] = daysBetweenInclusive($todo['original_task_date'], $endDate);
    $todo['duration_business_days'] = businessDaysBetweenInclusive($todo['original_task_date'], $endDate);

    return $todo;
}

function daysBetweenInclusive(string $startDate, string $endDate): int
{
    $start = new DateTimeImmutable($startDate);
    $end = new DateTimeImmutable($endDate);
    if ($end < $start) {
        return 1;
    }

    return ((int) $start->diff($end)->days) + 1;
}

function isBusinessDay(DateTimeImmutable $date): bool
{
    return (int) $date->format('N') <= 5;
}

function businessDaysBetweenInclusive(string $startDate, string $endDate): int
{
    $start = new DateTimeImmutable($startDate);
    $end = new DateTimeImmutable($endDate);
    if ($end < $start) {
        return 1;
    }

    $days = 0;
    for ($cursor = $start; $cursor <= $end; $cursor = $cursor->modify('+1 day')) {
        if (isBusinessDay($cursor)) {
            $days++;
        }
    }

    return max(1, $days);
}

function carryPendingTodos(PDO $pdo, string $date, int $userId): void
{
    $targetDate = new DateTimeImmutable($date);
    if (!isBusinessDay($targetDate)) {
        return;
    }

    $stmt = $pdo->prepare(
        "SELECT t.*
        FROM todos t
        INNER JOIN (
            SELECT COALESCE(root_todo_id, id) AS chain_id, MAX(task_date) AS task_date
            FROM todos
            WHERE task_date < :target_date AND user_id = :user_id_inner
            GROUP BY COALESCE(root_todo_id, id)
        ) latest ON latest.chain_id = COALESCE(t.root_todo_id, t.id)
            AND latest.task_date = t.task_date
        WHERE t.user_id = :user_id
            AND t.status <> 'completed'
            AND NOT EXISTS (
                SELECT 1
                FROM todos completed
                WHERE COALESCE(completed.root_todo_id, completed.id) = COALESCE(t.root_todo_id, t.id)
                    AND completed.user_id = :completed_user_id
                    AND completed.completed_at IS NOT NULL
            )
            AND NOT EXISTS (
                SELECT 1
                FROM todos current_day
                WHERE COALESCE(current_day.root_todo_id, current_day.id) = COALESCE(t.root_todo_id, t.id)
                    AND current_day.user_id = :current_day_user_id
                    AND current_day.task_date = :current_date
            )"
    );
    $stmt->execute([
        'target_date' => $date,
        'current_date' => $date,
        'user_id' => $userId,
        'user_id_inner' => $userId,
        'completed_user_id' => $userId,
        'current_day_user_id' => $userId,
    ]);
    $pendingTodos = $stmt->fetchAll();

    foreach ($pendingTodos as $todo) {
        $lastDate = new DateTimeImmutable($todo['task_date']);
        if ($lastDate >= $targetDate) {
            continue;
        }

        $rootTodoId = (int) ($todo['root_todo_id'] ?: $todo['id']);
        $originalTaskDate = $todo['original_task_date'] ?: $todo['task_date'];

        $pdo->beginTransaction();
        try {
            $insert = $pdo->prepare(
                "INSERT INTO todos
                    (user_id, root_todo_id, carried_from_todo_id, title, description, original_task_date, task_date, status, priority)
                VALUES
                    (:user_id, :root_todo_id, :carried_from_todo_id, :title, :description, :original_task_date, :task_date, :status, :priority)"
            );
            $insert->execute([
                'user_id' => $userId,
                'root_todo_id' => $rootTodoId,
                'carried_from_todo_id' => (int) $todo['id'],
                'title' => $todo['title'],
                'description' => $todo['description'],
                'original_task_date' => $originalTaskDate,
                'task_date' => $date,
                'status' => $todo['status'],
                'priority' => $todo['priority'],
            ]);

            $newTodoId = (int) $pdo->lastInsertId();
            $subtasks = $pdo->prepare('SELECT title, is_completed, sort_order FROM subtasks WHERE todo_id = :todo_id ORDER BY sort_order ASC, id ASC');
            $subtasks->execute(['todo_id' => (int) $todo['id']]);
            $subtaskInsert = $pdo->prepare(
                'INSERT INTO subtasks (todo_id, title, is_completed, sort_order)
                 VALUES (:todo_id, :title, :is_completed, :sort_order)'
            );

            foreach ($subtasks->fetchAll() as $subtask) {
                $subtaskInsert->execute([
                    'todo_id' => $newTodoId,
                    'title' => $subtask['title'],
                    'is_completed' => (int) $subtask['is_completed'],
                    'sort_order' => (int) $subtask['sort_order'],
                ]);
            }

            $pdo->commit();
        } catch (Throwable $error) {
            $pdo->rollBack();
            throw $error;
        }
    }
}

function dailySummary(array $todos): array
{
    $summary = [
        'total_tasks' => count($todos),
        'completed_tasks' => 0,
        'pending_tasks' => 0,
        'day_progress_percentage' => 0,
        'completed_subtasks' => 0,
        'total_subtasks' => 0,
    ];

    $progressSum = 0;
    foreach ($todos as $todo) {
        $progress = (int) $todo['progress_percentage'];
        $progressSum += $progress;
        $summary['completed_tasks'] += $progress === 100 ? 1 : 0;
        $summary['completed_subtasks'] += (int) $todo['completed_subtasks'];
        $summary['total_subtasks'] += (int) $todo['total_subtasks'];
    }

    $summary['pending_tasks'] = $summary['total_tasks'] - $summary['completed_tasks'];
    $summary['day_progress_percentage'] = $summary['total_tasks'] > 0
        ? (int) round($progressSum / $summary['total_tasks'])
        : 0;

    return $summary;
}

function fetchTodos(PDO $pdo, string $date, ?string $status, ?string $priority, int $userId): array
{
    $where = ['t.task_date = :task_date', 't.user_id = :user_id'];
    $params = ['task_date' => $date, 'user_id' => $userId];

    if ($status !== null && $status !== 'all') {
        $where[] = 't.status = :status';
        $params['status'] = $status;
    }

    if ($priority !== null && $priority !== 'all') {
        $where[] = 't.priority = :priority';
        $params['priority'] = $priority;
    }

    $sql = "SELECT
            t.*,
            COUNT(s.id) AS total_subtasks,
            COALESCE(SUM(CASE WHEN s.is_completed = 1 THEN 1 ELSE 0 END), 0) AS completed_subtasks
        FROM todos t
        LEFT JOIN subtasks s ON s.todo_id = t.id
        WHERE " . implode(' AND ', $where) . "
        GROUP BY t.id
        ORDER BY FIELD(t.priority, 'high', 'medium', 'low'), FIELD(t.status, 'in_progress', 'pending', 'completed'), t.created_at DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $todos = $stmt->fetchAll();
    $subtasks = fetchSubtasks($pdo, array_map(fn (array $todo) => (int) $todo['id'], $todos));

    return array_map(function (array $todo) use ($subtasks): array {
        $todo['subtasks'] = $subtasks[(int) $todo['id']] ?? [];
        return decorateTodo($todo);
    }, $todos);
}

function fetchCalendar(PDO $pdo, string $month, int $userId): array
{
    $start = new DateTimeImmutable("{$month}-01");
    $end = $start->modify('last day of this month');
    $days = [];

    for ($cursor = $start; $cursor <= $end; $cursor = $cursor->modify('+1 day')) {
        $date = $cursor->format('Y-m-d');
        $todos = fetchTodos($pdo, $date, 'all', 'all', $userId);
        $summary = dailySummary($todos);
        $days[] = [
            'date' => $date,
            'day' => (int) $cursor->format('j'),
            'weekday' => (int) $cursor->format('N'),
            'is_business_day' => isBusinessDay($cursor),
            'summary' => $summary,
        ];
    }

    return $days;
}

function recalculateTodoStatus(PDO $pdo, int $todoId, int $userId): void
{
    $stmt = $pdo->prepare(
        "SELECT
            COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END), 0) AS completed
        FROM subtasks
        WHERE todo_id = :todo_id
            AND todo_id IN (SELECT id FROM todos WHERE id = :todo_id_for_user AND user_id = :user_id)"
    );
    $stmt->execute(['todo_id' => $todoId, 'todo_id_for_user' => $todoId, 'user_id' => $userId]);
    $stats = $stmt->fetch();

    $total = (int) ($stats['total'] ?? 0);
    if ($total === 0) {
        return;
    }

    $completed = (int) ($stats['completed'] ?? 0);
    $status = 'pending';
    if ($completed === $total) {
        closeTodoChain($pdo, $todoId, $userId);
        return;
    } elseif ($completed > 0) {
        $status = 'in_progress';
    }

    $update = $pdo->prepare('UPDATE todos SET status = :status WHERE id = :id AND user_id = :user_id');
    $update->execute(['status' => $status, 'id' => $todoId, 'user_id' => $userId]);
}

function fetchTodoChainId(PDO $pdo, int $todoId, int $userId): int
{
    $current = $pdo->prepare('SELECT COALESCE(root_todo_id, id) AS chain_id FROM todos WHERE id = :id AND user_id = :user_id');
    $current->execute(['id' => $todoId, 'user_id' => $userId]);
    $chainId = $current->fetchColumn();
    if (!$chainId) {
        jsonResponse(['success' => false, 'message' => 'Tarea no encontrada.'], 404);
    }

    return (int) $chainId;
}

function closeTodoChain(PDO $pdo, int $todoId, int $userId): void
{
    $chainId = fetchTodoChainId($pdo, $todoId, $userId);
    $completedAt = date('Y-m-d H:i:s');
    $stmt = $pdo->prepare(
        "UPDATE todos
         SET status = 'completed', completed_at = COALESCE(completed_at, :completed_at)
         WHERE user_id = :user_id
            AND (id = :id OR id = :chain_id OR root_todo_id = :root_chain_id)"
    );
    $stmt->execute([
        'id' => $todoId,
        'chain_id' => $chainId,
        'root_chain_id' => $chainId,
        'user_id' => $userId,
        'completed_at' => $completedAt,
    ]);

    $subtasks = $pdo->prepare(
        'UPDATE subtasks
         SET is_completed = 1
         WHERE todo_id IN (
            SELECT id FROM todos
            WHERE user_id = :user_id
                AND (id = :todo_id OR id = :chain_id_subtasks OR root_todo_id = :root_chain_id_subtasks)
         )'
    );
    $subtasks->execute([
        'todo_id' => $todoId,
        'chain_id_subtasks' => $chainId,
        'root_chain_id_subtasks' => $chainId,
        'user_id' => $userId,
    ]);
}

function completeTodo(PDO $pdo, int $todoId, int $userId): array
{
    $pdo->beginTransaction();
    try {
        closeTodoChain($pdo, $todoId, $userId);
        $pdo->commit();
    } catch (Throwable $error) {
        $pdo->rollBack();
        throw $error;
    }

    $todo = fetchTodo($pdo, $todoId, $userId);
    if (!$todo) {
        jsonResponse(['success' => false, 'message' => 'Tarea no encontrada.'], 404);
    }

    return $todo;
}

function fetchSubtaskForUser(PDO $pdo, int $subtaskId, int $userId): ?array
{
    $stmt = $pdo->prepare(
        'SELECT s.*
         FROM subtasks s
         INNER JOIN todos t ON t.id = s.todo_id
         WHERE s.id = :id AND t.user_id = :user_id'
    );
    $stmt->execute(['id' => $subtaskId, 'user_id' => $userId]);
    $subtask = $stmt->fetch();

    return $subtask ?: null;
}

function assertAllowed(?string $value, array $allowed, string $field): string
{
    if ($value === null || !in_array($value, $allowed, true)) {
        jsonResponse(['success' => false, 'message' => "El campo {$field} no es válido."], 422);
    }

    return $value;
}

try {
    $pdo = (new Database())->connect();
    ensureSchema($pdo);
    $method = $_SERVER['REQUEST_METHOD'];
    $segments = routeSegments();
    $resource = $segments[0] ?? '';
    $id = isset($segments[1]) && is_numeric($segments[1]) ? (int) $segments[1] : null;
    $action = $segments[2] ?? null;

    if ($resource === 'auth' && ($segments[1] ?? '') === 'me' && $method === 'GET') {
        $user = currentUser($pdo);
        jsonResponse([
            'success' => true,
            'data' => [
                'user' => $user ? publicUser($user) : null,
            ],
        ]);
    }

    if ($resource === 'auth' && ($segments[1] ?? '') === 'register' && $method === 'POST') {
        $body = readJsonBody();
        $name = cleanString($body['name'] ?? null);
        $email = strtolower((string) cleanString($body['email'] ?? null));
        $password = (string) ($body['password'] ?? '');

        if ($name === null || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
            jsonResponse(['success' => false, 'message' => 'Nombre, email válido y contraseña de al menos 6 caracteres son obligatorios.'], 422);
        }

        $exists = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $exists->execute(['email' => $email]);
        if ($exists->fetchColumn()) {
            jsonResponse(['success' => false, 'message' => 'Ese email ya está registrado.'], 409);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO users (name, email, password_hash) VALUES (:name, :email, :password_hash)'
        );
        $stmt->execute([
            'name' => $name,
            'email' => $email,
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
        ]);

        $_SESSION['user_id'] = (int) $pdo->lastInsertId();
        $user = fetchUserById($pdo, $_SESSION['user_id']);
        jsonResponse(['success' => true, 'data' => ['user' => publicUser($user)]], 201);
    }

    if ($resource === 'auth' && ($segments[1] ?? '') === 'login' && $method === 'POST') {
        $body = readJsonBody();
        $email = strtolower((string) cleanString($body['email'] ?? null));
        $password = (string) ($body['password'] ?? '');

        $stmt = $pdo->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
        $stmt->execute(['email' => $email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            jsonResponse(['success' => false, 'message' => 'Email o contraseña incorrectos.'], 401);
        }

        $_SESSION['user_id'] = (int) $user['id'];
        jsonResponse(['success' => true, 'data' => ['user' => publicUser($user)]]);
    }

    if ($resource === 'auth' && ($segments[1] ?? '') === 'profile' && $method === 'PUT') {
        $currentUser = requireUser($pdo);
        $userId = (int) $currentUser['id'];
        $body = readJsonBody();
        $name = cleanString($body['name'] ?? null);
        $email = strtolower((string) cleanString($body['email'] ?? null));
        $currentPassword = (string) ($body['current_password'] ?? '');
        $newPassword = (string) ($body['new_password'] ?? '');
        $confirmPassword = (string) ($body['confirm_password'] ?? '');
        $wantsPasswordChange = $newPassword !== '' || $confirmPassword !== '';

        if ($name === null || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonResponse(['success' => false, 'message' => 'Nombre y email válido son obligatorios.'], 422);
        }

        $exists = $pdo->prepare('SELECT id FROM users WHERE email = :email AND id <> :id LIMIT 1');
        $exists->execute(['email' => $email, 'id' => $userId]);
        if ($exists->fetchColumn()) {
            jsonResponse(['success' => false, 'message' => 'Ese email ya está registrado por otro usuario.'], 409);
        }

        $params = [
            'name' => $name,
            'email' => $email,
            'id' => $userId,
        ];
        $passwordSql = '';

        if ($wantsPasswordChange) {
            if (strlen($newPassword) < 6) {
                jsonResponse(['success' => false, 'message' => 'La nueva contraseña debe tener al menos 6 caracteres.'], 422);
            }

            if ($newPassword !== $confirmPassword) {
                jsonResponse(['success' => false, 'message' => 'La confirmación de contraseña no coincide.'], 422);
            }

            $passwordStmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = :id');
            $passwordStmt->execute(['id' => $userId]);
            $passwordHash = (string) $passwordStmt->fetchColumn();
            if ($currentPassword === '' || !password_verify($currentPassword, $passwordHash)) {
                jsonResponse(['success' => false, 'message' => 'La contraseña actual no es correcta.'], 401);
            }

            $passwordSql = ', password_hash = :password_hash';
            $params['password_hash'] = password_hash($newPassword, PASSWORD_DEFAULT);
        }

        $stmt = $pdo->prepare(
            "UPDATE users
             SET name = :name, email = :email{$passwordSql}
             WHERE id = :id"
        );
        $stmt->execute($params);

        $updatedUser = fetchUserById($pdo, $userId);
        jsonResponse(['success' => true, 'data' => ['user' => publicUser($updatedUser)]]);
    }

    if ($resource === 'auth' && ($segments[1] ?? '') === 'logout' && $method === 'POST') {
        $_SESSION = [];
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_destroy();
        }

        jsonResponse(['success' => true, 'message' => 'Sesión cerrada.']);
    }

    $user = requireUser($pdo);
    $userId = (int) $user['id'];

    if ($resource === 'todos' && $method === 'GET') {
        $date = $_GET['date'] ?? date('Y-m-d');
        if (!validateDate($date)) {
            jsonResponse(['success' => false, 'message' => 'La fecha debe usar el formato YYYY-MM-DD.'], 422);
        }

        $status = $_GET['status'] ?? 'all';
        $priority = $_GET['priority'] ?? 'all';
        $shouldCarryPending = ($_GET['carry_pending'] ?? '') === '1' && $date === date('Y-m-d');
        if ($shouldCarryPending) {
            carryPendingTodos($pdo, $date, $userId);
        }

        $todos = fetchTodos($pdo, $date, $status, $priority, $userId);

        jsonResponse([
            'success' => true,
            'data' => [
                'todos' => $todos,
                'summary' => dailySummary($todos),
            ],
        ]);
    }

    if ($resource === 'calendar' && $method === 'GET') {
        $month = $_GET['month'] ?? date('Y-m');
        if (!validateMonth($month)) {
            jsonResponse(['success' => false, 'message' => 'El mes debe usar el formato YYYY-MM.'], 422);
        }

        jsonResponse([
            'success' => true,
            'data' => [
                'month' => $month,
                'days' => fetchCalendar($pdo, $month, $userId),
            ],
        ]);
    }

    if ($resource === 'todos' && $method === 'POST') {
        $body = readJsonBody();
        $title = cleanString($body['title'] ?? null);
        $taskDate = cleanString($body['task_date'] ?? null);

        if ($title === null || $taskDate === null || !validateDate($taskDate)) {
            jsonResponse(['success' => false, 'message' => 'Título y fecha válida son obligatorios.'], 422);
        }

        $status = assertAllowed($body['status'] ?? 'pending', ['pending', 'in_progress', 'completed'], 'status');
        $priority = assertAllowed($body['priority'] ?? 'medium', ['low', 'medium', 'high'], 'priority');

        $stmt = $pdo->prepare(
            'INSERT INTO todos (user_id, title, description, original_task_date, task_date, status, priority)
             VALUES (:user_id, :title, :description, :original_task_date, :task_date, :status, :priority)'
        );
        $stmt->execute([
            'user_id' => $userId,
            'title' => $title,
            'description' => cleanString($body['description'] ?? null),
            'original_task_date' => $taskDate,
            'task_date' => $taskDate,
            'status' => $status,
            'priority' => $priority,
        ]);

        jsonResponse(['success' => true, 'data' => fetchTodo($pdo, (int) $pdo->lastInsertId(), $userId)], 201);
    }

    if ($resource === 'todos' && $id !== null && $method === 'PUT') {
        $body = readJsonBody();
        if (!fetchTodo($pdo, $id, $userId)) {
            jsonResponse(['success' => false, 'message' => 'Tarea no encontrada.'], 404);
        }

        $title = cleanString($body['title'] ?? null);
        $taskDate = cleanString($body['task_date'] ?? null);
        if ($title === null || $taskDate === null || !validateDate($taskDate)) {
            jsonResponse(['success' => false, 'message' => 'Título y fecha válida son obligatorios.'], 422);
        }

        $status = assertAllowed($body['status'] ?? 'pending', ['pending', 'in_progress', 'completed'], 'status');
        $priority = assertAllowed($body['priority'] ?? 'medium', ['low', 'medium', 'high'], 'priority');

        $stmt = $pdo->prepare(
            'UPDATE todos
             SET title = :title, description = :description, task_date = :task_date, status = :status, priority = :priority
             WHERE id = :id AND user_id = :user_id'
        );
        $stmt->execute([
            'title' => $title,
            'description' => cleanString($body['description'] ?? null),
            'task_date' => $taskDate,
            'status' => $status,
            'priority' => $priority,
            'id' => $id,
            'user_id' => $userId,
        ]);

        if ($status === 'completed') {
            $todo = completeTodo($pdo, $id, $userId);
        } else {
            recalculateTodoStatus($pdo, $id, $userId);
            $todo = fetchTodo($pdo, $id, $userId);
        }

        jsonResponse(['success' => true, 'data' => $todo]);
    }

    if ($resource === 'todos' && $id !== null && $action === 'complete' && $method === 'PATCH') {
        jsonResponse(['success' => true, 'data' => completeTodo($pdo, $id, $userId)]);
    }

    if ($resource === 'todos' && $id !== null && $method === 'DELETE') {
        $stmt = $pdo->prepare('DELETE FROM todos WHERE id = :id AND user_id = :user_id');
        $stmt->execute(['id' => $id, 'user_id' => $userId]);

        jsonResponse(['success' => true, 'message' => 'Tarea eliminada.']);
    }

    if ($resource === 'subtasks' && $method === 'POST') {
        $body = readJsonBody();
        $todoId = requireInt($body['todo_id'] ?? null, 'todo_id');
        $title = cleanString($body['title'] ?? null);

        if ($title === null) {
            jsonResponse(['success' => false, 'message' => 'El título de la subtarea es obligatorio.'], 422);
        }

        if (!fetchTodo($pdo, $todoId, $userId)) {
            jsonResponse(['success' => false, 'message' => 'Tarea principal no encontrada.'], 404);
        }

        $orderStmt = $pdo->prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM subtasks WHERE todo_id = :todo_id');
        $orderStmt->execute(['todo_id' => $todoId]);
        $sortOrder = (int) ($body['sort_order'] ?? $orderStmt->fetchColumn());

        $stmt = $pdo->prepare('INSERT INTO subtasks (todo_id, title, is_completed, sort_order) VALUES (:todo_id, :title, :is_completed, :sort_order)');
        $stmt->execute([
            'todo_id' => $todoId,
            'title' => $title,
            'is_completed' => !empty($body['is_completed']) ? 1 : 0,
            'sort_order' => $sortOrder,
        ]);

        recalculateTodoStatus($pdo, $todoId, $userId);
        jsonResponse(['success' => true, 'data' => fetchTodo($pdo, $todoId, $userId)], 201);
    }

    if ($resource === 'subtasks' && $id !== null && $method === 'PUT') {
        $body = readJsonBody();
        $title = cleanString($body['title'] ?? null);
        if ($title === null) {
            jsonResponse(['success' => false, 'message' => 'El título de la subtarea es obligatorio.'], 422);
        }

        $subtask = fetchSubtaskForUser($pdo, $id, $userId);
        if (!$subtask) {
            jsonResponse(['success' => false, 'message' => 'Subtarea no encontrada.'], 404);
        }

        $stmt = $pdo->prepare('UPDATE subtasks SET title = :title, sort_order = :sort_order WHERE id = :id');
        $stmt->execute([
            'title' => $title,
            'sort_order' => (int) ($body['sort_order'] ?? $subtask['sort_order']),
            'id' => $id,
        ]);

        recalculateTodoStatus($pdo, (int) $subtask['todo_id'], $userId);
        jsonResponse(['success' => true, 'data' => fetchTodo($pdo, (int) $subtask['todo_id'], $userId)]);
    }

    if ($resource === 'subtasks' && $id !== null && $action === 'toggle' && $method === 'PATCH') {
        $subtask = fetchSubtaskForUser($pdo, $id, $userId);
        if (!$subtask) {
            jsonResponse(['success' => false, 'message' => 'Subtarea no encontrada.'], 404);
        }

        $stmt = $pdo->prepare('UPDATE subtasks SET is_completed = NOT is_completed WHERE id = :id');
        $stmt->execute(['id' => $id]);
        recalculateTodoStatus($pdo, (int) $subtask['todo_id'], $userId);

        jsonResponse(['success' => true, 'data' => fetchTodo($pdo, (int) $subtask['todo_id'], $userId)]);
    }

    if ($resource === 'subtasks' && $id !== null && $action === 'move' && $method === 'PATCH') {
        $body = readJsonBody();
        $sortOrder = (int) ($body['sort_order'] ?? 0);
        $subtask = fetchSubtaskForUser($pdo, $id, $userId);
        if (!$subtask) {
            jsonResponse(['success' => false, 'message' => 'Subtarea no encontrada.'], 404);
        }

        $stmt = $pdo->prepare('UPDATE subtasks SET sort_order = :sort_order WHERE id = :id');
        $stmt->execute(['sort_order' => $sortOrder, 'id' => $id]);

        jsonResponse(['success' => true, 'data' => fetchTodo($pdo, (int) $subtask['todo_id'], $userId)]);
    }

    if ($resource === 'subtasks' && $id !== null && $method === 'DELETE') {
        $subtask = fetchSubtaskForUser($pdo, $id, $userId);
        if (!$subtask) {
            jsonResponse(['success' => false, 'message' => 'Subtarea no encontrada.'], 404);
        }
        $todoId = (int) $subtask['todo_id'];

        $stmt = $pdo->prepare('DELETE FROM subtasks WHERE id = :id');
        $stmt->execute(['id' => $id]);
        recalculateTodoStatus($pdo, $todoId, $userId);

        jsonResponse(['success' => true, 'data' => fetchTodo($pdo, $todoId, $userId)]);
    }

    jsonResponse(['success' => false, 'message' => 'Endpoint no encontrado.'], 404);
} catch (PDOException $error) {
    jsonResponse([
        'success' => false,
        'message' => 'Error de base de datos.',
        'detail' => $error->getMessage(),
    ], 500);
} catch (Throwable $error) {
    jsonResponse([
        'success' => false,
        'message' => 'Error inesperado.',
        'detail' => $error->getMessage(),
    ], 500);
}
