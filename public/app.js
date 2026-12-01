/* ============================================================
   app.js · Préstamos del Laboratorio de Computación
   Conserva la comunicación con la API y agrega siete mejoras.
   ============================================================ */

// ===== REFERENCIAS A LA PÁGINA =====
const formulario = document.querySelector('#prestamo');
const mensaje = document.querySelector('#mensaje');
const lista = document.querySelector('#registros');
const total = document.querySelector('#total');
const formularioEntrar = document.querySelector('#entrar');
const avisoAcceso = document.querySelector('#aviso-acceso');
const botonSalir = document.querySelector('#salir');
const seccionAcceso = document.querySelector('#acceso');
const seccionCaptura = document.querySelector('#captura');
const seccionInventario = document.querySelector('#inventario');
const formularioArticulo = document.querySelector('#articulo');
const mensajeInventario = document.querySelector('#mensaje-inventario');
const filasInventario = document.querySelector('#filasInventario');
const buscarInventario = document.querySelector('#buscarInventario');
const materialPrestamo = document.querySelector('#materialPrestamo');
const invTipos = document.querySelector('#invTipos');
const invTotal = document.querySelector('#invTotal');
const invDisponibles = document.querySelector('#invDisponibles');
const avisosInventario = document.querySelector('#avisosInventario');
const seccionLista = document.querySelector('#lista');
const avisoLista = document.querySelector('#aviso-lista');
const buscar = document.querySelector('#buscar');

// NUEVAS MEJORAS
const filtroEstado = document.querySelector('#filtroEstado');
const ordenar = document.querySelector('#ordenar');
const botonLimpiar = document.querySelector('#limpiarBusqueda');
const botonTema = document.querySelector('#tema');
const statTotal = document.querySelector('#statTotal');
const statPendientes = document.querySelector('#statPendientes');
const statDevueltos = document.querySelector('#statDevueltos');
const botonImprimir = document.querySelector('#imprimir');
const botonExportarInventario = document.querySelector('#exportarInventario');
const botonExportarPrestamos = document.querySelector('#exportarPrestamos');

let prestamos = [];
let inventario = [];

function textoValido(texto) {
  return texto.length >= 2 && texto.length <= 60;
}

function avisar(texto, tipo, destino = mensaje) {
  destino.textContent = texto;
  destino.className = tipo;
}

