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

/* -- Bandeja -- */
function itemConversacionHTML(conversacion, usuario, activa) {
  const producto = obtenerProductoPorId(conversacion.productoId);
  const otro = otroParticipante(conversacion, usuario);
  const ultimo = conversacion.ultimo;
  const esMio = ultimo.emisorId === usuario.id;
  const titulo = producto ? producto.titulo : "Anuncio eliminado";
  const vendido = producto?.estado === "Vendido";

  return `
    <li>
      <a class="conversacion-item${conversacion.noLeidos ? " conversacion-item--nueva" : ""}"
        href="${enlaceConversacion(conversacion.productoId, conversacion.compradorId)}"
        ${activa ? 'aria-current="true"' : ""}>
        <span class="conversacion-item__miniatura">
          <img src="${escaparHTML(rutaImagen(producto?.imagen))}" alt="" loading="lazy" />
          <span class="conversacion-item__avatar" aria-hidden="true">${escaparHTML(iniciales(otro.nombre))}</span>
        </span>
        <span class="conversacion-item__cuerpo">
          <span class="conversacion-item__fila">
            <strong>${escaparHTML(otro.nombre)}</strong>
            <time datetime="${escaparHTML(ultimo.fechaHora)}">${formatearMomento(ultimo.fechaHora)}</time>
          </span>
          <span class="conversacion-item__producto">${escaparHTML(titulo)}</span>
          <span class="conversacion-item__fila">
            <span class="conversacion-item__ultimo">${esMio ? "Tú: " : ""}${escaparHTML(ultimo.texto)}</span>
            ${conversacion.noLeidos ? `<span class="globo">${conversacion.noLeidos}<span class="solo-lector"> sin leer</span></span>` : ""}
          </span>
          ${vendido ? '<span class="insignia insignia--gris">Vendido</span>' : ""}
        </span>
      </a>
    </li>`;
}

function coincideBusqueda(conversacion, usuario, texto) {
  if (!texto.trim()) return true;
  const producto = obtenerProductoPorId(conversacion.productoId);
  const contenido = normalizarTexto(
    [
      otroParticipante(conversacion, usuario).nombre,
      producto?.titulo,
      conversacion.ultimo.texto,
    ].join(" "),
  );
  return normalizarTexto(texto)
    .split(/\s+/)
    .filter(Boolean)
    .every((p) => contenido.includes(p));
}

/* -- Conversación abierta -- */

function mensajesHTML(mensajes, usuario, otro) {
  let diaAnterior = "";
  return mensajes
    .map((mensaje) => {
      let separador = "";
      const dia = formatearDia(mensaje.fechaHora);
      if (dia !== diaAnterior) {
        diaAnterior = dia;
        separador = `<li class="separador-fecha">${dia}</li>`;
      }
      const mio = mensaje.emisorId === usuario.id;
      const estado = mio ? (mensaje.leido ? " · Leído" : " · Enviado") : "";
      return `${separador}
        <li class="burbuja ${mio ? "burbuja--mia" : "burbuja--otra"}">
          <span class="solo-lector">${mio ? "Tú" : escaparHTML(otro.nombre)}:</span>
          <p>${escaparHTML(mensaje.texto)}</p>
          <span class="burbuja__hora">${formatearHora(mensaje.fechaHora)}${estado}</span>
        </li>`;
    })
    .join("");
}

function cabeceraConversacionHTML(conversacion, usuario, otro) {
  const rolDelOtro =
    usuario.id === conversacion.compradorId ? "Vendedor/a" : "Comprador/a";
  const subtitulo = [otro.universidad, rolDelOtro].filter(Boolean).join(" · ");
  const { producto } = conversacion;

  let resumenProducto = `<div class="conversacion__producto"><p>Este anuncio fue eliminado.</p></div>`;
  if (producto) {
    const vendido = producto.estado === "Vendido";
    const estado = vendido
      ? "Vendido"
      : estaCaducado(producto)
        ? "Caducado"
        : "Disponible";
    resumenProducto = `
      <div class="conversacion__producto">
        <img src="${escaparHTML(rutaImagen(producto.imagen))}" alt="" />
        <div class="conversacion__producto-datos">
          <strong>${escaparHTML(producto.titulo)}</strong>
          <span>
            <span class="conversacion__precio">${formatearPrecio(producto.precio)}</span>
            <span class="estado-mini estado-mini--${estado.toLowerCase()}">${estado}</span>
          </span>
        </div>
        <a href="producto.html?id=${encodeURIComponent(producto.id)}">Ver anuncio</a>
      </div>`;
  }

  return `
    <header class="conversacion__cabecera">
      <a class="conversacion__volver" href="mensajes.html" aria-label="Volver a mis mensajes">${icono("atras")}</a>
      <div class="conversacion__quien">
        <h2>${escaparHTML(otro.nombre)}</h2>
        <p>${escaparHTML(subtitulo)}</p>
      </div>
      <span class="conversacion__avatar" aria-hidden="true">${escaparHTML(iniciales(otro.nombre))}</span>
    </header>
    ${resumenProducto}`;
}

function formularioHTML(conversacion, mensajes, usuario) {
  if (!puedeEscribir(conversacion, mensajes)) {
    return '<p class="conversacion__bloqueado">Este artículo ya no está disponible, así que no se pueden iniciar chats nuevos.</p>';
  }
  const esComprador = usuario.id === conversacion.compradorId;
  const sugerencias =
    mensajes.length === 0 && esComprador
      ? `<div class="chips conversacion__sugerencias" aria-label="Mensajes sugeridos">
          ${SUGERENCIAS.map((s) => `<button type="button" class="chip" data-sugerencia="${escaparHTML(s)}">${escaparHTML(s)}</button>`).join("")}
        </div>`
      : "";
  return `
    ${sugerencias}
    <form id="form-mensaje" class="conversacion__form" autocomplete="off">
      <label for="texto-mensaje" class="solo-lector">Escribe un mensaje</label>
      <input id="texto-mensaje" type="text" maxlength="500" placeholder="Escribe un mensaje…" required />
      <button type="submit" class="conversacion__enviar" aria-label="Enviar mensaje">${icono("enviar")}</button>
    </form>`;
}
