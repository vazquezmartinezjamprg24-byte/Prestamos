/* ============================================================
   api.mjs · Préstamos del laboratorio
   Actividad 10 · Reglas de la API: qué se puede pedir y qué datos se aceptan.
   servidor.mjs solo llama a este archivo cuando YA hay sesión.
   ============================================================ */

// ===== SECCIÓN 1 · MÓDULOS =====
// Las funciones que guardan y consultan los préstamos viven en datos.mjs.
import { listarPrestamos, agregarPrestamo, cambiarEstado, eliminarPrestamo, editarPrestamo, listarInventario, agregarArticulo, editarArticulo, eliminarArticulo, disponibilidadArticulo } from './datos.mjs';

// ===== SECCIÓN 2 · REGLAS =====
// RF02: material y alumno con 2 a 60 caracteres, sin contar los espacios externos.
const MINIMO = 2;
const MAXIMO = 60;
// NUEVO (A12) · RF04: los únicos estados permitidos (los mismos del CHECK de la tabla).
const ESTADOS = ['pendiente', 'devuelto'];

// ===== SECCIÓN 3 · FUNCIONES =====
// Responde con JSON: código de estado + el objeto convertido a texto.
// Regresa el código para que servidor.mjs lo escriba en la bitácora.
export function enviarJSON(respuesta, codigo, datos) {
    respuesta.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
    respuesta.end(JSON.stringify(datos));
    return codigo;
}

// Lee el cuerpo de la petición (lo que envió fetch) y lo convierte en objeto.
// Si el texto no es JSON válido, regresa un objeto vacío.
export async function leerJSON(peticion) {
    let texto = '';
    for await (const pedazo of peticion) {
        texto += pedazo;
    }
    try {
        return JSON.parse(texto) ?? {};
    } catch {
        return {};
    }
}

// Recorta los espacios. Si el valor no es texto (número, vacío…), regresa ''.
function limpiar(valor) {
    return typeof valor === 'string' ? valor.trim() : '';
}

// La MISMA regla que usa app.js, pero ahora la revisa el servidor (RNF02).
function textoValido(texto) {
    return texto.length >= MINIMO && texto.length <= MAXIMO;
}

// NUEVO (A12) · Lee el id de rutas como /api/prestamos/3.
// Regresa el número (3) o 0 si la ruta no trae un id válido.
function leerId(ruta) {
    const partes = ruta.split('/');                 // ['', 'api', 'prestamos', '3']
    if (partes.length !== 4 || partes[2] !== 'prestamos') {
        return 0;
    }
    const id = Number(partes[3]);                   // '3' (texto) → 3 (número)
    return Number.isInteger(id) && id > 0 ? id : 0;
}

