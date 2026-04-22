<?php
require_once 'config.php';

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

$usuario_id = $_SESSION['usuario_id'];
$negocio_id = isset($_GET['negocio_id']) ? $_GET['negocio_id'] : null;

$conn = conectarDB();

$sql = "
    SELECT 
        c.*,
        u.nombre as cliente_nombre,
        u.email as cliente_email,
        n.nombre as negocio_nombre,
        n.usuario_id as dueno_id
    FROM citas c
    JOIN usuarios u ON c.usuario_id = u.id
    JOIN negocios n ON c.negocio_id = n.id
    WHERE (n.usuario_id = ? OR c.usuario_id = ?)
";

if ($negocio_id) {
    $sql .= " AND c.negocio_id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("iii", $usuario_id, $usuario_id, $negocio_id);
} else {
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ii", $usuario_id, $usuario_id);
}

$stmt->execute();
$result = $stmt->get_result();

$citas = [];
while ($row = $result->fetch_assoc()) {
    $row['fecha_cita_formateada'] = date('d/m/Y H:i', strtotime($row['fecha_cita']));
    $row['fecha_solicitud_formateada'] = date('d/m/Y H:i', strtotime($row['fecha_solicitud']));
    
    // Determinar si el usuario actual es dueño o cliente
    $row['es_dueno'] = ($row['dueno_id'] == $usuario_id);
    
    $citas[] = $row;
}

echo json_encode([
    'success' => true,
    'citas' => $citas
]);

$stmt->close();
$conn->close();
?>