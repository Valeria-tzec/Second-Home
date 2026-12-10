/* ==========================================================================
   storage.js — Capa de datos de SecondHome
   --------------------------------------------------------------------------
   Todo lo que la aplicación guarda (usuarios, productos, mensajes y sesión)
   vive en el LocalStorage del navegador. Este archivo es el ÚNICO que habla
   directamente con LocalStorage: las páginas llaman a estas funciones y así
   no repiten JSON.parse / JSON.stringify ni el manejo de errores.
   Se carga después de seedData.js (usa sus datos semilla) y antes que el
   resto de scripts.
   ========================================================================== */

// Nombres de las claves de LocalStorage. Todas llevan el prefijo "sh_"
// (SecondHome) para no chocar con datos de otras páginas del mismo dominio.
const CLAVES = {
  catalogos: "sh_catalogos",
  usuarios: "sh_usuarios",
  productos: "sh_productos",
  mensajes: "sh_mensajes",
  sesion: "sh_sesion",
  recordar: "sh_recordar",
  iniciado: "sh_iniciado",
};

// Lee una clave de LocalStorage y la convierte de texto JSON a objeto.
// Si no existe o el JSON está dañado, devuelve el valor por defecto
// en lugar de romper la página.
function leer(clave, valorPorDefecto) {
  try {
    const texto = localStorage.getItem(clave);
    return texto === null ? valorPorDefecto : JSON.parse(texto);
  } catch (error) {
    console.error("Error leyendo", clave, error);
    return valorPorDefecto;
  }
}

// Convierte el valor a texto JSON y lo guarda. Devuelve false si falla
// (por ejemplo, si el navegador se quedó sin espacio: ~5 MB por sitio).
function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch (error) {
    console.error("No se pudo guardar", clave, error);
    return false;
  }
}

// Genera identificadores únicos como "prod_lz3k9a01x7qp":
// prefijo + fecha actual en base 36 + contador + parte aleatoria.
// El contador evita repetidos si se crean dos ids en el mismo milisegundo.
let contadorIds = 0;
function generarId(prefijo) {
  contadorIds = (contadorIds + 1) % 1296;
  return (
    prefijo +
    "_" +
    Date.now().toString(36) +
    contadorIds.toString(36).padStart(2, "0") +
    Math.random().toString(36).slice(2, 6)
  );
}

// Carga los datos de ejemplo (seedData.js) SOLO la primera vez.
// La marca sh_iniciado indica que ya se cargaron, así no se pisan los
// anuncios o mensajes que el usuario haya creado después.
function inicializarDatos() {
  if (leer(CLAVES.iniciado, false)) return;
  guardar(CLAVES.catalogos, CATALOGOS_SEMILLA);
  guardar(CLAVES.usuarios, USUARIOS_SEMILLA);
  guardar(CLAVES.productos, PRODUCTOS_SEMILLA);
  guardar(CLAVES.mensajes, MENSAJES_SEMILLA);

  guardar(CLAVES.iniciado, true);
}

// Borra todas las claves de SecondHome y vuelve a cargar los datos semilla.
// La usa el botón "Restablecer datos" del panel de administración.
function reiniciarDatos() {
  Object.values(CLAVES).forEach((c) => localStorage.removeItem(c));
  inicializarDatos();
}

/* ---------- Lectura y escritura de cada colección ---------- */

// Catálogos fijos: zonas de Sevilla, categorías, etiquetas, estados, dominios.
function obtenerCatalogos() {
  return leer(CLAVES.catalogos, CATALOGOS_SEMILLA);
}

function obtenerUsuarios() {
  return leer(CLAVES.usuarios, []);
}
function guardarUsuarios(lista) {
  return guardar(CLAVES.usuarios, lista);
}

function obtenerProductos() {
  return leer(CLAVES.productos, []);
}
function guardarProductos(lista) {
  return guardar(CLAVES.productos, lista);
}

function obtenerMensajes() {
  return leer(CLAVES.mensajes, []);
}
function guardarMensajes(lista) {
  return guardar(CLAVES.mensajes, lista);
}

