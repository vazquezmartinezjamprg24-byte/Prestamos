/* ============================================================
   datos.mjs · Préstamos del laboratorio
   Actividad 11 · Guarda los préstamos en una base de datos SQLite.
   La base vive en datos/prestamos.sqlite, FUERA de public.
   ============================================================ */

// ===== SECCIÓN 1 · MÓDULOS =====
import { DatabaseSync } from 'node:sqlite';            // SQLite ya viene incluido en Node 24
import { mkdirSync } from 'node:fs';                   // crea carpetas
import path from 'node:path';                          // arma rutas de carpetas

// ===== SECCIÓN 2 · CONEXIÓN Y TABLA =====
// La carpeta datos está junto a servidor.mjs, NO dentro de public.
const CARPETA_DATOS = path.join(import.meta.dirname, 'datos');
mkdirSync(CARPETA_DATOS, { recursive: true });         // si ya existe, no pasa nada

// Abre la base (si el archivo no existe, SQLite lo crea vacío).
const db = new DatabaseSync(path.join(CARPETA_DATOS, 'prestamos.sqlite'));

// Crea la tabla UNA vez. Las restricciones protegen los datos aunque falle el código.
db.exec(`
    CREATE TABLE IF NOT EXISTS inventario (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        material TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(material) BETWEEN 2 AND 60),
        matricula TEXT NOT NULL DEFAULT '',
        categoria TEXT NOT NULL DEFAULT 'General' CHECK (length(categoria) BETWEEN 2 AND 40),
        cantidad INTEGER NOT NULL CHECK (cantidad >= 0),
        stock_minimo INTEGER NOT NULL DEFAULT 3 CHECK (stock_minimo >= 0),
        estado_equipo TEXT NOT NULL DEFAULT 'operativo',
        detalle_mantenimiento TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS prestamos (
        id       INTEGER PRIMARY KEY AUTOINCREMENT,
        material TEXT NOT NULL CHECK (length(material) BETWEEN 2 AND 60),
        alumno   TEXT NOT NULL CHECK (length(alumno) BETWEEN 2 AND 60),
        matricula TEXT NOT NULL DEFAULT '',
        estado   TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'devuelto')),
        dias_limite INTEGER NOT NULL DEFAULT 3,
        fecha_prestamo TEXT,
        fecha_limite TEXT,
        fecha_devolucion TEXT
    )
`);

// Migración automática para bases creadas con versiones anteriores.
const columnasInventario = db.prepare('PRAGMA table_info(inventario)').all().map(c => c.name);
if (!columnasInventario.includes('matricula')) db.exec("ALTER TABLE inventario ADD COLUMN matricula TEXT NOT NULL DEFAULT ''");
for (const [nombre, tipo] of [['stock_minimo','INTEGER NOT NULL DEFAULT 3'], ['estado_equipo',"TEXT NOT NULL DEFAULT 'operativo'"], ['detalle_mantenimiento',"TEXT NOT NULL DEFAULT ''"]]) {
    if (!columnasInventario.includes(nombre)) db.exec(`ALTER TABLE inventario ADD COLUMN ${nombre} ${tipo}`);
}
const columnasPrestamo = db.prepare('PRAGMA table_info(prestamos)').all().map(c => c.name);
for (const [nombre, tipo] of [['matricula',"TEXT NOT NULL DEFAULT ''"], ['dias_limite','INTEGER NOT NULL DEFAULT 3'], ['fecha_prestamo','TEXT'], ['fecha_limite','TEXT'], ['fecha_devolucion','TEXT']]) {
    if (!columnasPrestamo.includes(nombre)) db.exec(`ALTER TABLE prestamos ADD COLUMN ${nombre} ${tipo}`);
}

