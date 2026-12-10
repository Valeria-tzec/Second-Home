function mostrarNotificacion(mensaje, tipo = "exito") {
  let contenedor = document.getElementById("notificaciones");
  if (!contenedor) {
    contenedor = document.createElement("div");
    contenedor.id = "notificaciones";
    contenedor.setAttribute("aria-live", "polite");
    document.body.appendChild(contenedor);
  }

  const aviso = document.createElement("div");
  aviso.className = "notificacion " + tipo;
  aviso.textContent = mensaje;
  contenedor.appendChild(aviso);

  setTimeout(() => aviso.remove(), 3000);
}

function notificarAlCargar(mensaje, tipo = "exito") {
  try {
    sessionStorage.setItem("sh_aviso", JSON.stringify({ mensaje, tipo }));
  } catch (error) {
    console.warn("No se pudo guardar el aviso", error);
  }
}

function mostrarNotificacionPendiente() {
  try {
    const aviso = JSON.parse(sessionStorage.getItem("sh_aviso"));
    sessionStorage.removeItem("sh_aviso");
    if (aviso) mostrarNotificacion(aviso.mensaje, aviso.tipo);
  } catch (error) {
    console.warn("No se pudo leer el aviso pendiente", error);
  }
}

function escaparHTML(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatearPrecio(precio) {
  const numero = Number(precio);
  return numero > 0 ? "€" + numero.toFixed(2) : "Gratis";
}

function formatearFecha(fechaISO) {
  if (!fechaISO) return "";
  const [anio, mes, dia] = fechaISO.slice(0, 10).split("-");
  return `${Number(dia)}/${Number(mes)}/${anio.slice(2)}`;
}

function iniciales(nombre) {
  return String(nombre || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0].toUpperCase())
    .join("");
}

