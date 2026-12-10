/* ==========================================================================
   chat.js — Mensajería entre comprador y vendedor (mensajes.html)
   --------------------------------------------------------------------------
   A la izquierda, la bandeja con todas las conversaciones (con búsqueda y
   filtro Comprando / Vendiendo). A la derecha, la conversación abierta,
   que se elige con la URL: mensajes.html?producto=<id>&comprador=<id>.
   ========================================================================== */

// Todos los mensajes se van a guardar en LocalStorage (clave sh_mensajes)

// Mensajes rápidos que se ofrecen al comprador cuando el chat está vacío.
const SUGERENCIAS = [
  "¡Hola! ¿Sigue disponible?",
  "¿Cuándo podría recogerlo?",
  "¿Aceptarías un precio menor?",
];

/* -- Fechas y horas -- */

// "14:05" con el formato de hora de España.
function formatearHora(fechaHora) {
  return new Date(fechaHora).toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Días de calendario entre una fecha y hoy (se ponen ambas a las 00:00
// para comparar solo el día, no la hora).
function diasDesde(fechaHora) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const dia = new Date(fechaHora);
  dia.setHours(0, 0, 0, 0);
  return Math.round((hoy - dia) / 86400000);
}

// Momento del último mensaje en la bandeja: hora si es de hoy, "Ayer",
// el día de la semana si es de esta semana, o la fecha si es más antiguo.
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

// Texto de los separadores dentro del chat: "Hoy", "Ayer" o "5 de diciembre de 2026".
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

// A partir de la URL decide qué conversación abrir y si el usuario puede verla.
// Devuelve null (ninguna abierta), { error } con el motivo, o los datos
// de la conversación. Si no viene ?comprador=, el comprador es el propio usuario.
function resolverConversacion(usuario) {
  const parametros = new URLSearchParams(window.location.search);
  const productoId = parametros.get("producto");
  if (!productoId) return null;

  if (usuario.rol === "administrador") {
    return { error: "El administrador no participa en conversaciones. " };
  }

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

// Mensajes de la conversación abierta, del más antiguo al más nuevo.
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

// La otra persona del chat: si yo compro es el vendedor, y al revés.
// Si su cuenta se eliminó, se muestra un usuario genérico.
function otroParticipante(conversacion, usuario) {
  const otroId =
    usuario.id === conversacion.compradorId
      ? conversacion.vendedorId
      : conversacion.compradorId;
  return obtenerUsuarioPorId(otroId) || { nombre: "Usuario", universidad: "" };
}

// URL que abre una conversación concreta.
function enlaceConversacion(productoId, compradorId) {
  return `mensajes.html?producto=${encodeURIComponent(productoId)}&comprador=${encodeURIComponent(compradorId)}`;
}

/* -- Bandeja -- */
// Elemento de la bandeja: miniatura del producto con el avatar de la otra
// persona, último mensaje, hora y número de mensajes sin leer.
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

// Búsqueda en la bandeja por nombre, título del producto o último mensaje.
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

// Burbujas del chat. Inserta un separador de fecha cada vez que cambia el día.
// Los mensajes propios muestran "Enviado" o "Leído".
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

// Cabecera del chat (persona con la que se habla) y resumen del producto.
function cabeceraConversacionHTML(conversacion, usuario, otro) {
  const rolDelOtro =
    usuario.id === conversacion.compradorId ? "Vendedor/a" : "Comprador/a";
  const subtitulo = [otro.universidad, rolDelOtro].filter(Boolean).join(" · ");
  const { producto } = conversacion;

  let resumenProducto = `<div class="conversacion__producto"><p>Este anuncio fue eliminado.</p></div>`;
  if (producto) {
    const estado = estadoVisible(producto);
    resumenProducto = `
      <div class="conversacion__producto">
        <img src="${escaparHTML(rutaImagen(producto.imagen))}" alt="" />
        <div class="conversacion__producto-datos">
          <strong>${escaparHTML(producto.titulo)}</strong>
          <span>
            <span class="conversacion__precio">${formatearPrecio(producto.precio)}</span>
            <span class="pastilla-estado pastilla-estado--${estado.clase}">${estado.texto}</span>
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

// Caja para escribir. Si el artículo ya no está disponible y no hay
// mensajes previos, se muestra un aviso en lugar del formulario.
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

/* -- Página -- */

// Solo se ejecuta en mensajes.html.
const usuarioChat = document.querySelector(".pagina-mensajes")
  ? montarLayout("mensajes")
  : null;

if (usuarioChat) {
  const el = {
    total: document.getElementById("total-conversaciones"),
    buscar: document.getElementById("buscar-conversacion"),
    filtros: document.getElementById("filtro-rol"),
    lista: document.getElementById("lista-conversaciones"),
    vacia: document.getElementById("bandeja-vacia"),
    vaciaTitulo: document.getElementById("bandeja-vacia-titulo"),
    vaciaTexto: document.getElementById("bandeja-vacia-texto"),
    vaciaBoton: document.getElementById("bandeja-vacia-boton"),
    conversacion: document.getElementById("conversacion"),
  };
  // Estado de la bandeja: texto buscado y filtro (todos / comprando / vendiendo).
  const estadoBandeja = { texto: "", rol: "todos" };
  const abierta = resolverConversacion(usuarioChat);

  //al abrir la conversación se marcan los mensajes como leído
  if (abierta && !abierta.error) {
    marcarConversacionLeida(
      abierta.productoId,
      abierta.compradorId,
      usuarioChat.id,
    );
    actualizarGloboMensajes(usuarioChat.id);
  }

  // Pinta la lista de conversaciones aplicando búsqueda y filtro.
  function renderizarBandeja() {
    const todas = obtenerConversacionesDeUsuario(usuarioChat.id);
    const visibles = todas.filter(
      (c) =>
        (estadoBandeja.rol === "todos" || c.rol === estadoBandeja.rol) &&
        coincideBusqueda(c, usuarioChat, estadoBandeja.texto),
    );

    el.total.textContent = `${todas.length} ${todas.length === 1 ? "conversación" : "conversaciones"}`;
    el.lista.innerHTML = visibles
      .map((c) => {
        const activa =
          abierta &&
          c.productoId === abierta.productoId &&
          c.compradorId === abierta.compradorId;
        return itemConversacionHTML(c, usuarioChat, activa);
      })
      .join("");

    // sin ninguna conversación no se muestra buscador ni filtro
    el.buscar.parentElement.hidden = todas.length === 0;
    el.filtros.hidden = todas.length === 0;
    el.vacia.hidden = visibles.length > 0;
    if (todas.length === 0) {
      el.vaciaTitulo.textContent = "Aún no tienes conversaciones";
      el.vaciaTexto.textContent =
        "Cuando escribas a un vendedor o alguien pregunte por tus anuncios, los chats aparecerán aquí.";
      el.vaciaBoton.hidden = false;
    } else {
      el.vaciaTitulo.textContent = "Sin coincidencias";
      el.vaciaTexto.textContent =
        "No hay conversaciones con ese filtro o búsqueda.";
      el.vaciaBoton.hidden = true;
    }

    el.filtros.querySelectorAll("[data-rol]").forEach((chip) => {
      chip.setAttribute(
        "aria-pressed",
        String(chip.dataset.rol === estadoBandeja.rol),
      );
    });
  }

  // Pinta la parte derecha. En móvil, la clase chat-abierto hace que se vea
  // el chat a pantalla completa en lugar de la bandeja.
  function renderizarConversacion() {
    document.body.classList.toggle("chat-abierto", Boolean(abierta));

    if (!abierta) {
      el.conversacion.innerHTML = `
        <div class="conversacion__nada">
          ${icono("chat")}
          <p>Elige una conversación para ver los mensajes.</p>
        </div>`;
      return;
    }

    if (abierta.error) {
      el.conversacion.innerHTML = `
        <div class="conversacion__nada">
          <p>${escaparHTML(abierta.error)}</p>
          <a class="boton boton--secundario" href="mensajes.html">Ir a mis mensajes</a>
        </div>`;
      return;
    }

    const mensajes = obtenerMensajesDe(abierta);
    const otro = otroParticipante(abierta, usuarioChat);
    document.title = `Chat con ${otro.nombre} | SecondHome`;

    el.conversacion.innerHTML = `
      ${cabeceraConversacionHTML(abierta, usuarioChat, otro)}
      <div class="conversacion__cuerpo" id="cuerpo-chat">
        <ol class="conversacion__mensajes" id="lista-mensajes"></ol>
        <p class="conversacion__seguridad">${icono("escudo")} El pago y la entrega se acuerdan en persona</p>
      </div>
      ${formularioHTML(abierta, mensajes, usuarioChat)}`;

    pintarMensajes();
    activarFormulario();
  }

  // Pinta solo la lista de mensajes (sin rehacer el formulario, para no
  // borrar lo que la persona está escribiendo).
  function pintarMensajes() {
    const mensajes = obtenerMensajesDe(abierta);
    const otro = otroParticipante(abierta, usuarioChat);
    const lista = document.getElementById("lista-mensajes");

    lista.innerHTML = mensajes.length
      ? mensajesHTML(mensajes, usuarioChat, otro)
      : `<li class="separador-fecha">Escribe tu primer mensaje a ${escaparHTML(otro.nombre)} sobre este anuncio.</li>`;

    // para que siempre se vea el último mensaje
    const cuerpo = document.getElementById("cuerpo-chat");
    cuerpo.scrollTop = cuerpo.scrollHeight;
  }

  // Envío de mensajes y botones de sugerencias.
  function activarFormulario() {
    const form = document.getElementById("form-mensaje");
    if (!form) return;
    const input = document.getElementById("texto-mensaje");

    form.addEventListener("submit", (evento) => {
      evento.preventDefault();
      const texto = input.value.trim();
      if (!texto) return;

      const enviado = agregarMensaje({
        productoId: abierta.productoId,
        compradorId: abierta.compradorId,
        vendedorId: abierta.vendedorId,
        emisorId: usuarioChat.id,
        texto,
        leido: false,
      });
      if (!enviado) {
        mostrarNotificacion(
          "No se pudo enviar. El almacenamiento del navegador está lleno.",
          "error",
        );
        return;
      }

      input.value = "";
      el.conversacion.querySelector(".conversacion__sugerencias")?.remove();
      pintarMensajes();
      renderizarBandeja();
      input.focus();
    });

    el.conversacion.querySelectorAll("[data-sugerencia]").forEach((chip) => {
      chip.addEventListener("click", () => {
        input.value = chip.dataset.sugerencia;
        input.focus();
      });
    });
  }

  // Búsqueda y filtro de la bandeja.
  el.buscar.addEventListener("input", () => {
    estadoBandeja.texto = el.buscar.value;
    renderizarBandeja();
  });
  el.filtros.addEventListener("click", (evento) => {
    const chip = evento.target.closest("[data-rol]");
    if (!chip) return;
    estadoBandeja.rol = chip.dataset.rol;
    renderizarBandeja();
  });

  // Fotos que no cargan (bandeja y resumen del producto): se cambian por el
  // placeholder. "error" no burbujea: se escucha en fase de captura (true).
  [el.lista, el.conversacion].forEach((zona) => {
    zona.addEventListener(
      "error",
      (evento) => {
        const imagen = evento.target;
        if (imagen.tagName === "IMG" && !imagen.dataset.respaldo) {
          imagen.dataset.respaldo = "1";
          imagen.src = "img/placeholder.svg";
        }
      },
      true,
    );
  });

  // Si otra pestaña envía un mensaje o cambia un anuncio, actualizamos la
  // bandeja y el chat abierto sin recargar (así no se pierde lo que se escribe).
  alCambiarDatos([CLAVES.mensajes, CLAVES.productos], () => {
    if (abierta && !abierta.error) {
      abierta.producto = obtenerProductoPorId(abierta.productoId);
      marcarConversacionLeida(
        abierta.productoId,
        abierta.compradorId,
        usuarioChat.id,
      );
      pintarMensajes();
    }
    renderizarBandeja();
  });

  renderizarBandeja();
  renderizarConversacion();
}