// Búsquedas de un solo elemento por su id (devuelven undefined si no existe).
function obtenerUsuarioPorId(id) {
  return obtenerUsuarios().find((u) => u.id === id);
}
function obtenerProductoPorId(id) {
  return obtenerProductos().find((p) => p.id === id);
}

/* ---------- Sesión ---------- */

// En sh_sesion solo se guarda el id del usuario que inició sesión;
// con ese id se obtienen sus datos completos.
function obtenerUsuarioActivo() {
  return obtenerUsuarioPorId(leer(CLAVES.sesion, null));
}
function establecerUsuarioActivo(id) {
  return guardar(CLAVES.sesion, id);
}
function cerrarSesion() {
  localStorage.removeItem(CLAVES.sesion);
}

/* ---------- Productos (CRUD) ---------- */

// Crea un anuncio nuevo: le asigna id, fecha de creación y estado inicial.
// Devuelve el producto creado o null si no se pudo guardar.
function agregarProducto(producto) {
  const lista = obtenerProductos();
  producto.id = generarId("prod");
  producto.fechaCreacion = fechaLocalISO();
  producto.estado = "Disponible";
  lista.push(producto);
  return guardarProductos(lista) ? producto : null;
}

// Mezcla los cambios con el producto existente usando el operador spread
// ({ ...original, ...cambios }): solo se sobrescriben los campos enviados.
function actualizarProducto(id, cambios) {
  const lista = obtenerProductos();
  const i = lista.findIndex((producto) => producto.id === id);
  if (i === -1) return false;
  lista[i] = { ...lista[i], ...cambios };
  return guardarProductos(lista);
}

//cuando se borra el anuncio también la conversación que apunta a él
function eliminarProducto(id) {
  const productosGuardados = guardarProductos(
    obtenerProductos().filter((producto) => producto.id !== id),
  );
  if (!productosGuardados) return false;
  return guardarMensajes(
    obtenerMensajes().filter((mensaje) => mensaje.productoId !== id),
  );
}

// Borra de golpe todos los anuncios caducados y sus mensajes.
// Devuelve cuántos se eliminaron (lo usa el panel de administración).
function eliminarProductosCaducados() {
  const caducados = obtenerProductosCaducados().map((producto) => producto.id);
  if (caducados.length === 0) return 0;
  guardarProductos(
    obtenerProductos().filter((producto) => !caducados.includes(producto.id)),
  );
  guardarMensajes(
    obtenerMensajes().filter(
      (mensaje) => !caducados.includes(mensaje.productoId),
    ),
  );
  return caducados.length;
}

// Elimina a un estudiante junto con sus anuncios y todas las conversaciones
// en las que participa. Por seguridad, un administrador no se puede borrar.
function eliminarUsuario(id) {
  const usuario = obtenerUsuarioPorId(id);
  if (!usuario || usuario.rol === "administrador") return false;

  const susProductos = obtenerProductos()
    .filter((producto) => producto.vendedorId === id)
    .map((producto) => producto.id);

  guardarMensajes(
    obtenerMensajes().filter(
      (mensaje) =>
        mensaje.compradorId !== id &&
        mensaje.vendedorId !== id &&
        !susProductos.includes(mensaje.productoId),
    ),
  );
  guardarProductos(
    obtenerProductos().filter((producto) => producto.vendedorId !== id),
  );
  return guardarUsuarios(obtenerUsuarios().filter((u) => u.id !== id));
}

// Cambia el estado (Disponible / Vendido) comprobando permisos:
// solo el dueño del anuncio o un administrador pueden hacerlo, y el estado
// nuevo tiene que existir en el catálogo de estados.
function cambiarEstadoProducto(productoId, nuevoEstado, usuarioId) {
  const producto = obtenerProductoPorId(productoId);

  const usuario = obtenerUsuarioPorId(usuarioId);

  if (!producto || !usuario) return false;

  const esDueno = producto.vendedorId === usuario.id;
  const esAdmin = usuario.rol === "administrador";
  if (!esDueno && !esAdmin) return false;

  if (!obtenerCatalogos().estados.includes(nuevoEstado)) return false;

  return actualizarProducto(productoId, {
    estado: nuevoEstado,
  });
}

