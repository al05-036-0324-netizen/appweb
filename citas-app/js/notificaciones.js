// Sistema de notificaciones
let notificacionesInterval = null;
let notificacionesPanelVisible = false;

// Inicializar sistema de notificaciones
function initNotificaciones() {
    // Crear el panel de notificaciones si no existe
    crearPanelNotificaciones();
    
    // Agregar botón de notificaciones al header
    agregarBotonNotificaciones();
    
    // Cargar notificaciones iniciales
    cargarNotificaciones();
    
    // Iniciar polling cada 30 segundos
    iniciarPollingNotificaciones();
}

// Crear panel de notificaciones
function crearPanelNotificaciones() {
    if (document.getElementById('notificacionesPanel')) return;
    
    const panel = document.createElement('div');
    panel.id = 'notificacionesPanel';
    panel.className = 'notificaciones-panel';
    panel.innerHTML = `
        <div class="notificaciones-header">
            <h3><i class="fas fa-bell"></i> Notificaciones</h3>
            <button class="notificaciones-close" onclick="toggleNotificacionesPanel()">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <div class="notificaciones-actions">
            <button class="notificaciones-marcar-todas" onclick="marcarTodasLeidas()">
                <i class="fas fa-check-double"></i> Marcar todas como leídas
            </button>
        </div>
        <div id="notificacionesLista" class="notificaciones-lista">
            <div class="notificaciones-cargando">
                <i class="fas fa-spinner fa-spin"></i> Cargando...
            </div>
        </div>
    `;
    
    document.body.appendChild(panel);
    
    // Cerrar al hacer clic fuera
    document.addEventListener('click', function(e) {
        const panel = document.getElementById('notificacionesPanel');
        const btn = document.getElementById('notificacionesBtn');
        if (notificacionesPanelVisible && 
            !panel.contains(e.target) && 
            !btn.contains(e.target)) {
            toggleNotificacionesPanel();
        }
    });
}

// Agregar botón de notificaciones
function agregarBotonNotificaciones() {
    const header = document.querySelector('.main-header');
    if (!header) return;
    
    const btn = document.createElement('button');
    btn.id = 'notificacionesBtn';
    btn.className = 'notificaciones-btn';
    btn.onclick = toggleNotificacionesPanel;
    btn.innerHTML = `
        <i class="fas fa-bell"></i>
        <span id="notificacionesBadge" class="notificaciones-badge" style="display: none;">0</span>
    `;
    
    header.appendChild(btn);
}

// Toggle panel de notificaciones
function toggleNotificacionesPanel() {
    const panel = document.getElementById('notificacionesPanel');
    const btn = document.getElementById('notificacionesBtn');
    
    notificacionesPanelVisible = !notificacionesPanelVisible;
    
    if (notificacionesPanelVisible) {
        panel.classList.add('active');
        btn.classList.add('active');
        cargarNotificaciones(); // Recargar al abrir
    } else {
        panel.classList.remove('active');
        btn.classList.remove('active');
    }
}

// Cargar notificaciones
function cargarNotificaciones() {
    fetch('php/obtener_notificaciones.php')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                actualizarListaNotificaciones(data.notificaciones);
                actualizarBadge(data.no_leidas);
            }
        })
        .catch(error => console.error('Error cargando notificaciones:', error));
}

// Actualizar lista de notificaciones
function actualizarListaNotificaciones(notificaciones) {
    const lista = document.getElementById('notificacionesLista');
    if (!lista) return;
    
    if (notificaciones.length === 0) {
        lista.innerHTML = `
            <div class="notificaciones-vacio">
                <i class="fas fa-bell-slash"></i>
                <p>No tienes notificaciones</p>
            </div>
        `;
        return;
    }
    
    lista.innerHTML = '';
    
    notificaciones.forEach(notif => {
        const item = document.createElement('div');
        item.className = `notificacion-item ${notif.leida ? '' : 'no-leida'}`;
        item.dataset.id = notif.id;
        
        let icono = '';
        switch (notif.tipo) {
            case 'nueva_cita':
                icono = 'fas fa-calendar-plus';
                break;
            case 'aceptar':
                icono = 'fas fa-check-circle';
                break;
            case 'rechazar':
                icono = 'fas fa-times-circle';
                break;
            case 'sugerir':
                icono = 'fas fa-clock';
                break;
            case 'completar':
                icono = 'fas fa-check-double';
                break;
            default:
                icono = 'fas fa-bell';
        }
        
        item.innerHTML = `
            <div class="notificacion-icono">
                <i class="${icono}"></i>
            </div>
            <div class="notificacion-contenido">
                <div class="notificacion-titulo">${notif.titulo}</div>
                <div class="notificacion-mensaje">${notif.mensaje}</div>
                <div class="notificacion-fecha">${notif.fecha_formateada}</div>
            </div>
            ${!notif.leida ? '<div class="notificacion-no-leida"></div>' : ''}
        `;
        
        item.onclick = () => abrirNotificacion(notif);
        
        lista.appendChild(item);
    });
}

