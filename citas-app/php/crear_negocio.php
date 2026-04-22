<?php
require_once 'config.php';
if (!isset($_SESSION['usuario_id'])) { echo json_encode(['success'=>false,'message'=>'No autorizado']); exit; }
$usuario_id = $_SESSION['usuario_id'];
$categoria = $_POST['categoria'] ?? '';
$nombre = $_POST['nombre'] ?? '';
$ubicacion = $_POST['ubicacion'] ?? '';
$descripcion = $_POST['descripcion'] ?? '';
$telefono = $_POST['telefono'] ?? '';
$horario = $_POST['horario'] ?? '';
$duracion = isset($_POST['duracion_cita']) ? (int)$_POST['duracion_cita'] : 60;
if ($duracion < 15) $duracion = 15;

$imagen_path = '';
if (isset($_FILES['imagen']) && $_FILES['imagen']['error'] === UPLOAD_ERR_OK) {
    $dir = 'uploads/';
    if (!file_exists($dir)) mkdir($dir, 0777, true);
    $ext = pathinfo($_FILES['imagen']['name'], PATHINFO_EXTENSION);
    $nombre_archivo = uniqid() . '.' . $ext;
    if (move_uploaded_file($_FILES['imagen']['tmp_name'], $dir . $nombre_archivo)) {
        $imagen_path = $dir . $nombre_archivo;
    }
}

$conn = conectarDB();
$stmt = $conn->prepare("INSERT INTO negocios (usuario_id, categoria, nombre, ubicacion, descripcion, telefono, horario, imagen, duracion_cita) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
$stmt->bind_param("isssssssi", $usuario_id, $categoria, $nombre, $ubicacion, $descripcion, $telefono, $horario, $imagen_path, $duracion);
if ($stmt->execute()) {
    echo json_encode(['success'=>true, 'message'=>'Negocio creado', 'id'=>$conn->insert_id]);
} else {
    echo json_encode(['success'=>false, 'message'=>'Error: '.$conn->error]);
}
$stmt->close();
$conn->close();
?>