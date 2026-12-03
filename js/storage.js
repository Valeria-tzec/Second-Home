//Funciones para leer y guardar en LocalStorage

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

function generarId(prefijo) {
  return (
    prefijo +
    "_" +
    Date.now().toString(36) +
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

//usuarios
function obtenerUsuarios() {
  return leer(CLAVES.usuarios, []);
}
function guardarUsuarios(lista) {
  return guardar(CLAVES.usuarios, lista);
}

//productos
function obtenerProductos() {
  return leer(CLAVES.productos, []);
}
function guardarProductos(lista) {
  return guardar(CLAVES.productos, lista);
}

//mensajes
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

function eliminarProducto(id) {
  return guardarProductos(
    obtenerProductos().filter((producto) => producto.id !== id),
  );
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

// Caducidad
// Fecha de hoy en formato AAAA-MM-DD según la hora local (toISOString usa UTC
// y de madrugada en España devolvería el día anterior)
function fechaLocalISO(fecha = new Date()) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

// Un anuncio caduca el día siguiente a su fecha "disponibleHasta"
function estaCaducado(producto) {
  return Boolean(producto.disponibleHasta) && producto.disponibleHasta < fechaLocalISO();
}

// Días que faltan para que caduque (0 = caduca hoy). null si no tiene fecha
function diasParaCaducar(producto) {
  if (!producto.disponibleHasta) return null;
  const hoy = new Date(fechaLocalISO() + "T00:00:00");
  const limite = new Date(producto.disponibleHasta + "T00:00:00");
  return Math.round((limite - hoy) / 86400000);
}

const DIAS_SE_VAN_PRONTO = 7;

function seVaPronto(producto) {
  const dias = diasParaCaducar(producto);
  return producto.estado === "Disponible" && dias !== null && dias >= 0 && dias <= DIAS_SE_VAN_PRONTO;
}

// Baja automática: los anuncios caducados se ocultan del catálogo pero se
// conservan en LocalStorage para que el administrador pueda supervisarlos y
// el vendedor pueda renovar la fecha desde "Mis anuncios"
function obtenerProductosCatalogo() {
  return obtenerProductos().filter((producto) => !estaCaducado(producto));
}

function obtenerProductosCaducados() {
  return obtenerProductos().filter(estaCaducado);
}

// Mensajes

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

// Imágenes
function rutaImagen(imagen) {
  return imagen ? imagen : "img/placeholder.svg";
}

//login
function obtenerRecordado() {
  return leer(CLAVES.recordar, null);
}
function guardarRecordado(datos) {
  return guardar(CLAVES.recordar, datos);
}
function olvidarRecordado() {
  localStorage.removeItem(CLAVES.recordar);
}