// Muestra los préstamos aplicando búsqueda, filtro y orden.
function mostrarPrestamos() {
  lista.replaceChildren();
  const texto = buscar.value.trim().toLocaleLowerCase('es');
  const estadoSeleccionado = filtroEstado.value;

  const visibles = prestamos.filter((prestamo) => {
    const coincideTexto = prestamo.material.toLocaleLowerCase('es').includes(texto) ||
      prestamo.alumno.toLocaleLowerCase('es').includes(texto) ||
      (prestamo.matricula || '').toLocaleLowerCase('es').includes(texto);
    const coincideEstado = estadoSeleccionado === 'todos' || prestamo.estado === estadoSeleccionado;
    return coincideTexto && coincideEstado;
  });

  if (ordenar.value !== 'id') {
    visibles.sort((a, b) => a[ordenar.value].localeCompare(b[ordenar.value], 'es'));
  }

  for (const prestamo of visibles) {
    const fila = document.createElement('li');
    fila.className = `fila-prestamo ${prestamo.estado}`;

    const informacion = document.createElement('div');
    informacion.className = 'informacion-prestamo';
    const identificador = document.createElement('strong');
    identificador.textContent = `Préstamo #${prestamo.id}`;
    const material = document.createElement('span');
    material.textContent = `Equipo: ${prestamo.material}`;
    const alumno = document.createElement('span');
    alumno.textContent = `Alumno: ${prestamo.alumno} · Matrícula: ${prestamo.matricula || 'Sin matrícula'}`;
    const fechas = document.createElement('span');
    fechas.textContent = `Préstamo: ${prestamo.fecha_prestamo || '—'} · Entrega límite: ${prestamo.fecha_limite || '—'} · Plazo: ${prestamo.dias_limite || 3} días`;
    if (prestamo.estado === 'pendiente' && prestamo.fecha_limite && prestamo.fecha_limite < new Date().toISOString().slice(0,10)) {
      fechas.textContent += ' · ATRASADO'; fechas.classList.add('texto-atrasado');
    }
    if (prestamo.fecha_devolucion) { const dev = document.createElement('span'); dev.textContent = `Devuelto: ${prestamo.fecha_devolucion}`; informacion.append(identificador, material, alumno, fechas, dev); }
    else informacion.append(identificador, material, alumno, fechas);

    const estado = document.createElement('span');
    estado.className = `estado ${prestamo.estado}`;
    estado.textContent = prestamo.estado === 'pendiente' ? '● Pendiente' : '✓ Devuelto';

    const acciones = document.createElement('div');
    acciones.className = 'acciones';
    const botonEstado = document.createElement('button');
    botonEstado.type = 'button';
    botonEstado.className = 'btn btn-sm btn-primary';
    botonEstado.textContent = prestamo.estado === 'pendiente' ? 'Marcar devuelto' : 'Marcar pendiente';
    botonEstado.addEventListener('click', () => alternarEstado(prestamo));

    const botonEditar = document.createElement('button');
    botonEditar.type = 'button';
    botonEditar.className = 'btn btn-sm btn-outline-primary';
    botonEditar.textContent = 'Editar';
    botonEditar.addEventListener('click', () => editar(prestamo));

    const botonReporteAlumno = document.createElement('button');
    botonReporteAlumno.type = 'button';
    botonReporteAlumno.className = 'btn btn-sm btn-outline-success';
    botonReporteAlumno.textContent = 'Reporte del alumno';
    botonReporteAlumno.addEventListener('click', () => generarReporteAlumno(prestamo.alumno, prestamo.matricula));

    const botonEliminar = document.createElement('button');
    botonEliminar.type = 'button';
    botonEliminar.className = 'btn btn-sm btn-outline-danger';
    botonEliminar.textContent = 'Eliminar';
    botonEliminar.addEventListener('click', () => eliminar(prestamo));

    acciones.append(botonEstado, botonEditar, botonReporteAlumno, botonEliminar);
    fila.append(informacion, estado, acciones);
    lista.append(fila);
  }

  if (visibles.length === 0) {
    const vacio = document.createElement('li');
    vacio.className = 'vacio';
    vacio.textContent = prestamos.length === 0
      ? 'Todavía no hay préstamos registrados.'
      : 'No se encontraron préstamos con esos criterios.';
    lista.append(vacio);
  }

  const pendientes = prestamos.filter(p => p.estado === 'pendiente').length;
  const devueltos = prestamos.length - pendientes;
  statTotal.textContent = prestamos.length;
  statPendientes.textContent = pendientes;
  statDevueltos.textContent = devueltos;
  total.textContent = `Mostrando ${visibles.length} de ${prestamos.length} registros`;
}

async function pedir(metodo, ruta, datos) {
  const opciones = { method: metodo, headers: { 'Content-Type': 'application/json' } };
  if (datos !== undefined) opciones.body = JSON.stringify(datos);
  const respuesta = await fetch(ruta, opciones);
  const cuerpo = await respuesta.json();
  return { codigo: respuesta.status, cuerpo };
}

async function cargarPrestamos() {
  const resultado = await pedir('GET', '/api/prestamos');
  if (resultado.codigo === 401) {
    mostrarSesion(false);
    return;
  }
  prestamos = resultado.cuerpo.prestamos;
  mostrarPrestamos();
  await cargarInventario();
}

function mostrarSesion(activa) {
  seccionAcceso.hidden = activa;
  seccionCaptura.hidden = !activa;
  seccionLista.hidden = !activa;
  seccionInventario.hidden = !activa;
  botonSalir.hidden = !activa;
}

function sesionVencida(resultado) {
  if (resultado.codigo !== 401) return false;
  mostrarSesion(false);
  avisar('Tu sesión terminó. Vuelve a entrar.', 'error', avisoAcceso);
  return true;
}

