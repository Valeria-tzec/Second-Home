const CLAVES = {
  catalogos: "sh_catalogos",
  usuarios: "sh_usuarios",
  productos: "sh_productos",
  mensajes: "sh_mensajes",
  sesion: "sh_sesion",
  recordar: "sh_recordar",
  iniciado: "sh_iniciado",
};

function leer(clave, valorPorDefecto) {
  try {
    const texto = localStorage.getItem(clave);
    return texto === null ? valorPorDefecto : JSON.parse(texto);
  } catch (error) {
    console.error("Error leyendo", clave, error);
    return valorPorDefecto;
  }
}

function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch (error) {
    console.error("No se pudo guardar", clave, error);
    return false;
  }
}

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

function inicializarDatos() {
  if (leer(CLAVES.iniciado, false)) return;
  guardar(CLAVES.catalogos, CATALOGOS_SEMILLA);
  guardar(CLAVES.usuarios, USUARIOS_SEMILLA);
  guardar(CLAVES.productos, PRODUCTOS_SEMILLA);
  guardar(CLAVES.mensajes, MENSAJES_SEMILLA);

  guardar(CLAVES.iniciado, true);
}

function reiniciarDatos() {
  Object.values(CLAVES).forEach((c) => localStorage.removeItem(c));
  inicializarDatos();
}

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

function obtenerUsuarioPorId(id) {
  return obtenerUsuarios().find((u) => u.id === id);
}
function obtenerProductoPorId(id) {
  return obtenerProductos().find((p) => p.id === id);
}

function obtenerUsuarioActivo() {
  return obtenerUsuarioPorId(leer(CLAVES.sesion, null));
}
function establecerUsuarioActivo(id) {
  return guardar(CLAVES.sesion, id);
}
function cerrarSesion() {
  localStorage.removeItem(CLAVES.sesion);
}

function agregarProducto(producto) {
  const lista = obtenerProductos();
  producto.id = generarId("prod");
  producto.fechaCreacion = fechaLocalISO();
  producto.estado = "Disponible";
  lista.push(producto);
  return guardarProductos(lista) ? producto : null;
}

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

function fechaLocalISO(fecha = new Date()) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/* ---------- Caducidad ----------*/

// último día de cada cuatrimestre, se tomaron junio y diciembre
const FINES_DE_CUATRIMESTRE = ["06-30", "12-31"];

function finDeCuatrimestre(fechaISO = fechaLocalISO()) {
  const anio = fechaISO.slice(0, 4);
  const mesDia = fechaISO.slice(5);
  const fin = FINES_DE_CUATRIMESTRE.find((finMesDia) => mesDia <= finMesDia);
  return `${anio}-${fin}`;
}

function fechaDeBaja(producto) {
  const publicado =
    producto.fechaRenovacion || producto.fechaCreacion || fechaLocalISO();
  const fin = finDeCuatrimestre(publicado);
  if (!producto.disponibleHasta) return fin;
  return producto.disponibleHasta < fin ? producto.disponibleHasta : fin;
}

function bajaPorFinDeCuatrimestre(producto) {
  return fechaDeBaja(producto) !== producto.disponibleHasta;
}

function estaCaducado(producto) {
  return fechaDeBaja(producto) < fechaLocalISO();
}

function diasParaCaducar(producto) {
  const hoy = new Date(fechaLocalISO() + "T00:00:00");
  const limite = new Date(fechaDeBaja(producto) + "T00:00:00");
  return Math.round((limite - hoy) / 86400000);
}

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

function estadoVisible(producto) {
  if (producto.estado === "Vendido")
    return { clase: "vendido", texto: "Vendido" };
  if (estaCaducado(producto)) return { clase: "caducado", texto: "Caducado" };
  return { clase: "disponible", texto: "Disponible" };
}

function obtenerProductosCatalogo() {
  return obtenerProductos().filter((producto) => !estaCaducado(producto));
}

function obtenerProductosCaducados() {
  return obtenerProductos().filter(estaCaducado);
}

function obtenerConversacion(productoId, compradorId) {
  return obtenerMensajes()
    .filter(
      (mensaje) =>
        mensaje.productoId === productoId &&
        mensaje.compradorId === compradorId,
    )
    .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
}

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

function esMensajeNoLeido(mensaje, usuarioId) {
  return mensaje.emisorId !== usuarioId && mensaje.leido !== true;
}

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

function contarMensajesNoLeidos(usuarioId) {
  return obtenerMensajes().filter(
    (mensaje) =>
      (mensaje.compradorId === usuarioId || mensaje.vendedorId === usuarioId) &&
      esMensajeNoLeido(mensaje, usuarioId),
  ).length;
}

function rutaImagen(imagen) {
  return imagen ? imagen : "img/placeholder.svg";
}

function obtenerRecordado() {
  return leer(CLAVES.recordar, null);
}
function guardarRecordado(datos) {
  return guardar(CLAVES.recordar, datos);
}
function olvidarRecordado() {
  localStorage.removeItem(CLAVES.recordar);
}