// Catálogo inicial con 100 artículos propios de un laboratorio de cómputo.
// Las cantidades son ilustrativas y deben ajustarse al inventario físico del CBTis No. 200.
const catalogoInicial = [
    ['Computadora de escritorio', 'Computadora', 20],
    ['Laptop', 'Computadora', 10],
    ['Mini PC', 'Computadora', 5],
    ['All-in-One', 'Computadora', 4],
    ['Chromebook', 'Computadora', 10],
    ['Servidor de torre', 'Computadora', 2],
    ['Monitor LED 19 pulgadas', 'Monitor', 12],
    ['Monitor LED 22 pulgadas', 'Monitor', 10],
    ['Monitor LED 24 pulgadas', 'Monitor', 8],
    ['Monitor LCD', 'Monitor', 6],
    ['Teclado USB', 'Periférico', 25],
    ['Teclado inalámbrico', 'Periférico', 10],
    ['Teclado mecánico', 'Periférico', 5],
    ['Mouse USB', 'Periférico', 30],
    ['Mouse inalámbrico', 'Periférico', 12],
    ['Mouse óptico', 'Periférico', 15],
    ['Mouse ergonómico', 'Periférico', 5],
    ['Mouse pad', 'Periférico', 25],
    ['Webcam USB', 'Periférico', 12],
    ['Lector de tarjetas USB', 'Periférico', 5],
    ['Audífonos con micrófono', 'Audio', 20],
    ['Audífonos USB', 'Audio', 10],
    ['Bocinas para computadora', 'Audio', 8],
    ['Micrófono USB', 'Audio', 6],
    ['Diadema Bluetooth', 'Audio', 5],
    ['Impresora láser', 'Impresión', 2],
    ['Impresora de inyección de tinta', 'Impresión', 2],
    ['Impresora multifuncional', 'Impresión', 2],
    ['Escáner de documentos', 'Impresión', 2],
    ['Proyector multimedia', 'Audiovisual', 3],
    ['Pantalla de proyección', 'Audiovisual', 2],
    ['Control remoto para proyector', 'Audiovisual', 3],
    ['Televisor Smart TV', 'Audiovisual', 1],
    ['Cámara web HD', 'Periférico', 8],
    ['Cámara digital', 'Audiovisual', 2],
    ['Switch de red 8 puertos', 'Redes', 5],
    ['Switch de red 16 puertos', 'Redes', 3],
    ['Switch de red 24 puertos', 'Redes', 2],
    ['Router inalámbrico', 'Redes', 5],
    ['Punto de acceso Wi-Fi', 'Redes', 5],
    ['Módem', 'Redes', 2],
    ['Repetidor Wi-Fi', 'Redes', 4],
    ['Tarjeta de red USB', 'Redes', 8],
    ['Adaptador USB a Ethernet', 'Redes', 10],
    ['Adaptador Wi-Fi USB', 'Redes', 10],
    ['Patch panel', 'Redes', 2],
    ['Cable UTP Cat 5e', 'Redes', 30],
    ['Cable UTP Cat 6', 'Redes', 30],
    ['Cable de red armado 1 m', 'Redes', 20],
    ['Cable de red armado 3 m', 'Redes', 20],
    ['Cable de red armado 5 m', 'Redes', 15],
    ['Conector RJ45', 'Redes', 100],
    ['Cable HDMI 1 m', 'Cable', 12],
    ['Cable HDMI 3 m', 'Cable', 10],
    ['Cable VGA', 'Cable', 8],
    ['Cable DisplayPort', 'Cable', 8],
    ['Cable USB-A a USB-B', 'Cable', 10],
    ['Cable USB-C', 'Cable', 15],
    ['Cable Lightning', 'Cable', 5],
    ['Cable de alimentación', 'Cable', 20],
    ['Extensión eléctrica', 'Energía', 12],
    ['Multicontacto', 'Energía', 12],
    ['Regulador de voltaje', 'Energía', 12],
    ['No-break UPS', 'Energía', 6],
    ['Supresor de picos', 'Energía', 8],
    ['Cargador para laptop', 'Energía', 8],
    ['Cargador USB-C para laptop', 'Energía', 5],
    ['Batería externa para laptop', 'Energía', 3],
    ['Base enfriadora para laptop', 'Accesorio', 8],
    ['Docking station USB-C', 'Accesorio', 4],
    ['Memoria USB 16 GB', 'Almacenamiento', 15],
    ['Memoria USB 32 GB', 'Almacenamiento', 12],
    ['Memoria USB 64 GB', 'Almacenamiento', 10],
    ['Memoria USB 128 GB', 'Almacenamiento', 6],
    ['Disco duro externo 1 TB', 'Almacenamiento', 5],
    ['Disco duro externo 2 TB', 'Almacenamiento', 3],
    ['Unidad SSD externa', 'Almacenamiento', 4],
    ['Tarjeta SD 32 GB', 'Almacenamiento', 8],
    ['Tarjeta microSD 64 GB', 'Almacenamiento', 8],
    ['Lector de DVD externo', 'Almacenamiento', 2],
    ['Disco duro interno SATA', 'Componente', 5],
    ['Unidad SSD SATA', 'Componente', 5],
    ['Unidad SSD NVMe', 'Componente', 4],
    ['Memoria RAM DDR4', 'Componente', 8],
    ['Memoria RAM DDR5', 'Componente', 4],
    ['Fuente de poder ATX', 'Componente', 4],
    ['Tarjeta madre', 'Componente', 2],
    ['Procesador', 'Componente', 2],
    ['Tarjeta gráfica', 'Componente', 2],
    ['Tarjeta de sonido', 'Componente', 2],
    ['Ventilador para gabinete', 'Componente', 8],
    ['Disipador para procesador', 'Componente', 4],
    ['Gabinete de computadora', 'Componente', 3],
    ['Batería CMOS', 'Componente', 10],
    ['Cable SATA', 'Componente', 10],
    ['Tóner para impresora', 'Consumible', 6],
    ['Cartucho de tinta', 'Consumible', 8],
    ['Papel para impresora', 'Consumible', 20],
    ['Etiquetas adhesivas para inventario', 'Consumible', 10],
    ['Silla para computadora', 'Mobiliario', 15],
];
const insertarInicial = db.prepare('INSERT OR IGNORE INTO inventario (material, categoria, cantidad) VALUES (?, ?, ?)');
// Inserta artículos faltantes también en instalaciones que ya tenían un catálogo anterior;
// INSERT OR IGNORE conserva las cantidades y los datos que el encargado ya registró.
for (const item of catalogoInicial) insertarInicial.run(...item);
// Retira del inventario los ejemplos anteriores que no corresponden a equipo/periféricos de cómputo.
// Los préstamos históricos se conservan en su tabla para no perder reportes anteriores.
db.prepare(`DELETE FROM inventario WHERE material IN (
  'Pinza ponchadora RJ45', 'Probador de cables de red', 'Pelacables', 'Guía pasacables',
  'Kit de desarmadores de precisión', 'Pulsera antiestática', 'Tapete antiestático',
  'Multímetro digital', 'Pinzas de punta', 'Pinzas de corte', 'Aire comprimido',
  'Brocha antiestática', 'Paño de microfibra', 'Alcohol isopropílico', 'Pasta térmica',
  'Etiquetadora', 'Pizarrón portátil'
)`).run();
// Asigna una matrícula de inventario institucional a los artículos antiguos o del catálogo inicial que aún no tengan una.
db.exec("UPDATE inventario SET matricula = 'CBT200-INV-' || printf('%03d', id) WHERE matricula = ''");

