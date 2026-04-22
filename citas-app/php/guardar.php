<?php
require_once 'config.php';

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

$usuario_id = $_SESSION['usuario_id'];
$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'No se recibieron datos']);
    exit;
}

$conn = conectarDB();

if (isset($data['id']) && $data['id']) {
    // Actualizar negocio existente
    $id = $data['id'];
    
    // Verificar que el negocio pertenece al usuario
    $check = $conn->prepare("SELECT id FROM negocios WHERE id = ? AND usuario_id = ?");
    $check->bind_param("ii", $id, $usuario_id);
    $check->execute();
    if ($check->get_result()->num_rows === 0) {
        echo json_encode(['success' => false, 'message' => 'No tienes permiso para editar este negocio']);
        exit;
    }
    
    $sql = "UPDATE negocios SET categoria = ?, nombre = ?, ubicacion = ?, descripcion = ?, telefono = ?, horario = ?, duracion_cita = ? WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $duracion = isset($data['duracion_cita']) ? intval($data['duracion_cita']) : 60;
    if ($duracion < 15) $duracion = 15;
    
    $stmt->bind_param("ssssssii", 
        $data['categoria'], 
        $data['nombre'], 
        $data['ubicacion'], 
        $data['descripcion'],
        $data['telefono'],
        $data['horario'],
        $duracion,
        $id
    );
    
    $mensaje = 'Negocio actualizado correctamente';
} else {
    // Crear nuevo negocio
    $sql = "INSERT INTO negocios (usuario_id, categoria, nombre, ubicacion, descripcion, telefono, horario, duracion_cita) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $duracion = isset($data['duracion_cita']) ? intval($data['duracion_cita']) : 60;
    if ($duracion < 15) $duracion = 15;
    
    $stmt->bind_param("issssssi", 
        $usuario_id,
        $data['categoria'], 
        $data['nombre'], 
        $data['ubicacion'], 
        $data['descripcion'],
        $data['telefono'],
        $data['horario'],
        $duracion
    );
    
    $mensaje = 'Negocio creado correctamente';
}

if ($stmt->execute()) {
    echo json_encode([
        'success' => true,
        'message' => $mensaje,
        'id' => isset($data['id']) ? $data['id'] : $conn->insert_id
    ]);
} else {
    echo json_encode([
        'success' => false,
        'message' => 'Error: ' . $conn->error
    ]);
}

$stmt->close();
$conn->close();
?>