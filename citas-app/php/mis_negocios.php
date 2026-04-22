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

$sql = "SELECT id, categoria, nombre, ubicacion, descripcion, telefono, horario, imagen 
        FROM negocios 
        WHERE usuario_id = ? 
        ORDER BY id DESC";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $usuario_id);
$stmt->execute();
$result = $stmt->get_result();

$negocios = [];

while ($row = $result->fetch_assoc()) {
    $negocios[] = [
        'id' => (int)$row['id'],
        'category' => $row['categoria'],
        'name' => $row['nombre'],
        'location' => $row['ubicacion'],
        'description' => $row['descripcion'],
        'telefono' => $row['telefono'],
        'horario' => $row['horario'],
        'imagen' => $row['imagen'] ? $row['imagen'] : null  // 👈 CORREGIDO: sin '../'
    ];
}

echo json_encode($negocios, JSON_UNESCAPED_UNICODE);

$stmt->close();
$conn->close();
?>