// ===== SECCIÓN 3 · CONSULTAS PREPARADAS =====
// Los signos ? son PARÁMETROS: SQLite pone ahí los datos de forma segura.
const consultaListar = db.prepare('SELECT id, material, alumno, matricula, estado, dias_limite, fecha_prestamo, fecha_limite, fecha_devolucion FROM prestamos ORDER BY id');
const consultaInsertar = db.prepare('INSERT INTO prestamos (material, alumno, matricula, dias_limite, fecha_prestamo, fecha_limite) VALUES (?, ?, ?, ?, ?, ?)');
const consultaPorId = db.prepare('SELECT id, material, alumno, matricula, estado, dias_limite, fecha_prestamo, fecha_limite, fecha_devolucion FROM prestamos WHERE id = ?');
// NUEVO (A12) · UPDATE: cambia el estado de UN préstamo (el del id).
const consultaCambiarEstado = db.prepare("UPDATE prestamos SET estado = ?, fecha_devolucion = CASE WHEN ? = 'devuelto' THEN date('now','localtime') ELSE NULL END WHERE id = ?");
const consultaEditar = db.prepare('UPDATE prestamos SET material = ?, alumno = ?, matricula = ? WHERE id = ?');
// NUEVO (A12) · DELETE: borra UN préstamo (el del id).
const consultaEliminar = db.prepare('DELETE FROM prestamos WHERE id = ?');

const consultaInventario = db.prepare(`
    SELECT i.id, i.material, i.matricula, i.categoria, i.cantidad,
           i.stock_minimo, i.estado_equipo, i.detalle_mantenimiento,
           COALESCE(p.prestados, 0) AS prestados,
           CASE WHEN i.estado_equipo = 'mantenimiento' THEN 0
                ELSE i.cantidad - COALESCE(p.prestados, 0) END AS disponibles
    FROM inventario i
    LEFT JOIN (
      SELECT material, COUNT(*) AS prestados FROM prestamos
      WHERE estado = 'pendiente' GROUP BY material
    ) p ON p.material = i.material
    ORDER BY i.material COLLATE NOCASE
`);
const consultaInventarioPorId = db.prepare('SELECT id, material, matricula, categoria, cantidad, stock_minimo, estado_equipo, detalle_mantenimiento FROM inventario WHERE id = ?');
const consultaAgregarInventario = db.prepare('INSERT INTO inventario (material, matricula, categoria, cantidad, stock_minimo) VALUES (?, ?, ?, ?, ?)');
const consultaEditarInventario = db.prepare('UPDATE inventario SET material = ?, matricula = ?, categoria = ?, cantidad = ?, stock_minimo = ?, estado_equipo = ?, detalle_mantenimiento = ? WHERE id = ?');
const consultaEliminarInventario = db.prepare('DELETE FROM inventario WHERE id = ?');
const consultaAsignarMatriculaInventario = db.prepare("UPDATE inventario SET matricula = 'CBT200-INV-' || printf('%03d', id) WHERE id = ? AND matricula = ''");
const consultaPrestamosPendientesMaterial = db.prepare("SELECT COUNT(*) AS total FROM prestamos WHERE material = ? AND estado = 'pendiente'");
const consultaRenombrarPrestamos = db.prepare('UPDATE prestamos SET material = ? WHERE material = ?');

