<?php
require_once 'config.php';

if (!isset($_SESSION['usuario_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'No autenticado']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $negocio_id = $data['negocio_id'] ?? 0;
    $fecha_hora = $data['fecha_hora'] ?? '';
    $notas = $data['notas'] ?? '';

    if (!$negocio_id || !$fecha_hora) {
        echo json_encode(['error' => 'Faltan datos']);
        exit;
    }

    // Validar que la fecha sea futura
    if (strtotime($fecha_hora) <= time()) {
        echo json_encode(['error' => 'La fecha debe ser futura']);
        exit;
    }

    $usuario_id = $_SESSION['usuario_id'];
    $stmt = $pdo->prepare("INSERT INTO citas (usuario_id, negocio_id, fecha_hora, notas) VALUES (?, ?, ?, ?)");
    if ($stmt->execute([$usuario_id, $negocio_id, $fecha_hora, $notas])) {
        echo json_encode(['success' => true, 'mensaje' => 'Cita agendada correctamente']);
    } else {
        echo json_encode(['error' => 'Error al agendar']);
    }
    exit;
}
?>