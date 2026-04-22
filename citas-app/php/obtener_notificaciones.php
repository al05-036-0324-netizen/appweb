<?php
require_once 'config.php';

// Verificar si el usuario está logueado
if (!isset($_SESSION['usuario_id'])) {
    echo json_encode([
        'success' => false,
        'message' => 'Debes iniciar sesión'
    ]);
    exit;
}

$usuario_id = $_SESSION['usuario_id'];
$conn = conectarDB();

// Obtener notificaciones no leídas primero, luego las leídas (últimas 20)
$sql = "SELECT * FROM notificaciones 
        WHERE usuario_id = ? 
        ORDER BY leida ASC, fecha_creacion DESC 
        LIMIT 20";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $usuario_id);
$stmt->execute();
$result = $stmt->get_result();

$notificaciones = [];
while ($row = $result->fetch_assoc()) {
    $row['fecha_formateada'] = time_elapsed_string($row['fecha_creacion']);
    $notificaciones[] = $row;
}

// Contar no leídas
$count_sql = "SELECT COUNT(*) as total FROM notificaciones WHERE usuario_id = ? AND leida = 0";
$count_stmt = $conn->prepare($count_sql);
$count_stmt->bind_param("i", $usuario_id);
$count_stmt->execute();
$count_result = $count_stmt->get_result();
$count_row = $count_result->fetch_assoc();

echo json_encode([
    'success' => true,
    'notificaciones' => $notificaciones,
    'no_leidas' => (int)$count_row['total']
]);

$stmt->close();
$count_stmt->close();
$conn->close();

function time_elapsed_string($datetime, $full = false) {
    $now = new DateTime;
    $ago = new DateTime($datetime);
    $diff = $now->diff($ago);

    $diff->w = floor($diff->d / 7);
    $diff->d -= $diff->w * 7;

    $string = array(
        'y' => 'año',
        'm' => 'mes',
        'w' => 'semana',
        'd' => 'día',
        'h' => 'hora',
        'i' => 'minuto',
        's' => 'segundo',
    );
    
    foreach ($string as $k => &$v) {
        if ($diff->$k) {
            $v = $diff->$k . ' ' . $v . ($diff->$k > 1 ? 's' : '');
        } else {
            unset($string[$k]);
        }
    }

    if (!$full) $string = array_slice($string, 0, 1);
    return $string ? 'Hace ' . implode(', ', $string) : 'Ahora mismo';
}
?>