// ===== SECCIÓN 4 · FUNCIONES QUE USA api.mjs =====
// Mismos nombres que en la Actividad 10: api.mjs no se entera del cambio.
export function listarPrestamos() {
    return consultaListar.all();                       // SELECT: regresa un arreglo de objetos
}

export function agregarPrestamo(material, alumno, matricula, diasLimite = 3) {
    const fecha = new Date();
    const fechaISO = fecha.toISOString().slice(0,10);
    const limite = new Date(fecha); limite.setDate(limite.getDate() + diasLimite);
    const resultado = consultaInsertar.run(material, alumno, matricula, diasLimite, fechaISO, limite.toISOString().slice(0,10));       // INSERT
    return consultaPorId.get(resultado.lastInsertRowid);            // el préstamo recién creado
}

// NUEVO (A12) · Cambia el estado y regresa el préstamo actualizado.
// Si ningún registro tiene ese id, regresa null (api.mjs responderá 404).
export function cambiarEstado(id, estado) {
    const resultado = consultaCambiarEstado.run(estado, estado, id);        // UPDATE
    if (resultado.changes === 0) {
        return null;                                                // no existe ese id
    }
    return consultaPorId.get(id);
}

// NUEVO (A12) · Elimina el préstamo. Regresa true si se borró y false si no existía.
export function eliminarPrestamo(id) {
    const resultado = consultaEliminar.run(id);                     // DELETE
    return resultado.changes === 1;
}


// MEJORA: actualiza el material y el alumno de un préstamo existente.
export function editarPrestamo(id, material, alumno, matricula) {
    const resultado = consultaEditar.run(material, alumno, matricula, id);
    if (resultado.changes === 0) return null;
    return consultaPorId.get(id);
}


// Inventario: artículos disponibles para préstamo.
export function listarInventario() { return consultaInventario.all(); }
export function agregarArticulo(material, categoria, cantidad, matricula = '', stockMinimo = 3) {
    const resultado = consultaAgregarInventario.run(material, matricula, categoria, cantidad, stockMinimo);
    if (!matricula) consultaAsignarMatriculaInventario.run(resultado.lastInsertRowid);
    return consultaInventarioPorId.get(resultado.lastInsertRowid);
}
export function editarArticulo(id, material, categoria, cantidad, matricula = '', stockMinimo = 3, estadoEquipo = 'operativo', detalleMantenimiento = '') {
    const articulo = consultaInventarioPorId.get(id);
    if (!articulo) return { error: 'no_existe' };
    const prestados = consultaPrestamosPendientesMaterial.get(articulo.material).total;
    if (cantidad < prestados) return { error: 'cantidad_menor_a_prestados', prestados };
    try {
        const resultado = consultaEditarInventario.run(material, matricula, categoria, cantidad, stockMinimo, estadoEquipo, detalleMantenimiento, id);
        if (resultado.changes === 0) return { error: 'no_existe' };
        if (articulo.material !== material) consultaRenombrarPrestamos.run(material, articulo.material);
        return { articulo: consultaInventarioPorId.get(id) };
    } catch { return { error: 'duplicado' }; }
}
export function eliminarArticulo(id) {
    const articulo = consultaInventarioPorId.get(id);
    if (!articulo) return { error: 'no_existe' };
    const prestados = consultaPrestamosPendientesMaterial.get(articulo.material).total;
    if (prestados > 0) return { error: 'en_prestamo', prestados };
    consultaEliminarInventario.run(id);
    return { eliminado: id };
}
export function disponibilidadArticulo(material) {
    return consultaInventario.all().find(item => item.material.toLocaleLowerCase('es') === material.toLocaleLowerCase('es')) ?? null;
}