async function alternarEstado(prestamo) {
  const nuevoEstado = prestamo.estado === 'pendiente' ? 'devuelto' : 'pendiente';
  const resultado = await pedir('PATCH', `/api/prestamos/${prestamo.id}`, { estado: nuevoEstado });
  if (sesionVencida(resultado)) return;
  if (resultado.codigo !== 200) {
    avisar(resultado.cuerpo.error, 'error', avisoLista);
    await cargarPrestamos();
    return;
  }
  avisar(`El préstamo #${prestamo.id} ahora está ${nuevoEstado}.`, 'ok', avisoLista);
  await cargarPrestamos();
}

async function editar(prestamo) {
  const material = prompt('Corrige el nombre del equipo o material:', prestamo.material);
  if (material === null) return;
  const alumno = prompt('Corrige el nombre del alumno:', prestamo.alumno);
  if (alumno === null) return;
  const matricula = prompt('Corrige la matrícula del alumno:', prestamo.matricula || '');
  if (matricula === null) return;
  const resultado = await pedir('PATCH', `/api/prestamos/${prestamo.id}`, {
    material: material.trim(), alumno: alumno.trim(), matricula: matricula.trim()
  });
  if (sesionVencida(resultado)) return;
  if (resultado.codigo !== 200) {
    avisar(resultado.cuerpo.error, 'error', avisoLista);
    return;
  }
  avisar(`Préstamo #${prestamo.id} actualizado correctamente.`, 'ok', avisoLista);
  await cargarPrestamos();
}

async function eliminar(prestamo) {
  const confirmado = confirm(`¿Eliminar el préstamo #${prestamo.id}: ${prestamo.material} · ${prestamo.alumno}?\nEsta acción no se puede deshacer.`);
  if (!confirmado) {
    avisar('El préstamo se conservó.', 'ok', avisoLista);
    return;
  }
  const resultado = await pedir('DELETE', `/api/prestamos/${prestamo.id}`);
  if (sesionVencida(resultado)) return;
  if (resultado.codigo !== 200) {
    avisar(resultado.cuerpo.error, 'error', avisoLista);
    await cargarPrestamos();
    return;
  }
  avisar(`Préstamo #${prestamo.id} eliminado.`, 'ok', avisoLista);
  await cargarPrestamos();
}

// ===== REGISTRAR PRÉSTAMO =====
formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const datos = new FormData(formulario);
  const material = String(datos.get('material')).trim();
  const alumno = String(datos.get('alumno')).trim();
  const matricula = String(datos.get('matricula')).trim();
  const diasLimite = Number(datos.get('diasLimite'));

  if (!textoValido(material) || !textoValido(alumno) || matricula.length < 4 || matricula.length > 20 || !/^[a-zA-Z0-9-]+$/.test(matricula) || !Number.isInteger(diasLimite) || diasLimite < 1 || diasLimite > 30) {
    avisar('Verifica el material, el nombre y la matrícula (4 a 20 letras, números o guiones).', 'error');
    return;
  }

  const resultado = await pedir('POST', '/api/prestamos', { material, alumno, matricula, diasLimite });
  if (resultado.codigo === 401) {
    mostrarSesion(false);
    avisar('Tu sesión terminó. Vuelve a entrar.', 'error', avisoAcceso);
    return;
  }
  if (resultado.codigo !== 201) {
    avisar(resultado.cuerpo.error, 'error');
    return;
  }

  await cargarPrestamos();
  formulario.reset();
  formulario.elements.material.focus();
  avisar(`Préstamo guardado: ${material} para ${alumno} (matrícula ${matricula}). Fecha límite: ${resultado.cuerpo.prestamo.fecha_limite}.`, 'ok');
});

// ===== INVENTARIO DEL LABORATORIO =====
function avisarInventario(texto, tipo = '') {
  mensajeInventario.textContent = texto;
  mensajeInventario.className = tipo;
}