// ===== SECCIÓN 4 · ATENDER LA API =====
// servidor.mjs llama a esta función con cada petición que empieza con /api/
export async function atenderApi(peticion, respuesta, ruta) {

    // INVENTARIO: consultar artículos y existencias.
    if (ruta === '/api/inventario' && peticion.method === 'GET') {
        return enviarJSON(respuesta, 200, { inventario: listarInventario() });
    }
    if (ruta === '/api/inventario' && peticion.method === 'POST') {
        const datos = await leerJSON(peticion);
        const material = limpiar(datos.material);
        const categoria = limpiar(datos.categoria) || 'General';
        const matricula = limpiar(datos.matricula);
        const cantidad = Number(datos.cantidad);
        const stockMinimo = Number(datos.stockMinimo ?? 3);
        if (!textoValido(material) || categoria.length < 2 || categoria.length > 40 || matricula.length > 30 || !Number.isInteger(cantidad) || cantidad < 0 || !Number.isInteger(stockMinimo) || stockMinimo < 0 || stockMinimo > 9999)
            return enviarJSON(respuesta, 400, { error: 'Revisa el artículo, la categoría, la cantidad y el mínimo de existencias.' });
        try { return enviarJSON(respuesta, 201, { articulo: agregarArticulo(material, categoria, cantidad, matricula, stockMinimo) }); }
        catch { return enviarJSON(respuesta, 409, { error: 'Ese artículo ya existe en el inventario.' }); }
    }
    const partesInventario = ruta.match(/^\/api\/inventario\/(\d+)$/);
    if (partesInventario && peticion.method === 'PATCH') {
        const datos = await leerJSON(peticion);
        const material = limpiar(datos.material), categoria = limpiar(datos.categoria);
        const matricula = limpiar(datos.matricula);
        const cantidad = Number(datos.cantidad);
        const stockMinimo = Number(datos.stockMinimo ?? 3);
        const estadoEquipo = limpiar(datos.estadoEquipo) || 'operativo';
        const detalleMantenimiento = limpiar(datos.detalleMantenimiento);
        if (!textoValido(material) || categoria.length < 2 || categoria.length > 40 || matricula.length > 30 || !Number.isInteger(cantidad) || cantidad < 0 || !Number.isInteger(stockMinimo) || stockMinimo < 0 || stockMinimo > 9999 || !['operativo','mantenimiento'].includes(estadoEquipo) || detalleMantenimiento.length > 200)
            return enviarJSON(respuesta, 400, { error: 'Revisa el artículo, la categoría, la cantidad, el mínimo y el estado del equipo.' });
        const r = editarArticulo(Number(partesInventario[1]), material, categoria, cantidad, matricula, stockMinimo, estadoEquipo, detalleMantenimiento);
        if (r.error === 'no_existe') return enviarJSON(respuesta, 404, { error: 'No existe ese artículo.' });
        if (r.error === 'cantidad_menor_a_prestados') return enviarJSON(respuesta, 400, { error: `No puedes indicar menos de ${r.prestados} unidades que están prestadas.` });
        if (r.error === 'duplicado') return enviarJSON(respuesta, 409, { error: 'Ya existe otro artículo con ese nombre.' });
        return enviarJSON(respuesta, 200, r);
    }
    if (partesInventario && peticion.method === 'DELETE') {
        const r = eliminarArticulo(Number(partesInventario[1]));
        if (r.error === 'no_existe') return enviarJSON(respuesta, 404, { error: 'No existe ese artículo.' });
        if (r.error === 'en_prestamo') return enviarJSON(respuesta, 400, { error: `No se puede eliminar: hay ${r.prestados} unidad(es) prestadas.` });
        return enviarJSON(respuesta, 200, r);
    }

    // --- 4.1 CONSULTAR: GET /api/prestamos (200) ---
    if (ruta === '/api/prestamos' && peticion.method === 'GET') {
        return enviarJSON(respuesta, 200, { prestamos: listarPrestamos() });
    }

    // --- 4.2 REGISTRAR: POST /api/prestamos ---
    if (ruta === '/api/prestamos' && peticion.method === 'POST') {
        const datos = await leerJSON(peticion);
        const material = limpiar(datos.material);
        const alumno = limpiar(datos.alumno);
        const matricula = limpiar(datos.matricula);
        const diasLimite = Number(datos.diasLimite ?? 3);

        // --- 4.3 VALIDAR en el servidor (400) ---
        if (!textoValido(material) || !textoValido(alumno) || matricula.length < 4 || matricula.length > 20 || !/^[a-zA-Z0-9-]+$/.test(matricula) || !Number.isInteger(diasLimite) || diasLimite < 1 || diasLimite > 30) {
            return enviarJSON(respuesta, 400, {
                error: 'Revisa los datos: nombre (2 a 60 caracteres), matrícula (4 a 20 letras/números/guiones) y plazo (1 a 30 días).'
            });
        }

        const articulo = disponibilidadArticulo(material);
        if (!articulo) return enviarJSON(respuesta, 400, { error: 'Primero registra este artículo en el inventario.' });
        if (articulo.disponibles < 1) return enviarJSON(respuesta, 400, { error: 'No hay unidades disponibles de este artículo.' });

        // --- 4.4 GUARDAR y confirmar (201) ---
        try {
            const prestamo = agregarPrestamo(material, alumno, matricula, diasLimite);
            return enviarJSON(respuesta, 201, { prestamo: prestamo });
        } catch {
            // Actividad 11: la base de datos también tiene reglas (CHECK) y puede rechazar el dato.
            return enviarJSON(respuesta, 400, { error: 'La base de datos rechazó el préstamo.' });
        }
    }

    // --- 4.6 ACTUALIZAR: PATCH /api/prestamos/3 (A12) ---
    const id = leerId(ruta);
    if (id > 0 && peticion.method === 'PATCH') {
        const datos = await leerJSON(peticion);

        // Si se reciben material y alumno, se edita la información del préstamo.
        if (Object.hasOwn(datos, 'material') || Object.hasOwn(datos, 'alumno') || Object.hasOwn(datos, 'matricula')) {
            const material = limpiar(datos.material);
            const alumno = limpiar(datos.alumno);
            const matricula = limpiar(datos.matricula);
            if (!textoValido(material) || !textoValido(alumno) || matricula.length < 4 || matricula.length > 20 || !/^[a-zA-Z0-9-]+$/.test(matricula)) {
                return enviarJSON(respuesta, 400, { error: 'Material y alumno válidos; matrícula de 4 a 20 letras, números o guiones.' });
            }
            const articuloDestino = disponibilidadArticulo(material);
            if (!articuloDestino) return enviarJSON(respuesta, 400, { error: 'El artículo nuevo debe existir en el inventario.' });
            if (articuloDestino.disponibles < 1) return enviarJSON(respuesta, 400, { error: 'No hay unidades disponibles de ese artículo para cambiar el préstamo.' });
            try {
                const actualizado = editarPrestamo(id, material, alumno, matricula);
                if (actualizado === null) return enviarJSON(respuesta, 404, { error: `No existe el préstamo ${id}.` });
                return enviarJSON(respuesta, 200, { prestamo: actualizado });
            } catch {
                return enviarJSON(respuesta, 400, { error: 'No se pudo actualizar el préstamo.' });
            }
        }

        // Validar el estado en el servidor (400)
        if (!ESTADOS.includes(datos.estado)) {
            return enviarJSON(respuesta, 400, { error: 'El estado debe ser pendiente o devuelto.' });
        }

        // Cambiar SOLO ese registro; si no existe → 404
        const prestamo = cambiarEstado(id, datos.estado);
        if (prestamo === null) {
            return enviarJSON(respuesta, 404, { error: `No existe el préstamo ${id}.` });
        }
        return enviarJSON(respuesta, 200, { prestamo: prestamo });
    }

    // --- 4.7 ELIMINAR: DELETE /api/prestamos/3 (A12) ---
    if (id > 0 && peticion.method === 'DELETE') {
        if (!eliminarPrestamo(id)) {
            return enviarJSON(respuesta, 404, { error: `No existe el préstamo ${id}.` });
        }
        return enviarJSON(respuesta, 200, { eliminado: id });
    }

    // --- 4.5 RUTA DESCONOCIDA (404) ---
    return enviarJSON(respuesta, 404, { error: 'Esa ruta de la API no existe.' });
}
