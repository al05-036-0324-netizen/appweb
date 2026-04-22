// Variables globales
let businesses = [];
let currentEditId = null;
let citasUsuario = [];
let mesOffset = 0;

// Sistema de notificaciones
let notificacionesInterval = null;
let notificacionesPanelVisible = false;

// Cargar datos al iniciar
document.addEventListener('DOMContentLoaded', function() {
    cargarTema();
    cargarNegocios();
    
    // Inicializar sistema de notificaciones
    initNotificaciones();
    
    // Configurar preview de imagen
    const imageInput = document.getElementById('nuevoImagen');
    if (imageInput) {
        imageInput.addEventListener('change', function(e) {
            previewImage(this);
        });
    }
});

// ===== FUNCIONES DEL CALENDARIO EN MODAL =====
function abrirCalendarioCitas() {
    toggleMenu(); // Cerrar menú lateral
    const modal = document.getElementById('calendarioModal');
    if (modal) {
        modal.style.display = 'block';
        mesOffset = 0; // Reiniciar offset al abrir
        cargarCitasCalendario();
    } else {
        console.error('Modal calendarioModal no encontrado');
        Swal.fire('Error', 'No se pudo abrir el calendario', 'error');
    }
}

function cerrarCalendarioCitas() {
    const modal = document.getElementById('calendarioModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function cargarCitasCalendario() {
    const container = document.getElementById('calendarioCitasContainer');
    if (!container) {
        console.error('Container calendarioCitasContainer no encontrado');
        return;
    }
    
    container.innerHTML = `
        <div class="calendario-loading">
            <i class="fas fa-spinner fa-spin"></i> Cargando calendario...
        </div>
    `;
    
    fetch(`php/obtener_citas_calendario.php?mes_offset=${mesOffset}`)
        .then(response => response.json())
        .then(data => {
            console.log('Respuesta del servidor:', data);
            if (data.success) {
                citasUsuario = data.citas || [];
                renderizarCalendario();
            } else {
                container.innerHTML = `
                    <div class="calendario-error">
                        <i class="fas fa-exclamation-circle"></i>
                        <p>${data.message || 'Error al cargar el calendario'}</p>
                        <button class="btn-save" style="margin-top:20px;" onclick="cargarCitasCalendario()">
                            <i class="fas fa-sync-alt"></i> Reintentar
                        </button>
                    </div>
                `;
            }
        })
        .catch(error => {
            console.error('Error:', error);
            container.innerHTML = `
                <div class="calendario-error">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>Error de conexión: ${error.message}</p>
                    <button class="btn-save" style="margin-top:20px;" onclick="cargarCitasCalendario()">
                        <i class="fas fa-sync-alt"></i> Reintentar
                    </button>
                </div>
            `;
        });
}

function renderizarCalendario() {
    const container = document.getElementById('calendarioCitasContainer');
    if (!container) return;
    
    const hoy = new Date();
    const mesActual = hoy.getMonth() + mesOffset;
    const añoActual = hoy.getFullYear() + Math.floor((hoy.getMonth() + mesOffset) / 12);
    const mesNormalizado = ((mesActual % 12) + 12) % 12;
    
    const primerDia = new Date(añoActual, mesNormalizado, 1);
    const ultimoDia = new Date(añoActual, mesNormalizado + 1, 0);
    const diasEnMes = ultimoDia.getDate();
    let diaSemanaInicio = primerDia.getDay();
    // Ajustar para que Lunes sea 0
    diaSemanaInicio = diaSemanaInicio === 0 ? 6 : diaSemanaInicio - 1;
    
    const meses = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    
    let html = `
        <div class="calendario-mes">
            <div class="calendario-navegacion">
                <button class="btn-mes" onclick="cambiarMes(-1)"><i class="fas fa-chevron-left"></i></button>
                <h3>${meses[mesNormalizado]} ${añoActual}</h3>
                <button class="btn-mes" onclick="cambiarMes(1)"><i class="fas fa-chevron-right"></i></button>
            </div>
            <div class="calendario-dias-semana">
                <div>Lun</div><div>Mar</div><div>Mié</div>
                <div>Jue</div><div>Vie</div><div>Sáb</div><div>Dom</div>
            </div>
            <div class="calendario-dias">
    `;
    
    // Días vacíos al inicio
    for (let i = 0; i < diaSemanaInicio; i++) {
        html += `<div class="calendario-dia vacio"></div>`;
    }
    
    // Días del mes
    for (let dia = 1; dia <= diasEnMes; dia++) {
        const citasDelDia = citasUsuario.filter(cita => {
            const fechaCita = new Date(cita.fecha_cita);
            return fechaCita.getFullYear() === añoActual && 
                   fechaCita.getMonth() === mesNormalizado && 
                   fechaCita.getDate() === dia;
        });
        
        let citasHTML = '';
        citasDelDia.slice(0, 3).forEach(cita => {
            const hora = new Date(cita.fecha_cita).toLocaleTimeString('es-ES', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            const claseColor = cita.es_dueno ? 'cita-recibida' : 'cita-agendada';
            const nombreNegocio = cita.negocio_nombre || 'Negocio';
            citasHTML += `
                <div class="calendario-cita ${claseColor}" onclick="verDetalleCitaDesdeCalendario(${cita.id})" title="${nombreNegocio} - ${hora}">
                    ${hora} ${nombreNegocio.substring(0, 8)}${nombreNegocio.length > 8 ? '...' : ''}
                </div>
            `;
        });
        
        if (citasDelDia.length > 3) {
            citasHTML += `<div class="calendario-cita mas-citas">+${citasDelDia.length - 3} más</div>`;
        }
        
        const esHoy = dia === hoy.getDate() && mesNormalizado === hoy.getMonth() && añoActual === hoy.getFullYear() && mesOffset === 0;
        const claseHoy = esHoy ? 'hoy' : '';
        
        html += `
            <div class="calendario-dia ${claseHoy}">
                <span class="dia-numero">${dia}</span>
                <div class="citas-container">
                    ${citasHTML}
                </div>
            </div>
        `;
    }
    
    html += `
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

function cambiarMes(direccion) {
    mesOffset += direccion;
    cargarCitasCalendario();
}

function verDetalleCitaDesdeCalendario(citaId) {
    const cita = citasUsuario.find(c => c.id == citaId);
    if (cita) {
        cerrarCalendarioCitas();
        mostrarModalCita(cita);
    } else {
        Swal.fire('Error', 'No se encontró la cita', 'error');
    }
}

// ===== FUNCIONES DEL MENÚ =====
function toggleMenu() {
    const sidebar = document.getElementById('menuSidebar');
    const overlay = document.getElementById('menuOverlay');
    if (sidebar) sidebar.classList.toggle('active');
    if (overlay) overlay.classList.toggle('active');
}

// ===== FUNCIONES DE NEGOCIOS =====
function cargarNegocios() {
    console.log('Cargando negocios...');
    
    fetch('php/cargar.php')
        .then(response => {
            if (!response.ok) {
                throw new Error('Error en la respuesta del servidor');
            }
            return response.json();
        })
        .then(data => {
            console.log('Negocios cargados:', data);
            businesses = data;
            renderizarNegocios();
        })
        .catch(error => {
            console.error('Error al cargar negocios:', error);
            const grid = document.getElementById('businessGrid');
            if (grid) {
                grid.innerHTML = `
                    <div style="text-align: center; grid-column: 1/-1; padding: 50px;">
                        <i class="fas fa-exclamation-triangle fa-3x" style="color: #dc3545;"></i>
                        <p style="margin-top: 20px; color: var(--text-secondary);">Error al cargar los negocios</p>
                        <p style="color: var(--text-secondary); font-size: 14px;">${error.message}</p>
                    </div>
                `;
            }
        });
}

function renderizarNegocios() {
    const grid = document.getElementById('businessGrid');
    if (!grid) return;
    
    if (businesses.length === 0) {
        grid.innerHTML = '<div class="mensaje-vacio">No hay negocios disponibles</div>';
        return;
    }
    
    grid.innerHTML = '';

    businesses.forEach(business => {
        const card = document.createElement('div');
        card.className = 'business-card';
        
        let imagenHTML = '';
        if (business.imagen && business.imagen !== '') {
            let imagenSrc = business.imagen;
            if (imagenSrc.startsWith('../')) {
                imagenSrc = imagenSrc.substring(3);
            }
            
            imagenHTML = `
                <div class="business-image">
                    <img src="${imagenSrc}" alt="${business.name}" 
                         onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\'business-image-placeholder\'><i class=\'fas fa-store\'></i></div>';">
                </div>
            `;
        } else {
            imagenHTML = `
                <div class="business-image-placeholder">
                    <i class="fas fa-store"></i>
                </div>
            `;
        }
        
        let infoHTML = `
            <div class="business-content">
                <span class="business-badge">${business.category}</span>
                <div class="business-name">${business.name}</div>
        `;
        
        if (business.location) {
            infoHTML += `<div class="business-location"><i class="fas fa-map-marker-alt"></i> ${business.location}</div>`;
        }
        
        if (business.telefono) {
            infoHTML += `<div class="business-location"><i class="fas fa-phone"></i> ${business.telefono}</div>`;
        }
        
        if (business.horario) {
            infoHTML += `<div class="business-location"><i class="fas fa-clock"></i> ${business.horario}</div>`;
        }
        
        infoHTML += `<div class="business-location"><i class="fas fa-hourglass-half"></i> Duración: ${business.duracion_cita || 60} min</div>`;
        
        infoHTML += `
                <div class="business-actions">
                    <button class="btn-ver" onclick="verNegocio(${business.id})">
                        <i class="fas fa-eye"></i> Ver
                    </button>
                    <button class="btn-agendar" onclick="agendarCita(${business.id})">
                        <i class="fas fa-calendar-plus"></i> Agendar
                    </button>
                </div>
            </div>
        `;
        
        card.innerHTML = imagenHTML + infoHTML;
        grid.appendChild(card);
    });
}

function verNegocio(id) {
    const negocio = businesses.find(b => b.id === id);
    if (!negocio) return;
    
    const content = document.getElementById('verNegocioContent');
    
    let imagenHTML = '';
    if (negocio.imagen && negocio.imagen !== '') {
        let imagenSrc = negocio.imagen;
        if (imagenSrc.startsWith('../')) {
            imagenSrc = imagenSrc.substring(3);
        }
        imagenHTML = `<img src="${imagenSrc}" alt="${negocio.name}" class="ver-negocio-imagen">`;
    } else {
        imagenHTML = `<div class="ver-negocio-imagen-placeholder"><i class="fas fa-store fa-4x"></i></div>`;
    }
    
    let descripcionHTML = '';
    if (negocio.description) {
        descripcionHTML = `
            <div class="ver-negocio-descripcion">
                <h3><i class="fas fa-info-circle"></i> Descripción</h3>
                <p>${negocio.description}</p>
            </div>
        `;
    }
    
    let telefonoHTML = '';
    if (negocio.telefono) {
        telefonoHTML = `
            <div class="ver-negocio-detalles">
                <h3><i class="fas fa-phone"></i> Teléfono</h3>
                <p>${negocio.telefono}</p>
            </div>
        `;
    }
    
    let horarioHTML = '';
    if (negocio.horario) {
        horarioHTML = `
            <div class="ver-negocio-detalles">
                <h3><i class="fas fa-clock"></i> Horario</h3>
                <p>${negocio.horario}</p>
            </div>
        `;
    }
    
    content.innerHTML = `
        <div class="ver-negocio-grid">
            <div class="ver-negocio-imagen-container">
                ${imagenHTML}
            </div>
            <div class="ver-negocio-info">
                <div class="ver-negocio-categoria">
                    <span class="business-badge">${negocio.category}</span>
                </div>
                <h2 class="ver-negocio-titulo">${negocio.name}</h2>
                
                ${descripcionHTML}
                
                <div class="ver-negocio-detalles">
                    <h3><i class="fas fa-map-marker-alt"></i> Ubicación</h3>
                    <p>${negocio.location || 'No especificada'}</p>
                </div>
                
                ${telefonoHTML}
                ${horarioHTML}
                
                <div class="ver-negocio-detalles">
                    <h3><i class="fas fa-hourglass-half"></i> Duración de cita</h3>
                    <p>${negocio.duracion_cita || 60} minutos</p>
                </div>
                
                <div class="ver-negocio-actions">
                    <button class="btn-agendar" onclick="agendarCita(${negocio.id}); cerrarVerNegocio();">
                        <i class="fas fa-calendar-plus"></i> Agendar Cita
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('verNegocioModal').style.display = 'block';
}

function cerrarVerNegocio() {
    document.getElementById('verNegocioModal').style.display = 'none';
}

function previewImage(input) {
    const preview = document.getElementById('imagePreview');
    if (!preview) return;
    
    if (input.files && input.files[0]) {
        if (input.files[0].size > 5 * 1024 * 1024) {
            Swal.fire('Error', 'La imagen no debe superar los 5MB', 'error');
            input.value = '';
            return;
        }
        
        const tipo = input.files[0].type;
        if (!tipo.startsWith('image/')) {
            Swal.fire('Error', 'Solo se permiten imágenes', 'error');
            input.value = '';
            return;
        }
        
        const reader = new FileReader();
        
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
            preview.classList.add('has-image');
        }
        
        reader.readAsDataURL(input.files[0]);
    } else {
        preview.innerHTML = `
            <i class="fas fa-cloud-upload-alt"></i>
            <p>Haz clic para seleccionar una imagen</p>
        `;
        preview.classList.remove('has-image');
    }
}

function abrirMisNegocios() {
    toggleMenu();
    
    fetch('php/mis_negocios.php')
        .then(response => response.json())
        .then(data => {
            const lista = document.getElementById('misNegociosList');
            if (!lista) return;
            
            if (data.length === 0) {
                lista.innerHTML = '<div class="mensaje-vacio">No tienes negocios creados aún</div>';
            } else {
                lista.innerHTML = '';
                data.forEach(negocio => {
                    const item = document.createElement('div');
                    item.className = 'mi-negocio-item';
                    
                    let imagenHTML = '';
                    if (negocio.imagen && negocio.imagen !== '') {
                        let imagenSrc = negocio.imagen;
                        
                        if (imagenSrc.startsWith('../')) {
                            imagenSrc = imagenSrc.substring(3);
                        }
                        
                        if (!imagenSrc.startsWith('uploads/') && !imagenSrc.startsWith('http')) {
                            imagenSrc = 'uploads/' + imagenSrc;
                        }
                        
                        imagenHTML = `
                            <div class="mi-negocio-imagen">
                                <img src="${imagenSrc}" alt="${negocio.name}" 
                                     onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\'mi-negocio-imagen-placeholder\'><i class=\'fas fa-store\'></i></div>';">
                            </div>
                        `;
                    } else {
                        imagenHTML = `
                            <div class="mi-negocio-imagen-placeholder">
                                <i class="fas fa-store"></i>
                            </div>
                        `;
                    }
                    
                    item.innerHTML = `
                        ${imagenHTML}
                        <div class="mi-negocio-header">
                            <h3>${negocio.name}</h3>
                            <span class="mi-negocio-badge">${negocio.category}</span>
                        </div>
                        <div class="mi-negocio-details">
                            <div class="mi-negocio-detail">
                                <i class="fas fa-map-marker-alt"></i> ${negocio.location || 'Sin ubicación'}
                            </div>
                            ${negocio.telefono ? `
                                <div class="mi-negocio-detail">
                                    <i class="fas fa-phone"></i> ${negocio.telefono}
                                </div>
                            ` : ''}
                            ${negocio.horario ? `
                                <div class="mi-negocio-detail">
                                    <i class="fas fa-clock"></i> ${negocio.horario}
                                </div>
                            ` : ''}
                            <div class="mi-negocio-detail">
                                <i class="fas fa-hourglass-half"></i> Duración: ${negocio.duracion_cita || 60} min
                            </div>
                        </div>
                        ${negocio.description ? `<p class="mi-negocio-desc">${negocio.description}</p>` : ''}
                        <div class="mi-negocio-actions">
                            <button class="btn-mi-negocio edit" onclick="editarMiNegocio(${negocio.id})">
                                <i class="fas fa-edit"></i> Editar
                            </button>
                            <button class="btn-mi-negocio delete" onclick="eliminarMiNegocio(${negocio.id})">
                                <i class="fas fa-trash"></i> Eliminar
                            </button>
                        </div>
                    `;
                    lista.appendChild(item);
                });
            }
            document.getElementById('misNegociosModal').style.display = 'block';
        })
        .catch(error => {
            console.error('Error:', error);
            Swal.fire('Error', 'Error al cargar tus negocios', 'error');
        });
}

function cerrarMisNegocios() {
    document.getElementById('misNegociosModal').style.display = 'none';
}

function abrirCrearNegocio() {
    toggleMenu();
    document.getElementById('crearNegocioModal').style.display = 'block';
}

function cerrarCrearNegocio() {
    document.getElementById('crearNegocioModal').style.display = 'none';
    document.getElementById('crearNegocioForm').reset();
    
    const preview = document.getElementById('imagePreview');
    if (preview) {
        preview.innerHTML = `
            <i class="fas fa-cloud-upload-alt"></i>
            <p>Haz clic para seleccionar una imagen</p>
        `;
        preview.classList.remove('has-image');
    }
}

document.getElementById('crearNegocioForm')?.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('categoria', document.getElementById('nuevoCategory').value);
    formData.append('nombre', document.getElementById('nuevoName').value);
    formData.append('ubicacion', document.getElementById('nuevoLocation').value);
    formData.append('descripcion', document.getElementById('nuevoDescription').value);
    formData.append('telefono', document.getElementById('nuevoTelefono').value);
    formData.append('horario', document.getElementById('nuevoHorario').value);
    formData.append('duracion_cita', document.getElementById('nuevoDuracion').value);
    
    const imagenInput = document.getElementById('nuevoImagen');
    if (imagenInput && imagenInput.files[0]) {
        formData.append('imagen', imagenInput.files[0]);
    }
    
    fetch('php/crear_negocio.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            Swal.fire('¡Éxito!', 'Negocio creado correctamente', 'success');
            cerrarCrearNegocio();
            cargarNegocios();
        } else {
            Swal.fire('Error', data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        Swal.fire('Error', 'Error al crear el negocio', 'error');
    });
});