async function cargarInventario() {
  const resultado = await pedir('GET', '/api/inventario');
  if (sesionVencida(resultado)) return;
  inventario = resultado.cuerpo.inventario || [];
  mostrarInventario();
}

function mostrarInventario() {
  filasInventario.replaceChildren();
  let unidades = 0, disponibles = 0;
  const textoBusqueda = (buscarInventario?.value || '').trim().toLocaleLowerCase('es');
  const inventarioVisible = inventario.filter(a =>
    [a.material, a.matricula, a.categoria].some(v => String(v || '').toLocaleLowerCase('es').includes(textoBusqueda))
  );
  for (const articulo of inventario) {
    unidades += articulo.cantidad;
    disponibles += articulo.disponibles;
  }
  for (const articulo of inventarioVisible) {
    const fila = document.createElement('tr');
    for (const valor of [articulo.material, articulo.matricula || 'Sin matrícula', articulo.categoria, articulo.cantidad, articulo.prestados, articulo.disponibles, articulo.stock_minimo]) {
      const celda = document.createElement('td');
      celda.textContent = valor;
      fila.append(celda);
    }
    const estadoCelda = document.createElement('td');
    const etiquetaEstado = document.createElement('span');
    etiquetaEstado.className = `etiqueta-equipo ${articulo.estado_equipo === 'mantenimiento' ? 'en-mantenimiento' : 'operativo'}`;
    etiquetaEstado.textContent = articulo.estado_equipo === 'mantenimiento' ? 'En mantenimiento' : 'Operativo';
    estadoCelda.append(etiquetaEstado);
    fila.append(estadoCelda);
    const acciones = document.createElement('td');
    acciones.className = 'acciones-tabla';
    const editarArticuloBtn = document.createElement('button');
    editarArticuloBtn.type = 'button';
    editarArticuloBtn.className = 'btn btn-sm btn-outline-primary';
    editarArticuloBtn.textContent = 'Editar';
    editarArticuloBtn.addEventListener('click', () => modificarArticulo(articulo));
    const eliminarArticuloBtn = document.createElement('button');
    eliminarArticuloBtn.type = 'button';
    eliminarArticuloBtn.className = 'btn btn-sm btn-outline-danger';
    eliminarArticuloBtn.textContent = 'Eliminar';
    eliminarArticuloBtn.addEventListener('click', () => borrarArticulo(articulo));
    const mantenimientoBtn = document.createElement('button');
    mantenimientoBtn.type = 'button';
    mantenimientoBtn.className = `btn btn-sm ${articulo.estado_equipo === 'mantenimiento' ? 'btn-success' : 'btn-outline-warning'}`;
    mantenimientoBtn.textContent = articulo.estado_equipo === 'mantenimiento' ? 'Marcar operativo' : 'Enviar a mantenimiento';
    mantenimientoBtn.addEventListener('click', () => cambiarEstadoEquipo(articulo));
    acciones.append(editarArticuloBtn, mantenimientoBtn, eliminarArticuloBtn);
    fila.append(acciones);
    filasInventario.append(fila);
  }
  if (inventario.length === 0) {
    const fila = document.createElement('tr');
    const celda = document.createElement('td');
    celda.colSpan = 9;
    celda.textContent = 'Todavía no hay artículos. Agrega el equipo que existe en el laboratorio.';
    fila.append(celda);
    filasInventario.append(fila);
  }
  if (inventario.length > 0 && inventarioVisible.length === 0) {
    const fila = document.createElement('tr');
    const celda = document.createElement('td');
    celda.colSpan = 9;
    celda.textContent = 'No hay artículos que coincidan con la búsqueda.';
    fila.append(celda);
    filasInventario.append(fila);
  }
  invTipos.textContent = inventario.length;
  invTotal.textContent = unidades;
  invDisponibles.textContent = disponibles;
  const bajos = inventario.filter(a => a.estado_equipo !== 'mantenimiento' && a.disponibles <= Number(a.stock_minimo ?? 3));
  const mantenimiento = inventario.filter(a => a.estado_equipo === 'mantenimiento');
  if (avisosInventario) {
    avisosInventario.replaceChildren();
    if (bajos.length || mantenimiento.length) {
      const titulo = document.createElement('strong'); titulo.textContent = 'Avisos del inventario'; avisosInventario.append(titulo);
      for (const a of bajos) { const linea = document.createElement('p'); linea.className = 'aviso-stock-bajo'; linea.textContent = `⚠ Stock bajo: ${a.material} · ${a.disponibles} disponible(s), mínimo configurado: ${a.stock_minimo}.`; avisosInventario.append(linea); }
      for (const a of mantenimiento) { const linea = document.createElement('p'); linea.className = 'aviso-mantenimiento'; linea.textContent = `🔧 En mantenimiento: ${a.material}${a.detalle_mantenimiento ? ' · ' + a.detalle_mantenimiento : ''}`; avisosInventario.append(linea); }
    } else { const ok = document.createElement('p'); ok.textContent = '✓ Sin alertas: existencias suficientes y ningún equipo en mantenimiento.'; avisosInventario.append(ok); }
  }
  const seleccionado = materialPrestamo.value;
  materialPrestamo.replaceChildren();
  const inicial = document.createElement('option');
  inicial.value = '';
  inicial.textContent = inventario.some(a => a.disponibles > 0) ? 'Selecciona un artículo' : 'No hay artículos disponibles';
  materialPrestamo.append(inicial);
  for (const articulo of inventario.filter(a => a.disponibles > 0)) {
    const opcion = document.createElement('option');
    opcion.value = articulo.material;
    opcion.textContent = `${articulo.material} · ${articulo.disponibles} disponible(s)`;
    materialPrestamo.append(opcion);
  }
  if ([...materialPrestamo.options].some(o => o.value === seleccionado)) materialPrestamo.value = seleccionado;
}