function normalizarTexto(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

const ICONOS = {
  inicio: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  etiqueta:
    '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  mas: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
  perfil:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.2 18.2a7 7 0 0 1 11.6 0"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  filtros:
    '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  ubicacion:
    '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  atras: '<path d="M15 18l-6-6 6-6"/>',
  enviar: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
  escudo: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/>',
  papelera:
    '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>',
  panel:
    '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  imagen:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-9 9"/>',
  sinResultados:
    '<circle cx="10.5" cy="10.5" r="6.5" stroke="var(--azul)"/><path d="M15.5 15.5L21 21" stroke="var(--azul)"/><path d="M8.3 8.3l4.4 4.4M12.7 8.3l-4.4 4.4" stroke="var(--naranja)"/>',
};

function icono(nombre) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONOS[nombre]}</svg>`;
}

function pintarIconos(raiz = document) {
  raiz.querySelectorAll("[data-icono]").forEach((elemento) => {
    elemento.innerHTML = icono(elemento.dataset.icono);
  });
}

const PAGINAS = [
  { clave: "catalogo", href: "index.html", texto: "Catálogo", icono: "inicio" },

  {
    clave: "mis-anuncios",
    href: "mis-anuncios.html",
    texto: "Mis anuncios",
    icono: "etiqueta",
  },
  { clave: "publicar", href: "publicar.html", texto: "Publicar", icono: "mas" },
  {
    clave: "mensajes",
    href: "mensajes.html",
    texto: "Mensajes",
    icono: "chat",
  },
  { clave: "perfil", href: "perfil.html", texto: "Mi perfil", icono: "perfil" },
];

// El administrador modera, no compra ni vende: su navegación solo tiene
// el panel, el catálogo y su perfil (mockup 09).
const PAGINAS_ADMIN = [
  {
    clave: "admin",
    href: "admin.html",
    texto: "Administración",
    icono: "panel",
  },
  PAGINAS[0],
  PAGINAS[4],
];

function marcarActual(clave, paginaActiva) {
  return clave === paginaActiva ? ' aria-current="page"' : "";
}

// Burbuja con el número de mensajes sin leer junto al enlace "Mensajes".
function globoMensajes(clave) {
  return clave === "mensajes"
    ? '<span class="globo" data-globo-mensajes hidden></span>'
    : "";
}

function actualizarGloboMensajes(usuarioId) {
  const total = contarMensajesNoLeidos(usuarioId);
  document.querySelectorAll("[data-globo-mensajes]").forEach((globo) => {
    globo.hidden = total === 0;
    globo.textContent = total > 9 ? "9+" : String(total);
    globo.setAttribute("aria-label", `${total} sin leer`);
  });
}

function montarLayout(paginaActiva) {
  const usuario = requerirSesion();
  if (!usuario) return null;

  const esAdmin = usuario.rol === "administrador";
  const paginas = esAdmin ? PAGINAS_ADMIN : PAGINAS;
  const enlacesCabecera = paginas
    .filter((p) =>
      ["admin", "catalogo", "mis-anuncios", "mensajes"].includes(p.clave),
    )
    .map(
      (p) =>
        `<a class="cabecera__enlace" href="${p.href}"${marcarActual(p.clave, paginaActiva)}>${p.texto}${globoMensajes(p.clave)}</a>`,
    )
    .join("");

  const otrosUsuarios = obtenerUsuarios()
    .filter((u) => u.id !== usuario.id)
    .map(
      (u) => `
      <button type="button" class="menu-usuario__opcion" data-cambiar-usuario="${escaparHTML(u.id)}">
        ${escaparHTML(u.nombre)} <small>· ${u.rol === "administrador" ? "Administrador" : "Estudiante"}</small>
      </button>`,
    )
    .join("");

  const cabecera = document.createElement("header");
  cabecera.className = "cabecera";
  cabecera.innerHTML = `
    <div class="cabecera__contenido">
      <a class="cabecera__marca" href="index.html">
        <img src="img/logo_fondoazul.png" alt="" width="40" height="40" />
        Second Home
      </a>
      <nav class="cabecera__nav" aria-label="Navegación principal">
        ${enlacesCabecera}
        ${
          esAdmin
            ? ""
            : `<a class="boton boton--principal cabecera__publicar" href="publicar.html"${marcarActual("publicar", paginaActiva)}>
          ${icono("mas")} Publicar
        </a>`
        }
      </nav>
      <div class="menu-usuario">
        <button type="button" class="avatar" aria-haspopup="true" aria-expanded="false"
          aria-controls="menu-usuario-panel" title="${escaparHTML(usuario.nombre)}">
          <span aria-hidden="true">${escaparHTML(iniciales(usuario.nombre))}</span>
          <span class="solo-lector">Menú de ${escaparHTML(usuario.nombre)}</span>
        </button>
        <div class="menu-usuario__panel" id="menu-usuario-panel" hidden>
          <div class="menu-usuario__quien">
            <strong>${escaparHTML(usuario.nombre)}</strong>
            <span>${escaparHTML(usuario.correo)}</span>
          </div>
          <a class="menu-usuario__opcion" href="perfil.html">Mi perfil</a>
          ${esAdmin ? '<a class="menu-usuario__opcion" href="admin.html">Panel de administración</a>' : ""}
          <p class="menu-usuario__titulo">Cambiar de usuario (demo)</p>
          ${otrosUsuarios}
          <button type="button" class="menu-usuario__opcion menu-usuario__opcion--salir" data-cerrar-sesion>
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>`;

  const navInferior = document.createElement("nav");
  navInferior.className = "nav-inferior";
  navInferior.setAttribute("aria-label", "Navegación principal");
  navInferior.innerHTML = paginas
    .map(
      (p) =>
        `<a href="${p.href}" aria-label="${p.texto}" title="${p.texto}"${marcarActual(p.clave, paginaActiva)}>${icono(p.icono)}${globoMensajes(p.clave)}</a>`,
    )
    .join("");

  document.body.prepend(cabecera);
  document.body.append(navInferior);
  document.body.classList.add("con-nav-inferior");

  pintarIconos();
  actualizarGloboMensajes(usuario.id);
  activarMenuUsuario(cabecera);
  mostrarNotificacionPendiente();
  vigilarOtrasPestanas(usuario);
  return usuario;
}

/* ---------- Sincronización entre pestañas ---------- */

// El evento "storage" se dispara cuando OTRA pestaña del mismo sitio
// cambia LocalStorage. Lo usamos para que la interfaz no muestre datos viejos.
function alCambiarDatos(claves, accion) {
  window.addEventListener("storage", (evento) => {
    // evento.key es null cuando la otra pestaña borró todo (localStorage.clear()).
    if (evento.key === null || claves.includes(evento.key)) accion(evento.key);
  });
}

function vigilarOtrasPestanas(usuario) {
  // Si en otra pestaña se cambió de usuario o se cerró sesión, esta página
  // se recarga; si no, seguiría actuando en nombre del usuario anterior.
  alCambiarDatos([CLAVES.sesion, CLAVES.usuarios], () => {
    if (obtenerUsuarioActivo()?.id !== usuario.id) window.location.reload();
  });
  alCambiarDatos([CLAVES.mensajes], () => actualizarGloboMensajes(usuario.id));
}

/* ---------- Diálogo de confirmación (mockup 05) ---------- */

// Devuelve una promesa: true si la persona confirma, false si cancela,
// pulsa Escape o hace clic fuera. Se usa con await:
//   if (await confirmar({ titulo: "¿Eliminar?", mensaje: "..." })) { ... }
function confirmar({
  titulo,
  mensaje,
  textoConfirmar = "Eliminar",
  textoCancelar = "Cancelar",
}) {
  return new Promise((resolver) => {
    const dialogo = document.createElement("dialog");
    dialogo.className = "dialogo";
    dialogo.setAttribute("aria-labelledby", "dialogo-titulo");
    dialogo.setAttribute("aria-describedby", "dialogo-mensaje");
    // El contenido va dentro de un div: así un clic en el fondo oscuro tiene
    // como destino el <dialog> y un clic dentro de la tarjeta, el div.
    dialogo.innerHTML = `
      <div class="dialogo__contenido">
        <div class="dialogo__icono" aria-hidden="true">${icono("papelera")}</div>
        <h2 id="dialogo-titulo" class="dialogo__titulo">${escaparHTML(titulo)}</h2>
        <p id="dialogo-mensaje" class="dialogo__mensaje">${escaparHTML(mensaje)}</p>
        <div class="dialogo__acciones">
          <button type="button" class="boton boton--secundario" data-respuesta="no">${escaparHTML(textoCancelar)}</button>
          <button type="button" class="boton boton--peligro" data-respuesta="si">${escaparHTML(textoConfirmar)}</button>
        </div>
      </div>`;

    dialogo.addEventListener("click", (evento) => {
      const boton = evento.target.closest("[data-respuesta]");
      if (boton) dialogo.close(boton.dataset.respuesta);
      else if (evento.target === dialogo) dialogo.close("no"); // clic en el fondo oscuro
    });
    dialogo.addEventListener("close", () => {
      resolver(dialogo.returnValue === "si");
      dialogo.remove();
    });

    document.body.append(dialogo);
    dialogo.showModal();
    // El foco empieza en "Cancelar" para que un Enter accidental no borre nada.
    dialogo.querySelector('[data-respuesta="no"]').focus();
  });
}

function activarMenuUsuario(cabecera) {
  const boton = cabecera.querySelector(".avatar");
  const panel = cabecera.querySelector(".menu-usuario__panel");

  const abrir = (abierto) => {
    panel.hidden = !abierto;
    boton.setAttribute("aria-expanded", String(abierto));
  };

  boton.addEventListener("click", () => abrir(panel.hidden));
  document.addEventListener("click", (evento) => {
    if (!evento.target.closest(".menu-usuario")) abrir(false);
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && !panel.hidden) {
      abrir(false);
      boton.focus();
    }
  });

  panel.querySelectorAll("[data-cambiar-usuario]").forEach((opcion) => {
    opcion.addEventListener("click", () => {
      cambiarUsuarioDemo(opcion.dataset.cambiarUsuario);
      const nuevo = obtenerUsuarioActivo();
      notificarAlCargar("Ahora estás como " + nuevo.nombre);
      window.location.reload();
    });
  });

  panel
    .querySelector("[data-cerrar-sesion]")
    .addEventListener("click", cerrarSesionYSalir);
}