function abrirModalConfig() {
    toggleMenu();
    renderizarListaNegocios();
    document.getElementById('configModal').style.display = 'block';
}

function cerrarModalConfig() {
    document.getElementById('configModal').style.display = 'none';
}

function renderizarListaNegocios() {
    const lista = document.getElementById('businessList');
    if (!lista) return;
    
    if (businesses.length === 0) {
        lista.innerHTML = '<div class="mensaje-vacio">No hay negocios para mostrar</div>';
        return;
    }
    
    lista.innerHTML = '';

    businesses.forEach(business => {
        const item = document.createElement('div');
        item.className = 'business-list-item';
        item.innerHTML = `
            <div class="business-list-item-info">
                <h4>${business.name}</h4>
                <p>${business.category} - ${business.location || 'Sin ubicación'}</p>
            </div>
            <div class="business-list-item-actions">
                <button class="btn-icon" onclick="abrirModalEdicion(${business.id})" title="Editar">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon" onclick="eliminarNegocio(${business.id})" title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        lista.appendChild(item);
    });
}

function abrirModalEdicion(id = null) {
    currentEditId = id;
    const modal = document.getElementById('editModal');
    const titulo = document.getElementById('editModalTitle');
    const btnEliminar = document.getElementById('deleteBtn');

    if (id) {
        const negocio = businesses.find(b => b.id === id);
        if (negocio) {
            document.getElementById('editId').value = negocio.id;
            document.getElementById('editCategory').value = negocio.category;
            document.getElementById('editName').value = negocio.name;
            document.getElementById('editLocation').value = negocio.location || '';
            document.getElementById('editDescription').value = negocio.description || '';
            document.getElementById('editTelefono').value = negocio.telefono || '';
            document.getElementById('editHorario').value = negocio.horario || '';
            document.getElementById('editDuracion').value = negocio.duracion_cita || 60;
            titulo.innerHTML = '<i class="fas fa-edit"></i> Editar Negocio';
            btnEliminar.style.display = 'block';
        }
    } else {
        document.getElementById('editId').value = '';
        document.getElementById('editCategory').value = 'BARBERÍA';
        document.getElementById('editName').value = '';
        document.getElementById('editLocation').value = '';
        document.getElementById('editDescription').value = '';
        document.getElementById('editTelefono').value = '';
        document.getElementById('editHorario').value = '';
        document.getElementById('editDuracion').value = 60;
        titulo.innerHTML = '<i class="fas fa-plus"></i> Agregar Negocio';
        btnEliminar.style.display = 'none';
    }

    modal.style.display = 'block';
    cerrarModalConfig();
}

function cerrarModalEdicion() {
    document.getElementById('editModal').style.display = 'none';
    currentEditId = null;
}

document.getElementById('editForm')?.addEventListener('submit', function(e) {
    e.preventDefault();

    const id = document.getElementById('editId').value;
    const datos = {
        id: id ? parseInt(id) : null,
        categoria: document.getElementById('editCategory').value,
        nombre: document.getElementById('editName').value,
        ubicacion: document.getElementById('editLocation').value,
        descripcion: document.getElementById('editDescription').value,
        telefono: document.getElementById('editTelefono').value,
        horario: document.getElementById('editHorario').value,
        duracion_cita: parseInt(document.getElementById('editDuracion').value)
    };

    fetch('php/guardar.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(datos)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            Swal.fire('Éxito', data.message, 'success');
            cargarNegocios();
            cerrarModalEdicion();
        } else {
            Swal.fire('Error', data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        Swal.fire('Error', 'Error al guardar el negocio', 'error');
    });
});

function eliminarNegocio(id) {
    Swal.fire({
        title: '¿Estás seguro?',
        text: "Esta acción no se puede deshacer",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            fetch('php/eliminar.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id: id })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    Swal.fire('Eliminado', data.message, 'success');
                    cargarNegocios();
                    if (document.getElementById('misNegociosModal').style.display === 'block') {
                        cerrarMisNegocios();
                    }
                    if (document.getElementById('configModal').style.display === 'block') {
                        cerrarModalConfig();
                    }
                } else {
                    Swal.fire('Error', data.message, 'error');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                Swal.fire('Error', 'Error al eliminar el negocio', 'error');
            });
        }
    });
}

function eliminarNegocioActual() {
    if (currentEditId) {
        eliminarNegocio(currentEditId);
        cerrarModalEdicion();
    }
}

function editarMiNegocio(id) {
    cerrarMisNegocios();
    abrirModalEdicion(id);
}

function eliminarMiNegocio(id) {
    eliminarNegocio(id);
}

function agendarCita(id) {
    const negocio = businesses.find(b => b.id === id);
    if (!negocio) return;
    
    Swal.fire({
        title: 'Agendar Cita',
        html: `
            <p>Negocio: <strong>${negocio.name}</strong></p>
            <p>Duración: <strong>${negocio.duracion_cita || 60} minutos</strong></p>
            <input type="datetime-local" id="fechaCita" class="swal2-input" style="margin-top:20px; width:100%;" 
                   min="${new Date().toISOString().slice(0,16)}" required>
        `,
        showCancelButton: true,
        confirmButtonText: 'Verificar disponibilidad',
        cancelButtonText: 'Cancelar',
        preConfirm: () => {
            const fecha = document.getElementById('fechaCita').value;
            if (!fecha) {
                Swal.showValidationMessage('Por favor selecciona una fecha y hora');
                return false;
            }
            return fecha;
        }
    }).then((result) => {
        if (result.isConfirmed) {
            fetch('php/validar_disponibilidad.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    negocio_id: negocio.id,
                    fecha_cita: result.value,
                    duracion: negocio.duracion_cita || 60
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.disponible) {
                    Swal.fire({
                        title: '¿Confirmar cita?',
                        html: `
                            <p><strong>${negocio.name}</strong></p>
                            <p>Fecha: ${new Date(result.value).toLocaleString()}</p>
                            <p>Duración: ${negocio.duracion_cita || 60} minutos</p>
                            <p style="color: #28a745;"><i class="fas fa-check-circle"></i> Horario disponible</p>
                        `,
                        icon: 'question',
                        showCancelButton: true,
                        confirmButtonText: 'Confirmar',
                        cancelButtonText: 'Cancelar'
                    }).then((confirmResult) => {
                        if (confirmResult.isConfirmed) {
                            solicitarCita(negocio.id, result.value, negocio.duracion_cita || 60);
                        }
                    });
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Horario no disponible',
                        text: data.message || 'Ya existe una cita en ese horario',
                        footer: 'Por favor selecciona otro horario'
                    }).then(() => {
                        setTimeout(() => agendarCita(id), 100);
                    });
                }
            });
        }
    });
}

function solicitarCita(negocioId, fechaCita, duracion) {
    fetch('php/solicitar_cita.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            negocio_id: negocioId,
            fecha_cita: fechaCita,
            duracion: duracion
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
            cargarNotificaciones();
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: data.message
            });
        }
    });
}

function cerrarSesion() {
    Swal.fire({
        title: '¿Cerrar sesión?',
        text: "¿Estás seguro que deseas salir?",
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Sí, cerrar sesión',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            detenerPollingNotificaciones();
            
            fetch('php/logout.php')
                .then(() => {
                    window.location.href = 'login.php';
                })
                .catch(() => {
                    window.location.href = 'login.php';
                });
        }
    });
}

function toggleTheme() {
    const html = document.documentElement;
    const temaActual = html.getAttribute('data-theme');
    const nuevoTema = temaActual === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', nuevoTema);
    
    const themeIcon = document.getElementById('themeIcon');
    const themeText = document.getElementById('themeText');
    
    if (themeIcon && themeText) {
        if (nuevoTema === 'dark') {
            themeIcon.className = 'fas fa-sun';
            themeText.textContent = 'Modo Claro';
        } else {
            themeIcon.className = 'fas fa-moon';
            themeText.textContent = 'Modo Oscuro';
        }
    }
    
    localStorage.setItem('theme', nuevoTema);
}

function cargarTema() {
    const temaGuardado = localStorage.getItem('theme');
    if (temaGuardado) {
        document.documentElement.setAttribute('data-theme', temaGuardado);
        const themeIcon = document.getElementById('themeIcon');
        const themeText = document.getElementById('themeText');
        
        if (themeIcon && themeText) {
            if (temaGuardado === 'dark') {
                themeIcon.className = 'fas fa-sun';
                themeText.textContent = 'Modo Claro';
            } else {
                themeIcon.className = 'fas fa-moon';
                themeText.textContent = 'Modo Oscuro';
            }
        }
    }
}

document.addEventListener('click', function(e) {
    if (e.target.closest('#imagePreview')) {
        document.getElementById('nuevoImagen').click();
    }
});

window.onclick = function(event) {
    const modals = ['configModal', 'editModal', 'misNegociosModal', 'crearNegocioModal', 'verNegocioModal', 'calendarioModal'];
    modals.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// ===== SISTEMA DE NOTIFICACIONES =====
function initNotificaciones() {
    crearPanelNotificaciones();
    agregarBotonNotificaciones();
    cargarNotificaciones();
    iniciarPollingNotificaciones();
}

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

function agregarBotonNotificaciones() {
    if (document.getElementById('notificacionesBtn')) return;
    
    const btn = document.createElement('button');
    btn.id = 'notificacionesBtn';
    btn.className = 'notificaciones-btn';
    btn.onclick = toggleNotificacionesPanel;
    btn.innerHTML = `
        <i class="fas fa-bell"></i>
        <span id="notificacionesBadge" class="notificaciones-badge" style="display: none;">0</span>
    `;
    
    document.body.appendChild(btn);
}

function toggleNotificacionesPanel() {
    const panel = document.getElementById('notificacionesPanel');
    const btn = document.getElementById('notificacionesBtn');
    
    notificacionesPanelVisible = !notificacionesPanelVisible;
    
    if (notificacionesPanelVisible) {
        panel.classList.add('active');
        btn.classList.add('active');
        cargarNotificaciones();
    } else {
        panel.classList.remove('active');
        btn.classList.remove('active');
    }
}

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
            case 'nueva_cita': icono = 'fas fa-calendar-plus'; break;
            case 'aceptar': icono = 'fas fa-check-circle'; break;
            case 'rechazar': icono = 'fas fa-times-circle'; break;
            case 'sugerir': icono = 'fas fa-clock'; break;
            case 'completar': icono = 'fas fa-check-double'; break;
            default: icono = 'fas fa-bell';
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

function actualizarBadge(cantidad) {
    const badge = document.getElementById('notificacionesBadge');
    if (!badge) return;
    
    if (cantidad > 0) {
        badge.textContent = cantidad > 99 ? '99+' : cantidad;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
    
    if (cantidad > 0) {
        document.title = `(${cantidad}) AgendaCitas`;
    } else {
        document.title = 'AgendaCitas';
    }
}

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

function abrirNotificacion(notificacion) {
    if (!notificacion.leida) {
        marcarLeida(notificacion.id);
    }
    
    if (notificacion.referencia_tipo === 'cita' && notificacion.referencia_id) {
        abrirDetallesCita(notificacion.referencia_id);
    }
}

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

function mostrarModalCita(cita) {
    const acciones = [];
    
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
                <p><strong>Duración:</strong> ${cita.duracion_minutos || 60} minutos</p>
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

function gestionarCita(citaId, accion) {
    if (accion === 'rechazar') {
        Swal.fire({
            title: 'Motivo del rechazo',
            input: 'textarea',
            inputLabel: 'Por favor, indica el motivo del rechazo',
            inputPlaceholder: 'Escribe el motivo aquí...',
            inputAttributes: { required: true },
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
            cargarNotificaciones();
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: data.message
            });
        }
    });
}

function iniciarPollingNotificaciones() {
    if (notificacionesInterval) {
        clearInterval(notificacionesInterval);
    }
    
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

function detenerPollingNotificaciones() {
    if (notificacionesInterval) {
        clearInterval(notificacionesInterval);
        notificacionesInterval = null;
    }
}