buscarInventario?.addEventListener('input', mostrarInventario);

formularioArticulo.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const datos = new FormData(formularioArticulo);
  const articulo = {
    material: String(datos.get('material')).trim(),
    categoria: String(datos.get('categoria')).trim(),
    matricula: String(datos.get('matricula') || '').trim(),
    cantidad: Number(datos.get('cantidad')),
    stockMinimo: Number(datos.get('stockMinimo') ?? 3)
  };
  const resultado = await pedir('POST', '/api/inventario', articulo);
  if (sesionVencida(resultado)) return;
  if (resultado.codigo !== 201) {
    avisarInventario(resultado.cuerpo.error || 'No se pudo agregar el artículo.', 'error');
    return;
  }
  formularioArticulo.reset();
  formularioArticulo.elements.cantidad.value = 1;
  formularioArticulo.elements.stockMinimo.value = 3;
  await cargarInventario();
  avisarInventario(`Artículo ${articulo.material} agregado al inventario.`, 'ok');
});

async function modificarArticulo(articulo) {
  const material = prompt('Nombre del artículo:', articulo.material);
  if (material === null) return;
  const categoria = prompt('Categoría:', articulo.categoria);
  if (categoria === null) return;
  const matricula = prompt('Matrícula / número de inventario:', articulo.matricula || '');
  if (matricula === null) return;
  const cantidadTexto = prompt('Cantidad total en el laboratorio:', String(articulo.cantidad));
  if (cantidadTexto === null) return;
  const minimoTexto = prompt('Alertar cuando las unidades disponibles sean iguales o menores a:', String(articulo.stock_minimo ?? 3));
  if (minimoTexto === null) return;
  const resultado = await pedir('PATCH', `/api/inventario/${articulo.id}`, {
    material: material.trim(), categoria: categoria.trim(), matricula: matricula.trim(), cantidad: Number(cantidadTexto),
    stockMinimo: Number(minimoTexto), estadoEquipo: articulo.estado_equipo || 'operativo', detalleMantenimiento: articulo.detalle_mantenimiento || ''
  });
  if (sesionVencida(resultado)) return;
  if (resultado.codigo !== 200) {
    avisarInventario(resultado.cuerpo.error, 'error');
    return;
  }
  await cargarInventario();
  avisarInventario('Artículo actualizado correctamente.', 'ok');
}

