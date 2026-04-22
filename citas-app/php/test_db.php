<?php
require_once 'config.php';

echo "<h2>Diagnóstico de conexión a Base de Datos</h2>";

// Probar conexión
$conn = conectarDB();

if ($conn) {
    echo "✅ Conexión exitosa a la base de datos<br>";
    
    // Verificar si la tabla usuarios existe
    $result = $conn->query("SHOW TABLES LIKE 'usuarios'");
    if ($result->num_rows > 0) {
        echo "✅ Tabla 'usuarios' existe<br>";
        
        // Contar usuarios
        $count = $conn->query("SELECT COUNT(*) as total FROM usuarios");
        $row = $count->fetch_assoc();
        echo "📊 Total de usuarios: " . $row['total'] . "<br>";
        
        // Mostrar estructura de la tabla
        echo "<h3>Estructura de tabla 'usuarios':</h3>";
        $columns = $conn->query("DESCRIBE usuarios");
        echo "<table border='1' cellpadding='5'>";
        echo "<tr><th>Campo</th><th>Tipo</th><th>Nulo</th><th>Llave</th></tr>";
        while ($col = $columns->fetch_assoc()) {
            echo "<tr>";
            echo "<td>" . $col['Field'] . "</td>";
            echo "<td>" . $col['Type'] . "</td>";
            echo "<td>" . $col['Null'] . "</td>";
            echo "<td>" . $col['Key'] . "</td>";
            echo "</tr>";
        }
        echo "</table>";
    } else {
        echo "❌ Tabla 'usuarios' NO existe<br>";
    }
    
    $conn->close();
} else {
    echo "❌ Error de conexión";
}
?>