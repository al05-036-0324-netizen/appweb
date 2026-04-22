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

// Obtener datos del POST
$data = json_decode(file_get_contents('php://input'), true);

if (!$data || !isset($data['id'])) {
    echo json_encode([
        'success' => false,
        'message' => 'ID no proporcionado'
    ]);
    exit;
}

$id = $data['id'];
$usuario_id = $_SESSION['usuario_id'];

$conn = conectarDB();

// Verificar que el negocio pertenezca al usuario
$check_sql = "SELECT id, imagen FROM negocios WHERE id = ? AND usuario_id = ?";
$check_stmt = $conn->prepare($check_sql);
$check_stmt->bind_param("ii", $id, $usuario_id);
$check_stmt->execute();
$result = $check_stmt->get_result();

if ($result->num_rows === 0) {
    echo json_encode([
        'success' => false,
        'message' => 'No tienes permiso para eliminar este negocio'
    ]);
    $check_stmt->close();
    $conn->close();
    exit;
}

$negocio = $result->fetch_assoc();
$check_stmt->close();

// Eliminar la imagen si existe
if ($negocio['imagen']) {
    $ruta_imagen = '../' . $negocio['imagen'];
    if (file_exists($ruta_imagen)) {
        unlink($ruta_imagen);
    }
}

// Eliminar el negocio
$sql = "DELETE FROM negocios WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $id);

if ($stmt->execute()) {
    echo json_encode([
        'success' => true,
        'message' => 'Negocio eliminado correctamente'
    ]);
} else {
    echo json_encode([
        'success' => false,
        'message' => 'Error al eliminar el negocio: ' . $conn->error
    ]);
}

$stmt->close();
$conn->close();
?>