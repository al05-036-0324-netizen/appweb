<?php
require_once 'config.php';

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['disponible' => false, 'message' => 'No autorizado']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$negocio_id = $data['negocio_id'] ?? 0;
$fecha_cita = $data['fecha_cita'] ?? '';
$duracion = $data['duracion'] ?? 60;

if (!$negocio_id || !$fecha_cita) {
    echo json_encode(['disponible' => false, 'message' => 'Faltan datos']);
    exit;
}

$conn = conectarDB();

// Calcular fin de la cita
$inicio = strtotime($fecha_cita);
$fin = $inicio + ($duracion * 60);
$fecha_fin = date('Y-m-d H:i:s', $fin);

// Buscar citas que se solapen en el mismo negocio
$sql = "SELECT id FROM citas 
        WHERE negocio_id = ? 
          AND estado IN ('pendiente', 'aceptada', 'sugerida')
          AND (
              (fecha_cita BETWEEN ? AND ?) 
              OR (DATE_ADD(fecha_cita, INTERVAL duracion_minutos MINUTE) BETWEEN ? AND ?)
              OR (? BETWEEN fecha_cita AND DATE_ADD(fecha_cita, INTERVAL duracion_minutos MINUTE))
          )";

$stmt = $conn->prepare($sql);
$stmt->bind_param("isssss", $negocio_id, $fecha_cita, $fecha_fin, $fecha_cita, $fecha_fin, $fecha_cita);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    echo json_encode(['disponible' => false, 'message' => 'Ya existe una cita en ese horario']);
} else {
    echo json_encode(['disponible' => true]);
}

$stmt->close();
$conn->close();
?>