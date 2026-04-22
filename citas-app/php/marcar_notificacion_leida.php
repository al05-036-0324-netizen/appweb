<?php
require_once 'config.php';

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

$usuario_id = $_SESSION['usuario_id'];
$data = json_decode(file_get_contents('php://input'), true);
$notificacion_id = isset($data['notificacion_id']) ? $data['notificacion_id'] : null;

$conn = conectarDB();

if ($notificacion_id) {
    // Marcar una específica
    $sql = "UPDATE notificaciones SET leida = 1 WHERE id = ? AND usuario_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ii", $notificacion_id, $usuario_id);
} else {
    // Marcar todas como leídas
    $sql = "UPDATE notificaciones SET leida = 1 WHERE usuario_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $usuario_id);
}

if ($stmt->execute()) {
    echo json_encode(['success' => true]);
} else {
    echo json_encode(['success' => false, 'message' => $conn->error]);
}

$stmt->close();
$conn->close();
?><?php
require_once 'config.php';

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

$usuario_id = $_SESSION['usuario_id'];
$data = json_decode(file_get_contents('php://input'), true);
$notificacion_id = isset($data['notificacion_id']) ? $data['notificacion_id'] : null;

$conn = conectarDB();

if ($notificacion_id) {
    // Marcar una específica
    $sql = "UPDATE notificaciones SET leida = 1 WHERE id = ? AND usuario_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ii", $notificacion_id, $usuario_id);
} else {
    // Marcar todas como leídas
    $sql = "UPDATE notificaciones SET leida = 1 WHERE usuario_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $usuario_id);
}

if ($stmt->execute()) {
    echo json_encode(['success' => true]);
} else {
    echo json_encode(['success' => false, 'message' => $conn->error]);
}

$stmt->close();
$conn->close();
?>