// Devuelve la fecha en formato AAAA-MM-DD usando la hora LOCAL.
// (toISOString() usa UTC y de noche podría dar el día siguiente o anterior).
// Con este formato las fechas se pueden comparar como texto: "2026-01-05" < "2026-02-01".
function fechaLocalISO(fecha = new Date()) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/* ---------- Caducidad ----------*/

// último día de cada cuatrimestre, se tomaron junio y diciembre
const FINES_DE_CUATRIMESTRE = ["06-30", "12-31"];

// Devuelve el último día del cuatrimestre al que pertenece una fecha.
// Ej.: 2026-03-10 -> 2026-06-30 ; 2026-09-15 -> 2026-12-31.
function finDeCuatrimestre(fechaISO = fechaLocalISO()) {
  const anio = fechaISO.slice(0, 4);
  const mesDia = fechaISO.slice(5);
  const fin = FINES_DE_CUATRIMESTRE.find((finMesDia) => mesDia <= finMesDia);
  return `${anio}-${fin}`;
}

// Fecha en la que el anuncio deja de mostrarse: la que eligió el vendedor
// (disponibleHasta) o el fin de cuatrimestre, la que llegue primero.
// Si el anuncio se renovó, el cuatrimestre se calcula desde la renovación.
function fechaDeBaja(producto) {
  const publicado =
    producto.fechaRenovacion || producto.fechaCreacion || fechaLocalISO();
  const fin = finDeCuatrimestre(publicado);
  if (!producto.disponibleHasta) return fin;
  return producto.disponibleHasta < fin ? producto.disponibleHasta : fin;
}

// true si el anuncio caduca por el fin de cuatrimestre y no por la fecha del vendedor.
function bajaPorFinDeCuatrimestre(producto) {
  return fechaDeBaja(producto) !== producto.disponibleHasta;
}

// Un anuncio está caducado cuando su fecha de baja ya pasó (es anterior a hoy).
function estaCaducado(producto) {
  return fechaDeBaja(producto) < fechaLocalISO();
}

// Días que faltan para la fecha de baja (86 400 000 ms = 1 día).
function diasParaCaducar(producto) {
  const hoy = new Date(fechaLocalISO() + "T00:00:00");
  const limite = new Date(fechaDeBaja(producto) + "T00:00:00");
  return Math.round((limite - hoy) / 86400000);
}

// Un anuncio disponible que caduca en 7 días o menos se marca "Se van pronto".
const DIAS_SE_VAN_PRONTO = 7;

function seVaPronto(producto) {
  const dias = diasParaCaducar(producto);
  return (
    producto.estado === "Disponible" &&
    dias !== null &&
    dias >= 0 &&
    dias <= DIAS_SE_VAN_PRONTO
  );
}

// Estado que se muestra en pantalla. "Caducado" no se guarda en los datos:
// se calcula cada vez a partir de las fechas, así nunca queda desactualizado.
// Devuelve la clase CSS y el texto de la etiqueta.
function estadoVisible(producto) {
  if (producto.estado === "Vendido")
    return { clase: "vendido", texto: "Vendido" };
  if (estaCaducado(producto)) return { clase: "caducado", texto: "Caducado" };
  return { clase: "disponible", texto: "Disponible" };
}

// El catálogo público solo muestra los anuncios que no han caducado.
function obtenerProductosCatalogo() {
  return obtenerProductos().filter((producto) => !estaCaducado(producto));
}

function obtenerProductosCaducados() {
  return obtenerProductos().filter(estaCaducado);
}

/* ---------- Mensajes y conversaciones ---------- */

// Mensajes de una conversación ordenados del más antiguo al más nuevo.
function obtenerConversacion(productoId, compradorId) {
  return obtenerMensajes()
    .filter(
      (mensaje) =>
        mensaje.productoId === productoId &&
        mensaje.compradorId === compradorId,
    )
    .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
}

