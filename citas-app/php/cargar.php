<?php
header('Content-Type: application/json; charset=utf-8');
require_once 'config.php';

$conn = conectarDB();

$sql = "SELECT id, categoria, nombre, ubicacion, descripcion, telefono, horario, imagen, usuario_id, duracion_cita FROM negocios ORDER BY id ASC";
$result = $conn->query($sql);

$negocios = [];

if ($result && $result->num_rows > 0) {
    while ($row = $result->fetch_assoc()) {
        $negocios[] = [
            'id' => (int)$row['id'],
            'category' => $row['categoria'],
            'name' => $row['nombre'],
            'location' => $row['ubicacion'],
            'description' => $row['descripcion'],
            'telefono' => $row['telefono'],
            'horario' => $row['horario'],
            'imagen' => $row['imagen'] ? '/citas-app/' . $row['imagen'] : null,
            'usuario_id' => $row['usuario_id'] ? (int)$row['usuario_id'] : null,
            'duracion_cita' => $row['duracion_cita'] ?? 60
        ];
    }
}

echo json_encode($negocios, JSON_UNESCAPED_UNICODE);
$conn->close();
exit; // Asegura que no se imprima nada más