// Actualizar badge de notificaciones
function actualizarBadge(cantidad) {
    const badge = document.getElementById('notificacionesBadge');
    if (!badge) return;
    
    if (cantidad > 0) {
        badge.textContent = cantidad > 99 ? '99+' : cantidad;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
    
    // También actualizar título del documento
    if (cantidad > 0) {
        document.title = `(${cantidad}) AgendaCitas`;
    } else {
        document.title = 'AgendaCitas';
    }
}

// Marcar notificación como leída
function marcarLeida(notificacionId) {
    fetch('php/marcar_notificacion_leida.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificacion_id: notificacionId })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            cargarNotificaciones();
        }
    });
}

// Marcar todas como leídas
function marcarTodasLeidas() {
    fetch('php/marcar_notificacion_leida.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            cargarNotificaciones();
        }
    });
}

// Abrir notificación (mostrar detalles de la cita)
function abrirNotificacion(notificacion) {
    if (!notificacion.leida) {
        marcarLeida(notificacion.id);
    }
    
    if (notificacion.referencia_tipo === 'cita' && notificacion.referencia_id) {
        abrirDetallesCita(notificacion.referencia_id);
    }
}

// Abrir detalles de una cita
function abrirDetallesCita(citaId) {
    fetch(`php/obtener_citas_negocio.php`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const cita = data.citas.find(c => c.id == citaId);
                if (cita) {
                    mostrarModalCita(cita);
                }
            }
        });
}

// Mostrar modal con detalles de la cita
function mostrarModalCita(cita) {
    // Determinar acciones disponibles
    const acciones = [];
    const usuarioId = <?php echo $_SESSION['usuario_id'] ?? 0; ?>;
    
    if (cita.estado === 'pendiente' && cita.es_dueno) {
        acciones.push(
            { accion: 'aceptar', texto: 'Aceptar', icono: 'fa-check', clase: 'btn-aceptar' },
            { accion: 'rechazar', texto: 'Rechazar', icono: 'fa-times', clase: 'btn-rechazar' },
            { accion: 'sugerir', texto: 'Sugerir otro horario', icono: 'fa-clock', clase: 'btn-sugerir' }
        );
    } else if (cita.estado === 'pendiente' && !cita.es_dueno) {
        acciones.push(
            { accion: 'cancelar', texto: 'Cancelar cita', icono: 'fa-ban', clase: 'btn-cancelar' }
        );
    } else if (cita.estado === 'aceptada' && cita.es_dueno) {
        acciones.push(
            { accion: 'completar', texto: 'Marcar como completada', icono: 'fa-check-double', clase: 'btn-completar' },
            { accion: 'cancelar', texto: 'Cancelar cita', icono: 'fa-ban', clase: 'btn-cancelar' }
        );
    } else if (cita.estado === 'aceptada' && !cita.es_dueno) {
        acciones.push(
            { accion: 'cancelar', texto: 'Cancelar cita', icono: 'fa-ban', clase: 'btn-cancelar' }
        );
    } else if (cita.estado === 'sugerida' && !cita.es_dueno) {
        acciones.push(
            { accion: 'aceptar', texto: 'Aceptar sugerencia', icono: 'fa-check', clase: 'btn-aceptar' },
            { accion: 'rechazar', texto: 'Rechazar sugerencia', icono: 'fa-times', clase: 'btn-rechazar' }
        );
    }
    
    let estadoHTML = '';
    switch (cita.estado) {
        case 'pendiente': estadoHTML = '<span class="estado-badge estado-pendiente">⏳ Pendiente</span>'; break;
        case 'aceptada': estadoHTML = '<span class="estado-badge estado-aceptada">✅ Aceptada</span>'; break;
        case 'rechazada': estadoHTML = '<span class="estado-badge estado-rechazada">❌ Rechazada</span>'; break;
        case 'sugerida': estadoHTML = '<span class="estado-badge estado-sugerida">🔄 Nueva fecha sugerida</span>'; break;
        case 'completada': estadoHTML = '<span class="estado-badge estado-completada">✔️ Completada</span>'; break;
        case 'cancelada': estadoHTML = '<span class="estado-badge estado-cancelada">🚫 Cancelada</span>'; break;
    }
    
    let accionesHTML = '';
    if (acciones.length > 0) {
        accionesHTML = `
            <div class="cita-acciones">
                ${acciones.map(a => `
                    <button class="btn-gestionar ${a.clase}" onclick="gestionarCita(${cita.id}, '${a.accion}')">
                        <i class="fas ${a.icono}"></i> ${a.texto}
                    </button>
                `).join('')}
            </div>
        `;
    }
    
    let motivoHTML = '';
    if (cita.motivo_rechazo) {
        motivoHTML = `
            <div class="cita-motivo">
                <strong>Motivo:</strong> ${cita.motivo_rechazo}
            </div>
        `;
    }
    
    Swal.fire({
        title: 'Detalles de la Cita',
        html: `
            <div style="text-align: left;">
                <p><strong>Negocio:</strong> ${cita.negocio_nombre}</p>
                <p><strong>Cliente:</strong> ${cita.cliente_nombre}</p>
                <p><strong>Fecha solicitada:</strong> ${cita.fecha_cita_formateada}</p>
                <p><strong>Estado:</strong> ${estadoHTML}</p>
                ${motivoHTML}
                ${accionesHTML}
            </div>
        `,
        showConfirmButton: false,
        showCloseButton: true,
        width: 500
    });
}

