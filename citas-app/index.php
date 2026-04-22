<?php
session_start();
// Si no está logueado, redirigir al login
if (!isset($_SESSION['usuario_id'])) {
    header('Location: login.php');
    exit;
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Agendify - Encuentra y agenda citas fácilmente</title>
    
    <!-- Font Awesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    
    <!-- SweetAlert2 -->
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    
    <!-- CSS Personalizado -->
    <link rel="stylesheet" href="css/estilo.css">
</head>
<body>
    <!-- Botón de menú (3 líneas) -->
    <button class="menu-toggle" onclick="toggleMenu()">
        <i class="fas fa-bars"></i>
    </button>

    <!-- Menú lateral -->
    <div class="menu-sidebar" id="menuSidebar">
        <div class="menu-header">
            <h3><i class="fas fa-calendar-check"></i> AgendaCitas</h3>
            <button class="close-menu" onclick="toggleMenu()"><i class="fas fa-times"></i></button>
        </div>
        <div class="menu-items">
            <!-- NUEVO: Botón de Mis Citas (Calendario) -->
            <button class="menu-item" onclick="abrirCalendarioCitas()">
                <i class="fas fa-calendar-alt"></i>
                <span>Mis Citas</span>
            </button>
            
            <button class="menu-item" onclick="abrirMisNegocios()">
                <i class="fas fa-store"></i>
                <span>Mis Negocios</span>
            </button>
            <button class="menu-item" onclick="abrirCrearNegocio()">
                <i class="fas fa-plus-circle"></i>
                <span>Crear Nuevo Negocio</span>
            </button>
            <button class="menu-item" onclick="abrirModalConfig()">
                <i class="fas fa-cog"></i>
                <span>Administrar Negocios</span>
            </button>
            
            <!-- Botón de modo oscuro en el menú -->
            <button class="menu-item theme-menu-item" onclick="toggleTheme()">
                <i class="fas fa-moon" id="themeIcon"></i>
                <span id="themeText">Modo Oscuro</span>
            </button>
            
            <div class="menu-divider"></div>
            <button class="menu-item logout" onclick="cerrarSesion()">
                <i class="fas fa-sign-out-alt"></i>
                <span>Cerrar Sesión</span>
            </button>
        </div>
    </div>

    <!-- Overlay para el menú -->
    <div class="menu-overlay" id="menuOverlay" onclick="toggleMenu()"></div>

    <!-- Header principal -->
    <div class="main-header">
        <h1><i class="fas fa-calendar-check"></i> AgendaCitas</h1>
        <p>Encuentra y agenda citas fácilmente</p>
    </div>

    <div class="container">
        <!-- Business Grid -->
        <h2 class="section-title">Negocios disponibles</h2>
        <div id="businessGrid" class="business-grid">
            <div style="text-align: center; grid-column: 1/-1; padding: 50px;">
                <i class="fas fa-spinner fa-spin fa-3x"></i>
                <p style="margin-top: 20px;">Cargando negocios...</p>
            </div>
        </div>
    </div>

    <!-- Modal de Calendario de Citas -->
    <div id="calendarioModal" class="modal">
        <div class="modal-content modal-xl">
            <div class="modal-header">
                <h2><i class="fas fa-calendar-alt"></i> Mis Citas</h2>
                <button class="close-modal" onclick="cerrarCalendarioCitas()">&times;</button>
            </div>
            <div class="calendario-leyenda" style="padding: 0 20px 20px;">
                <span><span class="leyenda-color agendada"></span> Citas agendadas (como cliente)</span>
                <span><span class="leyenda-color recibida"></span> Citas recibidas (como dueño)</span>
            </div>
            <div id="calendarioCitasContainer" class="calendario-container">
                <div class="calendario-loading">
                    <i class="fas fa-spinner fa-spin"></i> Cargando calendario...
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Configuración -->
    <div id="configModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2><i class="fas fa-cog"></i> Administrar Negocios</h2>
                <button class="close-modal" onclick="cerrarModalConfig()">&times;</button>
            </div>
            <div class="business-list" id="businessList"></div>
            <button class="btn-add" onclick="abrirModalEdicion()">
                <i class="fas fa-plus"></i> Agregar Nuevo Negocio
            </button>
        </div>
    </div>

    <!-- Modal de Edición -->
    <div id="editModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2 id="editModalTitle"><i class="fas fa-edit"></i> Editar Negocio</h2>
                <button class="close-modal" onclick="cerrarModalEdicion()">&times;</button>
            </div>
            <form id="editForm">
                <input type="hidden" id="editId">
                <div class="form-group">
                    <label for="editCategory">Categoría:</label>
                    <select id="editCategory" class="form-control" required>
                        <option value="BARBERÍA">BARBERÍA</option>
                        <option value="OTRO">OTRO</option>
                        <option value="BANCO">BANCO</option>
                        <option value="CLÍNICA">CLÍNICA</option>
                        <option value="ESTÉTICA">ESTÉTICA</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="editName">Nombre del negocio:</label>
                    <input type="text" id="editName" class="form-control" required placeholder="Ej: Barbería El Peluquero">
                </div>
                <div class="form-group">
                    <label for="editLocation">Ubicación:</label>
                    <input type="text" id="editLocation" class="form-control" required placeholder="Dirección del negocio">
                </div>
                <div class="form-group">
                    <label for="editDescription">Descripción (opcional):</label>
                    <textarea id="editDescription" class="form-control" placeholder="Describe tu negocio..."></textarea>
                </div>
                <div class="form-group">
                    <label for="editTelefono">Teléfono:</label>
                    <input type="text" id="editTelefono" class="form-control" placeholder="Ej: 3231348004">
                </div>
                <div class="form-group">
                    <label for="editHorario">Horario:</label>
                    <input type="text" id="editHorario" class="form-control" placeholder="Ej: Lun-Vie 8:00am-6:00pm">
                </div>
                <div class="form-group">
                    <label for="editDuracion">Duración de cita (minutos):</label>
                    <input type="number" id="editDuracion" class="form-control" min="15" step="15" value="60" required>
                    <small>Mínimo 15 minutos</small>
                </div>
                <button type="submit" class="btn-save">
                    <i class="fas fa-save"></i> Guardar Cambios
                </button>
                <button type="button" class="btn-delete" id="deleteBtn" onclick="eliminarNegocioActual()">
                    <i class="fas fa-trash"></i> Eliminar Negocio
                </button>
            </form>
        </div>
    </div>

    <!-- Modal de Mis Negocios -->
    <div id="misNegociosModal" class="modal">
        <div class="modal-content modal-lg">
            <div class="modal-header">
                <h2><i class="fas fa-store"></i> Mis Negocios</h2>
                <button class="close-modal" onclick="cerrarMisNegocios()">&times;</button>
            </div>
            <div id="misNegociosList" class="business-list"></div>
            <button class="btn-add" onclick="cerrarMisNegocios(); abrirCrearNegocio();">
                <i class="fas fa-plus"></i> Crear Nuevo Negocio
            </button>
        </div>
    </div>

    <!-- Modal de Crear Negocio -->
    <div id="crearNegocioModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2><i class="fas fa-plus-circle"></i> Crear Nuevo Negocio</h2>
                <button class="close-modal" onclick="cerrarCrearNegocio()">&times;</button>
            </div>
            <form id="crearNegocioForm" enctype="multipart/form-data">
                <div class="form-group">
                    <label for="nuevoCategory">Categoría:</label>
                    <select id="nuevoCategory" name="categoria" class="form-control" required>
                        <option value="BARBERÍA">BARBERÍA</option>
                        <option value="OTRO">OTRO</option>
                        <option value="BANCO">BANCO</option>
                        <option value="CLÍNICA">CLÍNICA</option>
                        <option value="ESTÉTICA">ESTÉTICA</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label><i class="fas fa-image"></i> Imagen del negocio:</label>
                    <div class="image-upload-container" onclick="document.getElementById('nuevoImagen').click()">
                        <div class="image-preview" id="imagePreview">
                            <i class="fas fa-cloud-upload-alt"></i>
                            <p>Haz clic para seleccionar una imagen</p>
                        </div>
                        <input type="file" id="nuevoImagen" name="imagen" accept="image/*" class="image-upload-input">
                    </div>
                    <small style="color: var(--text-secondary); display: block; margin-top: 5px;">
                        <i class="fas fa-info-circle"></i> Formatos: JPG, PNG, GIF. Máx: 5MB
                    </small>
                </div>

                <div class="form-group">
                    <label for="nuevoName">Nombre del negocio:</label>
                    <input type="text" id="nuevoName" name="nombre" class="form-control" required placeholder="Ej: Barbería El Peluquero">
                </div>
                
                <div class="form-group">
                    <label for="nuevoLocation">Ubicación:</label>
                    <input type="text" id="nuevoLocation" name="ubicacion" class="form-control" required placeholder="Dirección completa">
                </div>
                
                <div class="form-group">
                    <label for="nuevoDescription">Descripción:</label>
                    <textarea id="nuevoDescription" name="descripcion" class="form-control" placeholder="Describe los servicios que ofreces..."></textarea>
                </div>
                
                <div class="form-group">
                    <label for="nuevoTelefono">Teléfono de contacto:</label>
                    <input type="text" id="nuevoTelefono" name="telefono" class="form-control" placeholder="Ej: +56 9 1234 5678">
                </div>
                
                <div class="form-group">
                    <label for="nuevoHorario">Horario de atención:</label>
                    <input type="text" id="nuevoHorario" name="horario" class="form-control" placeholder="Ej: Lun-Vie 9:00-18:00">
                </div>
                
                <div class="form-group">
                    <label for="nuevoDuracion">Duración de cita (minutos):</label>
                    <input type="number" id="nuevoDuracion" name="duracion_cita" class="form-control" min="15" step="15" value="60" required>
                    <small>Mínimo 15 minutos</small>
                </div>
                
                <button type="submit" class="btn-save">
                    <i class="fas fa-check-circle"></i> Crear Negocio
                </button>
            </form>
        </div>
    </div>

    <!-- Modal de Ver Negocio -->
    <div id="verNegocioModal" class="modal">
        <div class="modal-content modal-lg">
            <div class="modal-header">
                <h2><i class="fas fa-store"></i> Detalles del Negocio</h2>
                <button class="close-modal" onclick="cerrarVerNegocio()">&times;</button>
            </div>
            <div id="verNegocioContent" class="ver-negocio-content">
                <!-- El contenido se llenará con JavaScript -->
            </div>
        </div>
    </div>

    <!-- SOLO CARGAMOS app.js (notificaciones.js está eliminado) -->
    <script src="js/app.js"></script>
</body>
</html>