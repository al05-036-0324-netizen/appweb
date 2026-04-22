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
$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode([
        'success' => false,
        'message' => 'No se recibieron datos'
    ]);
    exit;
}

$cita_id = $data['cita_id'];
$accion = $data['accion']; // aceptar, rechazar, sugerir, completar, cancelar
$motivo = isset($data['motivo']) ? $data['motivo'] : '';
$fecha_sugerida = isset($data['fecha_sugerida']) ? $data['fecha_sugerida'] : '';
$mensaje_sugerencia = isset($data['mensaje_sugerencia']) ? $data['mensaje_sugerencia'] : '';

$conn = conectarDB();

// Verificar que la cita existe y el usuario tiene permisos
$check_cita = $conn->prepare("
    SELECT c.*, n.usuario_id as dueno_id, n.nombre as negocio_nombre, 
           u.nombre as cliente_nombre, u.id as cliente_id
    FROM citas c
    JOIN negocios n ON c.negocio_id = n.id
    JOIN usuarios u ON c.usuario_id = u.id
    WHERE c.id = ?
");
$check_cita->bind_param("i", $cita_id);
$check_cita->execute();
$result = $check_cita->get_result();

if ($result->num_rows === 0) {
    echo json_encode([
        'success' => false,
        'message' => 'La cita no existe'
    ]);
    exit;
}

$cita = $result->fetch_assoc();

// Verificar permisos (solo dueño del negocio o el cliente que agendó)
$es_dueno = ($cita['dueno_id'] == $usuario_id);
$es_cliente = ($cita['cliente_id'] == $usuario_id);

if (!$es_dueno && !$es_cliente) {
    echo json_encode([
        'success' => false,
        'message' => 'No tienes permiso para gestionar esta cita'
    ]);
    exit;
}

// Validar según la acción
if ($accion === 'rechazar' && empty($motivo)) {
    echo json_encode([
        'success' => false,
        'message' => 'Debes proporcionar un motivo para rechazar la cita'
    ]);
    exit;
}

if ($accion === 'sugerir' && empty($fecha_sugerida)) {
    echo json_encode([
        'success' => false,
        'message' => 'Debes proporcionar una nueva fecha sugerida'
    ]);
    exit;
}

// Procesar según la acción
$fecha_respuesta = date('Y-m-d H:i:s');
$nuevo_estado = '';
$mensaje_notif = '';
$titulo_notif = '';

switch ($accion) {
    case 'aceptar':
        $nuevo_estado = 'aceptada';
        $titulo_notif = "Cita aceptada";
        $mensaje_notif = "Tu cita en {$cita['negocio_nombre']} ha sido aceptada";
        break;
        
    case 'rechazar':
        $nuevo_estado = 'rechazada';
        $titulo_notif = "Cita rechazada";
        $mensaje_notif = "Tu cita en {$cita['negocio_nombre']} ha sido rechazada. Motivo: {$motivo}";
        
        // Guardar motivo de rechazo
        $update = $conn->prepare("UPDATE citas SET estado = ?, motivo_rechazo = ?, fecha_respuesta = ? WHERE id = ?");
        $update->bind_param("sssi", $nuevo_estado, $motivo, $fecha_respuesta, $cita_id);
        break;
        
    case 'sugerir':
        $nuevo_estado = 'sugerida';
        $titulo_notif = "Nueva sugerencia de horario";
        $fecha_formateada = date('d/m/Y H:i', strtotime($fecha_sugerida));
        $mensaje_notif = "El negocio {$cita['negocio_nombre']} sugiere un nuevo horario: {$fecha_formateada}";
        
        // Actualizar cita
        $update = $conn->prepare("UPDATE citas SET estado = ?, fecha_respuesta = ? WHERE id = ?");
        $update->bind_param("ssi", $nuevo_estado, $fecha_respuesta, $cita_id);
        $update->execute();
        
        // Guardar sugerencia
        $sugerencia = $conn->prepare("INSERT INTO sugerencias_citas (cita_id, fecha_sugerida, mensaje) VALUES (?, ?, ?)");
        $sugerencia->bind_param("iss", $cita_id, $fecha_sugerida, $mensaje_sugerencia);
        $sugerencia->execute();
        break;
        
    case 'completar':
        if (!$es_dueno) {
            echo json_encode(['success' => false, 'message' => 'Solo el dueño puede marcar como completada']);
            exit;
        }
        $nuevo_estado = 'completada';
        $titulo_notif = "Cita completada";
        $mensaje_notif = "Tu cita en {$cita['negocio_nombre']} ha sido marcada como completada";
        $update = $conn->prepare("UPDATE citas SET estado = ?, fecha_respuesta = ? WHERE id = ?");
        $update->bind_param("ssi", $nuevo_estado, $fecha_respuesta, $cita_id);
        break;
        
    case 'cancelar':
        if (!$es_cliente && !$es_dueno) {
            echo json_encode(['success' => false, 'message' => 'No tienes permiso para cancelar']);
            exit;
        }
        $nuevo_estado = 'cancelada';
        $destinatario = $es_cliente ? $cita['dueno_id'] : $cita['cliente_id'];
        $titulo_notif = "Cita cancelada";
        $mensaje_notif = "La cita en {$cita['negocio_nombre']} ha sido cancelada" . ($motivo ? " Motivo: {$motivo}" : "");
        $update = $conn->prepare("UPDATE citas SET estado = ?, motivo_rechazo = ?, fecha_respuesta = ? WHERE id = ?");
        $update->bind_param("sssi", $nuevo_estado, $motivo, $fecha_respuesta, $cita_id);
        break;
        
    default:
        echo json_encode(['success' => false, 'message' => 'Acción no válida']);
        exit;
}

if (!isset($update)) {
    $update = $conn->prepare("UPDATE citas SET estado = ?, fecha_respuesta = ? WHERE id = ?");
    $update->bind_param("ssi", $nuevo_estado, $fecha_respuesta, $cita_id);
}

if ($update->execute()) {
    // Determinar destinatario de la notificación
    $destinatario_id = ($es_dueno && $accion != 'cancelar') ? $cita['cliente_id'] : 
                      (($accion == 'cancelar' && $es_cliente) ? $cita['dueno_id'] : 
                      (($accion == 'sugerir') ? $cita['cliente_id'] : $cita['dueno_id']));
    
    if ($accion == 'sugerir') {
        $destinatario_id = $cita['cliente_id'];
    }
    
    // Crear notificación
    $notif = $conn->prepare("INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje, referencia_id, referencia_tipo) VALUES (?, ?, ?, ?, ?, 'cita')");
    $notif->bind_param("isssi", $destinatario_id, $accion, $titulo_notif, $mensaje_notif, $cita_id);
    $notif->execute();
    
    echo json_encode([
        'success' => true,
        'message' => 'Cita actualizada correctamente'
    ]);
} else {
    echo json_encode([
        'success' => false,
        'message' => 'Error al actualizar la cita: ' . $conn->error
    ]);
}

$update->close();
$conn->close();
?>