// Guarda un mensaje nuevo con id y fecha/hora completa (ISO, en UTC).
function agregarMensaje(mensaje) {
  const lista = obtenerMensajes();
  mensaje.id = generarId("msg");
  mensaje.fechaHora = new Date().toISOString();
  lista.push(mensaje);
  return guardarMensajes(lista) ? mensaje : null;
}

// Una conversación es el conjunto de mensajes entre UN comprador y el
// vendedor sobre UN producto. Por eso se identifica con productoId + compradorId.
function compararPorFecha(a, b) {
  return new Date(a.fechaHora) - new Date(b.fechaHora);
}

// Un mensaje está sin leer para un usuario si lo escribió la otra persona
// y todavía no se ha marcado como leído.
function esMensajeNoLeido(mensaje, usuarioId) {
  return mensaje.emisorId !== usuarioId && mensaje.leido !== true;
}

// Agrupa los mensajes del usuario en conversaciones usando un Map cuya clave
// es "productoId|compradorId". A cada conversación le añade su último
// mensaje, cuántos no ha leído y si el usuario está comprando o vendiendo.
// El resultado se ordena con la conversación más reciente primero.
function obtenerConversacionesDeUsuario(usuarioId) {
  const grupos = new Map();

  obtenerMensajes().forEach((mensaje) => {
    const participa =
      mensaje.compradorId === usuarioId || mensaje.vendedorId === usuarioId;
    if (!participa) return;

    const clave = mensaje.productoId + "|" + mensaje.compradorId;
    if (!grupos.has(clave)) {
      grupos.set(clave, {
        productoId: mensaje.productoId,
        compradorId: mensaje.compradorId,
        vendedorId: mensaje.vendedorId,
        mensajes: [],
      });
    }
    grupos.get(clave).mensajes.push(mensaje);
  });

  return [...grupos.values()]
    .map((conversacion) => {
      conversacion.mensajes.sort(compararPorFecha);
      conversacion.ultimo = conversacion.mensajes.at(-1);
      conversacion.noLeidos = conversacion.mensajes.filter((m) =>
        esMensajeNoLeido(m, usuarioId),
      ).length;
      conversacion.rol =
        conversacion.compradorId === usuarioId ? "comprando" : "vendiendo";
      return conversacion;
    })
    .sort((a, b) => compararPorFecha(b.ultimo, a.ultimo));
}

// Al abrir un chat, los mensajes recibidos pasan a leido: true.
// Solo se escribe en LocalStorage si realmente cambió algo.
function marcarConversacionLeida(productoId, compradorId, lectorId) {
  let huboCambios = false;
  const lista = obtenerMensajes().map((mensaje) => {
    const esDeEstaConversacion =
      mensaje.productoId === productoId && mensaje.compradorId === compradorId;
    if (esDeEstaConversacion && esMensajeNoLeido(mensaje, lectorId)) {
      huboCambios = true;
      return { ...mensaje, leido: true };
    }
    return mensaje;
  });
  if (huboCambios) guardarMensajes(lista);
}

// Total de mensajes sin leer del usuario (el número del globo en "Mensajes").
function contarMensajesNoLeidos(usuarioId) {
  return obtenerMensajes().filter(
    (mensaje) =>
      (mensaje.compradorId === usuarioId || mensaje.vendedorId === usuarioId) &&
      esMensajeNoLeido(mensaje, usuarioId),
  ).length;
}

/* ---------- Utilidades varias ---------- */

// La imagen de un producto puede ser una foto subida (texto base64),
// una URL de internet o estar vacía; si está vacía se usa el placeholder.
function rutaImagen(imagen) {
  return imagen ? imagen : "img/placeholder.svg";
}

// Datos de "Recordarme" en el login (nombre y correo para rellenar el formulario).
function obtenerRecordado() {
  return leer(CLAVES.recordar, null);
}
function guardarRecordado(datos) {
  return guardar(CLAVES.recordar, datos);
}
function olvidarRecordado() {
  localStorage.removeItem(CLAVES.recordar);
}
