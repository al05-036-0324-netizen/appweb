<?php
require_once 'config.php';

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['success' => false, 'message' => 'Debes iniciar sesión']);
    exit;
}

$usuario_id = $_SESSION['usuario_id'];
$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'No se recibieron datos']);
    exit;
}

$negocio_id = $data['negocio_id'];
$fecha_cita = $data['fecha_cita'];
$duracion = isset($data['duracion']) ? intval($data['duracion']) : 60;

if (strtotime($fecha_cita) < time()) {
    echo json_encode(['success' => false, 'message' => 'No puedes agendar citas en fechas pasadas']);
    exit;
}

$conn = conectarDB();

// Verificar existencia del negocio
$check_negocio = $conn->prepare("SELECT id, nombre, usuario_id FROM negocios WHERE id = ?");
$check_negocio->bind_param("i", $negocio_id);
$check_negocio->execute();
$result = $check_negocio->get_result();

if ($result->num_rows === 0) {
    echo json_encode(['success' => false, 'message' => 'El negocio no existe']);
    exit;
}

$negocio = $result->fetch_assoc();

// ========== NUEVA VALIDACIÓN DE DISPONIBILIDAD ==========
$inicio = strtotime($fecha_cita);
$fin = $inicio + ($duracion * 60);
$fecha_fin = date('Y-m-d H:i:s', $fin);

$check = $conn->prepare("SELECT id FROM citas 
    WHERE negocio_id = ? 
      AND estado IN ('pendiente', 'aceptada', 'sugerida')
      AND (
          (fecha_cita BETWEEN ? AND ?) 
          OR (DATE_ADD(fecha_cita, INTERVAL duracion_minutos MINUTE) BETWEEN ? AND ?)
          OR (? BETWEEN fecha_cita AND DATE_ADD(fecha_cita, INTERVAL duracion_minutos MINUTE))
      )");
$check->bind_param("isssss", $negocio_id, $fecha_cita, $fecha_fin, $fecha_cita, $fecha_fin, $fecha_cita);
$check->execute();
$check_result = $check->get_result();

if ($check_result->num_rows > 0) {
    echo json_encode(['success' => false, 'message' => 'Horario no disponible']);
    exit;
}
// ========== FIN VALIDACIÓN ==========

// Insertar la cita
$sql = "INSERT INTO citas (negocio_id, usuario_id, fecha_cita, estado, duracion_minutos) VALUES (?, ?, ?, 'pendiente', ?)";
$stmt = $conn->prepare($sql);
$stmt->bind_param("iisi", $negocio_id, $usuario_id, $fecha_cita, $duracion);

if ($stmt->execute()) {
    $cita_id = $conn->insert_id;
    
    // Obtener nombre del cliente
    $usuario = $conn->prepare("SELECT nombre FROM usuarios WHERE id = ?");
    $usuario->bind_param("i", $usuario_id);
    $usuario->execute();
    $usuario_result = $usuario->get_result();
    $usuario_data = $usuario_result->fetch_assoc();
    
    // Crear notificación para el dueño
    $fecha_formateada = date('d/m/Y H:i', strtotime($fecha_cita));
    $titulo = "Nueva solicitud de cita";
    $mensaje = "{$usuario_data['nombre']} ha solicitado una cita en {$negocio['nombre']} para el {$fecha_formateada}";
    
    $notif = $conn->prepare("INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje, referencia_id, referencia_tipo) VALUES (?, 'nueva_cita', ?, ?, ?, 'cita')");
    $notif->bind_param("issi", $negocio['usuario_id'], $titulo, $mensaje, $cita_id);
    $notif->execute();
    
    echo json_encode(['success' => true, 'message' => 'Cita solicitada', 'cita_id' => $cita_id]);
} else {
    echo json_encode(['success' => false, 'message' => 'Error: ' . $conn->error]);
}

$stmt->close();
$conn->close();
?>