async function cambiarEstadoEquipo(articulo) {
  const nuevoEstado = articulo.estado_equipo === 'mantenimiento' ? 'operativo' : 'mantenimiento';
  let detalle = articulo.detalle_mantenimiento || '';
  if (nuevoEstado === 'mantenimiento') {
    detalle = prompt(`Describe la falla o motivo de mantenimiento de ${articulo.material}:`, detalle);
    if (detalle === null) return;
    detalle = detalle.trim();
    if (detalle.length < 3) { avisarInventario('Escribe una descripción breve del problema (mínimo 3 caracteres).', 'error'); return; }
  } else {
    detalle = '';
  }
  const resultado = await pedir('PATCH', `/api/inventario/${articulo.id}`, {
    material: articulo.material, categoria: articulo.categoria, matricula: articulo.matricula || '',
    cantidad: Number(articulo.cantidad), stockMinimo: Number(articulo.stock_minimo ?? 3),
    estadoEquipo: nuevoEstado, detalleMantenimiento: detalle
  });
  if (sesionVencida(resultado)) return;
  if (resultado.codigo !== 200) { avisarInventario(resultado.cuerpo.error || 'No se pudo cambiar el estado.', 'error'); return; }
  await cargarInventario();
  avisarInventario(nuevoEstado === 'mantenimiento' ? 'Equipo enviado a mantenimiento. Ya no aparecerá como disponible para préstamo.' : 'Equipo marcado como operativo y disponible para préstamo.', 'ok');
}

async function borrarArticulo(articulo) {
  if (!confirm(`¿Eliminar ${articulo.material} del inventario?`)) return;
  const resultado = await pedir('DELETE', `/api/inventario/${articulo.id}`);
  if (sesionVencida(resultado)) return;
  if (resultado.codigo !== 200) {
    avisarInventario(resultado.cuerpo.error, 'error');
    return;
  }
  await cargarInventario();
  avisarInventario('Artículo eliminado del inventario.', 'ok');
}

// ===== ACCESO DEL ENCARGADO =====
formularioEntrar.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const clave = new FormData(formularioEntrar).get('clave');
  const resultado = await pedir('POST', '/api/entrar', { clave });
  formularioEntrar.reset();
  if (resultado.codigo !== 200) {
    avisar(resultado.cuerpo.error, 'error', avisoAcceso);
    return;
  }
  avisar('', '', avisoAcceso);
  mostrarSesion(true);
  await cargarPrestamos();
});

botonSalir.addEventListener('click', async () => {
  await pedir('POST', '/api/salir');
  prestamos = [];
  buscar.value = '';
  filtroEstado.value = 'todos';
  ordenar.value = 'id';
  avisar('', '', avisoLista);
  mostrarPrestamos();
  avisar('Sesión cerrada.', 'ok', avisoAcceso);
  mostrarSesion(false);
});

// ===== HERRAMIENTAS DE CONSULTA =====
filtroEstado.addEventListener('change', mostrarPrestamos);
ordenar.addEventListener('change', mostrarPrestamos);
buscar.addEventListener('input', mostrarPrestamos);
botonLimpiar.addEventListener('click', () => {
  buscar.value = '';
  filtroEstado.value = 'todos';
  ordenar.value = 'id';
  mostrarPrestamos();
  buscar.focus();
});

