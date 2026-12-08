// Todos los mensajes se van a guardar en LocalStorage (clave sh_mensajes)

const SUGERENCIAS = [
  "¡Hola! ¿Sigue disponible?",
  "¿Cuándo podría recogerlo?",
  "¿Aceptarías un precio menor?",
];

/* -- Fechas y horas -- */

function formatearHora(fechaHora) {
  return new Date(fechaHora).toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function diasDesde(fechaHora) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const dia = new Date(fechaHora);
  dia.setHours(0, 0, 0, 0);
  return Math.round((hoy - dia) / 86400000);
}

function formatearMomento(fechaHora) {
  const dias = diasDesde(fechaHora);
  if (dias === 0) return formatearHora(fechaHora);
  if (dias === 1) return "Ayer";
  if (dias < 7) {
    const nombre = new Date(fechaHora)
      .toLocaleDateString("es-ES", { weekday: "short" })
      .replace(".", "");
    return nombre.charAt(0).toUpperCase() + nombre.slice(1);
  }
  return formatearFecha(fechaLocalISO(new Date(fechaHora)));
}

function formatearDia(fechaHora) {
  const dias = diasDesde(fechaHora);
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Ayer";
  return new Date(fechaHora).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* -- Datos -- */

function resolverConversacion(usuario) {
  const parametros = new URLSearchParams(window.location.search);
  const productoId = parametros.get("producto");
  if (!productoId) return null;

  const compradorId = parametros.get("comprador") || usuario.id;
  const producto = obtenerProductoPorId(productoId);
  const existente = obtenerConversacionesDeUsuario(usuario.id).find(
    (c) => c.productoId === productoId && c.compradorId === compradorId,
  );

  const vendedorId = producto ? producto.vendedorId : existente?.vendedorId;

  if (!vendedorId) return { error: "Este anuncio ya no existe." };
  if (compradorId === vendedorId) {
    return {
      error:
        "Este es tu anuncio. Abre las conversaciones de tus compradores desde la bandeja.",
    };
  }
  if (usuario.id !== compradorId && usuario.id !== vendedorId) {
    return { error: "No tienes acceso a esta conversación." };
  }

  return { productoId, compradorId, vendedorId, producto };
}

function obtenerMensajesDe(conversacion) {
  return obtenerMensajes()
    .filter(
      (m) =>
        m.productoId === conversacion.productoId &&
        m.compradorId === conversacion.compradorId,
    )
    .sort(compararPorFecha);
}

//se puede empezar un chat solo si el artículo sigue disponible, si ya habían mensajes se puede seguir hablando
function puedeEscribir(conversacion, mensajes) {
  const { producto } = conversacion;
  if (!producto) return false;
  const disponible =
    producto.estado === "Disponible" && !estaCaducado(producto);
  return disponible || mensajes.length > 0;
}

function otroParticipante(conversacion, usuario) {
  const otroId =
    usuario.id === conversacion.compradorId
      ? conversacion.vendedorId
      : conversacion.compradorId;
  return obtenerUsuarioPorId(otroId) || { nombre: "Usuario", universidad: "" };
}

function enlaceConversacion(productoId, compradorId) {
  return `mensajes.html?producto=${encodeURIComponent(productoId)}&comprador=${encodeURIComponent(compradorId)}`;
}