// Gestionar cita (aceptar, rechazar, etc)
function gestionarCita(citaId, accion) {
    if (accion === 'rechazar') {
        Swal.fire({
            title: 'Motivo del rechazo',
            input: 'textarea',
            inputLabel: 'Por favor, indica el motivo del rechazo',
            inputPlaceholder: 'Escribe el motivo aquí...',
            inputAttributes: {
                required: true
            },
            showCancelButton: true,
            confirmButtonText: 'Rechazar cita',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#dc3545',
            preConfirm: (motivo) => {
                if (!motivo) {
                    Swal.showValidationMessage('El motivo es obligatorio');
                    return false;
                }
                return motivo;
            }
        }).then((result) => {
            if (result.isConfirmed) {
                enviarGestionCita(citaId, accion, result.value);
            }
        });
    } else if (accion === 'sugerir') {
        Swal.fire({
            title: 'Sugerir nuevo horario',
            html: `
                <input type="datetime-local" id="nuevaFecha" class="swal2-input" style="width:100%">
                <textarea id="mensajeSugerencia" class="swal2-input" placeholder="Mensaje opcional..." style="width:100%; margin-top:10px;"></textarea>
            `,
            showCancelButton: true,
            confirmButtonText: 'Enviar sugerencia',
            cancelButtonText: 'Cancelar',
            preConfirm: () => {
                const fecha = document.getElementById('nuevaFecha').value;
                if (!fecha) {
                    Swal.showValidationMessage('Debes seleccionar una fecha');
                    return false;
                }
                return {
                    fecha: fecha,
                    mensaje: document.getElementById('mensajeSugerencia').value
                };
            }
        }).then((result) => {
            if (result.isConfirmed) {
                enviarGestionCita(citaId, accion, '', result.value.fecha, result.value.mensaje);
            }
        });
    } else {
        enviarGestionCita(citaId, accion);
    }
}

// Enviar gestión de cita al servidor
function enviarGestionCita(citaId, accion, motivo = '', fechaSugerida = '', mensajeSugerencia = '') {
    const data = {
        cita_id: citaId,
        accion: accion
    };
    
    if (motivo) data.motivo = motivo;
    if (fechaSugerida) data.fecha_sugerida = fechaSugerida;
    if (mensajeSugerencia) data.mensaje_sugerencia = mensajeSugerencia;
    
    fetch('php/gestionar_cita.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            Swal.fire({
                icon: 'success',
                title: '¡Éxito!',
                text: 'Cita actualizada correctamente',
                timer: 2000
            });
            cargarNotificaciones(); // Recargar notificaciones
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: data.message
            });
        }
    });
}

// Iniciar polling de notificaciones
function iniciarPollingNotificaciones() {
    if (notificacionesInterval) {
        clearInterval(notificacionesInterval);
    }
    
    // Cada 30 segundos
    notificacionesInterval = setInterval(() => {
        fetch('php/contar_notificaciones.php')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    actualizarBadge(data.count);
                    if (notificacionesPanelVisible) {
                        cargarNotificaciones();
                    }
                }
            });
    }, 30000);
}

// Detener polling (útil cuando se cierra sesión)
function detenerPollingNotificaciones() {
    if (notificacionesInterval) {
        clearInterval(notificacionesInterval);
        notificacionesInterval = null;
    }
}

// Modificar la función agendarCita existente
function agendarCita(id) {
    const negocio = businesses.find(b => b.id === id);
    if (!negocio) return;
    
    Swal.fire({
        title: 'Agendar Cita',
        html: `
            <p>¿Deseas agendar una cita en <strong>${negocio.name}</strong>?</p>
            <input type="datetime-local" id="fechaCita" class="swal2-input" style="margin-top:20px; width:100%;" 
                   min="${new Date().toISOString().slice(0,16)}">
        `,
        showCancelButton: true,
        confirmButtonText: 'Solicitar Cita',
        cancelButtonText: 'Cancelar',
        preConfirm: () => {
            const fecha = document.getElementById('fechaCita').value;
            if (!fecha) {
                Swal.showValidationMessage('Por favor selecciona una fecha');
                return false;
            }
            return fecha;
        }
    }).then((result) => {
        if (result.isConfirmed) {
            fetch('php/solicitar_cita.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    negocio_id: negocio.id,
                    fecha_cita: result.value
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    Swal.fire({
                        icon: 'success',
                        title: '¡Cita solicitada!',
                        text: 'Tu cita ha sido solicitada. Espera la confirmación del negocio.',
                        timer: 3000
                    });
                    cargarNotificaciones(); // Actualizar notificaciones
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: data.message
                    });
                }
            });
        }
    });
}