// ===== REPORTE GENERAL Y REPORTE INDIVIDUAL POR ALUMNO =====
function escaparHTML(valor) {
  return String(valor ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function abrirReporte(titulo, contenido) {
  const ventana = window.open('', '_blank');
  if (!ventana) {
    avisar('Permite las ventanas emergentes para generar el reporte.', 'error', avisoLista);
    return;
  }
  ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">
    <title>${titulo}</title><style>
    body{font-family:Arial,sans-serif;color:#172033;margin:32px}
    h1,h2,p{text-align:center} table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #555;padding:8px;text-align:left;font-size:12px}
    th{background:#e8eef7}.firmas{display:flex;justify-content:space-around;margin-top:65px}
    .firma{border-top:1px solid #333;width:38%;text-align:center;padding-top:8px}
    .encabezado{margin-bottom:24px}
    @media print{button{display:none}}
    </style></head><body>${contenido}
    <p><button onclick="window.print()">Imprimir / Guardar como PDF</button></p></body></html>`);
  ventana.document.close();
}

botonImprimir.addEventListener('click', () => {
  if (prestamos.length === 0) {
    avisar('No hay préstamos para generar un reporte.', 'error', avisoLista);
    return;
  }
  const filas = prestamos.map(p => `<tr><td>${escaparHTML(p.id)}</td><td>${escaparHTML(p.alumno)}</td><td>${escaparHTML(p.matricula || 'Sin matrícula')}</td><td>${escaparHTML(p.material)}</td>
    <td>${escaparHTML(p.fecha_prestamo || '—')}</td><td>${escaparHTML(p.dias_limite || 3)}</td><td>${escaparHTML(p.fecha_limite || '—')}</td>
    <td>${escaparHTML(p.fecha_devolucion || 'Pendiente')}</td><td>${p.estado === 'pendiente' ? 'Pendiente' : 'Devuelto'}</td></tr>`).join('');
  abrirReporte('Reporte general de préstamos', `<div class="encabezado"><h1>CBTis No. 200 «Elvia Carrillo Puerto»</h1>
    <h2>Reporte general del Laboratorio de Computación</h2><p>Total de registros: ${prestamos.length}</p></div>
    <table><thead><tr><th>ID</th><th>Alumno</th><th>Matrícula</th><th>Material</th><th>Fecha préstamo</th><th>Días</th><th>Fecha límite</th><th>Devolución</th><th>Estado</th></tr></thead><tbody>${filas}</tbody></table>`);
});

function generarReporteAlumno(nombre, matricula = '') {
  const nombreSeguro = escaparHTML(nombre);
  const matriculaClave = matricula || (prestamos.find(p => p.alumno === nombre)?.matricula || '');
  const matriculaSegura = escaparHTML(matriculaClave || 'Sin matrícula');
  const registros = prestamos.filter(p => matriculaClave ? p.matricula === matriculaClave : p.alumno.trim().toLocaleLowerCase('es') === nombre.trim().toLocaleLowerCase('es'));
  if (!registros.length) return;
  const hoy = new Date().toISOString().slice(0, 10);
  const filas = registros.map(p => {
    const atrasado = p.estado === 'pendiente' && p.fecha_limite && p.fecha_limite < hoy;
    const estado = p.estado === 'devuelto' ? 'Devuelto' : (atrasado ? 'ATRASADO' : 'Pendiente');
    return `<tr><td>${escaparHTML(p.material)}</td><td>${escaparHTML(p.matricula || 'Sin matrícula')}</td><td>${escaparHTML(p.fecha_prestamo || '—')}</td>
      <td>${escaparHTML(p.dias_limite || 3)} días</td><td>${escaparHTML(p.fecha_limite || '—')}</td>
      <td>${escaparHTML(p.fecha_devolucion || 'Aún no devuelto')}</td><td>${estado}</td></tr>`;
  }).join('');
  const pendientes = registros.filter(p => p.estado === 'pendiente').length;
  const devueltos = registros.length - pendientes;
  const atrasados = registros.filter(p => p.estado === 'pendiente' && p.fecha_limite && p.fecha_limite < hoy).length;
  abrirReporte(`Reporte de ${nombreSeguro}`, `<div class="encabezado"><h1>CBTis No. 200 «Elvia Carrillo Puerto»</h1>
    <h2>Reporte individual de préstamo</h2><p><strong>Alumno(a):</strong> ${nombreSeguro}</p><p><strong>Matrícula:</strong> ${matriculaSegura}</p>
    <p><strong>Total de artículos:</strong> ${registros.length} · <strong>Pendientes:</strong> ${pendientes} · <strong>Atrasados:</strong> ${atrasados} · <strong>Devueltos:</strong> ${devueltos}</p><p>Reporte generado: ${hoy}</p></div>
    <table><thead><tr><th>Artículo entregado</th><th>Matrícula</th><th>Fecha de entrega</th><th>Plazo</th><th>Fecha límite</th><th>Fecha real de devolución</th><th>Estado</th></tr></thead><tbody>${filas}</tbody></table>
    <div class="firmas"><div class="firma">Firma del alumno(a)</div><div class="firma">Firma del encargado</div></div>`);
}


// Exportación compatible con Microsoft Excel: descarga un libro .xls que abre directamente en Excel.
function escaparExcel(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, caracter => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[caracter]));
}
function descargarExcel(nombreArchivo, titulo, encabezados, filas) {
  const encabezado = `<tr>${encabezados.map(x => `<th>${escaparExcel(x)}</th>`).join('')}</tr>`;
  const cuerpo = filas.map(fila => `<tr>${fila.map(x => `<td>${escaparExcel(x)}</td>`).join('')}</tr>`).join('');
  const libro = `<!doctype html><html><head><meta charset="utf-8"></head><body><h2>${escaparExcel(titulo)}</h2><table border="1"><thead>${encabezado}</thead><tbody>${cuerpo}</tbody></table></body></html>`;
  const blob = new Blob(['\ufeff', libro], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url; enlace.download = nombreArchivo; document.body.append(enlace); enlace.click(); enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
botonExportarInventario?.addEventListener('click', () => {
  if (!inventario.length) return avisarInventario('No hay artículos para exportar.', 'error');
  const filas = inventario.map(a => [a.id, a.material, a.matricula || 'Sin matrícula', a.categoria, a.cantidad, a.prestados, a.disponibles, a.stock_minimo, a.estado_equipo === 'mantenimiento' ? 'En mantenimiento' : 'Operativo', a.detalle_mantenimiento || '']);
  descargarExcel('CBTis200_inventario.xls', 'Inventario del Laboratorio de Cómputo · CBTis No. 200', ['ID','Artículo','Matrícula / No. inventario','Categoría','Existencia','Prestados','Disponibles','Mínimo de alerta','Estado del equipo','Detalle de mantenimiento'], filas);
  avisarInventario('Inventario descargado. Puedes abrir el archivo con Microsoft Excel.', 'ok');
});
botonExportarPrestamos?.addEventListener('click', () => {
  if (!prestamos.length) return avisar('No hay préstamos para exportar.', 'error', avisoLista);
  const filas = prestamos.map(p => [p.id, p.alumno, p.matricula || 'Sin matrícula', p.material, p.fecha_prestamo || '', p.dias_limite || 3, p.fecha_limite || '', p.fecha_devolucion || '', p.estado === 'pendiente' ? 'Pendiente' : 'Devuelto']);
  descargarExcel('CBTis200_prestamos.xls', 'Préstamos del Laboratorio de Cómputo · CBTis No. 200', ['ID','Alumno','Matrícula del alumno','Artículo','Fecha de préstamo','Días permitidos','Fecha límite','Fecha de devolución','Estado'], filas);
  avisar('Préstamos descargados. Puedes abrir el archivo con Microsoft Excel.', 'ok', avisoLista);
});

// ===== MEJORA: MODO OSCURO (PREFERENCIA VISUAL) =====
botonTema.addEventListener('click', () => {
  const oscuro = document.body.classList.toggle('oscuro');
  botonTema.textContent = oscuro ? '☀️ Modo claro' : '🌙 Modo oscuro';
});



// ===== INICIO =====
async function iniciar() {
  try {
    const resultado = await pedir('GET', '/api/sesion');
    mostrarSesion(resultado.cuerpo.activa);
    if (resultado.cuerpo.activa) await cargarPrestamos();
  } catch {
    avisar('No se pudo conectar con el servidor. Ejecuta iniciar.bat.', 'error', avisoAcceso);
  }
}

iniciar();
