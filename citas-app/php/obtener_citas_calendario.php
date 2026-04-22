<?php
require_once 'config.php';

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

$usuario_id = $_SESSION['usuario_id'];
$mes_offset = isset($_GET['mes_offset']) ? intval($_GET['mes_offset']) : 0;

$conn = conectarDB();

// Verificar si la tabla citas existe
$check_table = $conn->query("SHOW TABLES LIKE 'citas'");
if ($check_table->num_rows == 0) {
    echo json_encode(['success' => false, 'message' => 'Tabla citas no existe. Ejecuta el SQL primero.']);
    exit;
}

$hoy = new DateTime();
if ($mes_offset != 0) {
    $hoy->modify("{$mes_offset} month");
}

$inicio_mes = $hoy->format('Y-m-01');
$fin_mes = $hoy->format('Y-m-t');

$sql = "
    SELECT 
        c.*,
        u.nombre as cliente_nombre,
        n.nombre as negocio_nombre,
        n.usuario_id as dueno_id
    FROM citas c
    JOIN usuarios u ON c.usuario_id = u.id
    JOIN negocios n ON c.negocio_id = n.id
    WHERE (n.usuario_id = ? OR c.usuario_id = ?)
    AND c.estado IN ('pendiente', 'aceptada')
    AND DATE(c.fecha_cita) BETWEEN ? AND ?
    ORDER BY c.fecha_cita ASC
";

$stmt = $conn->prepare($sql);
if (!$stmt) {
    echo json_encode(['success' => false, 'message' => 'Error SQL: ' . $conn->error]);
    exit;
}

$stmt->bind_param("iiss", $usuario_id, $usuario_id, $inicio_mes, $fin_mes);
$stmt->execute();
$result = $stmt->get_result();

$citas = [];
while ($row = $result->fetch_assoc()) {
    $row['es_dueno'] = ($row['dueno_id'] == $usuario_id);
    $citas[] = $row;
}

echo json_encode(['success' => true, 'citas' => $citas]);

$stmt->close();
$conn->close();
?>