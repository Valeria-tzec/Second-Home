// Utilidades de interfaz compartidas: avisos, formato, iconos y la cabecera/navegación común

// ---------- Avisos emergentes (RF10) ----------
//funcion que busca o creo el contenedor donde se apilan los avisos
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

// Guarda un aviso para mostrarlo en la siguiente página (p. ej. "Anuncio publicado
// con éxito" justo antes de redirigir al catálogo). Se usa sessionStorage porque
// el aviso solo tiene que sobrevivir a una recarga.
function notificarAlCargar(mensaje, tipo = "exito") {
  try {
    sessionStorage.setItem("sh_aviso", JSON.stringify({ mensaje, tipo }));
  } catch {
    // si sessionStorage no está disponible simplemente no se muestra
  }
}

function mostrarNotificacionPendiente() {
  try {
    const aviso = JSON.parse(sessionStorage.getItem("sh_aviso"));
    sessionStorage.removeItem("sh_aviso");
    if (aviso) mostrarNotificacion(aviso.mensaje, aviso.tipo);
  } catch {
    // nada pendiente
  }
}

// ---------- Formato ----------
// Evita que un título o descripción escrito por un usuario se interprete como HTML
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

// "2026-12-20" -> "20/12/26" (formato de los mockups)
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

// Quita tildes y pasa a minúsculas para que "electronica" encuentre "Electrónica"
function normalizarTexto(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

// ---------- Iconos (SVG en línea, heredan el color del texto) ----------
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
  sinResultados:
    '<circle cx="10.5" cy="10.5" r="6.5" stroke="var(--azul)"/><path d="M15.5 15.5L21 21" stroke="var(--azul)"/><path d="M8.3 8.3l4.4 4.4M12.7 8.3l-4.4 4.4" stroke="var(--naranja)"/>',
};

function icono(nombre) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONOS[nombre]}</svg>`;
}

// Rellena los elementos del HTML marcados con data-icono="nombre"
function pintarIconos(raiz = document) {
  raiz.querySelectorAll("[data-icono]").forEach((elemento) => {
    elemento.innerHTML = icono(elemento.dataset.icono);
  });
}

// ---------- Cabecera y navegación común ----------
const PAGINAS = [
  { clave: "catalogo", href: "index.html", texto: "Catálogo", icono: "inicio" },
  { clave: "mis-anuncios", href: "mis-anuncios.html", texto: "Mis anuncios", icono: "etiqueta" },
  { clave: "publicar", href: "publicar.html", texto: "Publicar", icono: "mas" },
  { clave: "mensajes", href: "mensajes.html", texto: "Mensajes", icono: "chat" },
  { clave: "perfil", href: "perfil.html", texto: "Mi perfil", icono: "perfil" },
];

function marcarActual(clave, paginaActiva) {
  return clave === paginaActiva ? ' aria-current="page"' : "";
}

// Pinta la cabecera azul y la barra inferior en cualquier página con sesión.
// Uso: const usuario = montarLayout("catalogo");
function montarLayout(paginaActiva) {
  const usuario = requerirSesion();
  if (!usuario) return null;

  const esAdmin = usuario.rol === "administrador";
  const enlacesCabecera = PAGINAS.filter((p) =>
    ["catalogo", "mis-anuncios", "mensajes"].includes(p.clave),
  )
    .map(
      (p) =>
        `<a class="cabecera__enlace" href="${p.href}"${marcarActual(p.clave, paginaActiva)}>${p.texto}</a>`,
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
        ${esAdmin ? `<a class="cabecera__enlace" href="admin.html"${marcarActual("admin", paginaActiva)}>Administración</a>` : ""}
        <a class="boton boton--principal cabecera__publicar" href="publicar.html"${marcarActual("publicar", paginaActiva)}>
          ${icono("mas")} Publicar
        </a>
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
  navInferior.innerHTML = PAGINAS.map(
    (p) =>
      `<a href="${p.href}" aria-label="${p.texto}" title="${p.texto}"${marcarActual(p.clave, paginaActiva)}>${icono(p.icono)}</a>`,
  ).join("");

  document.body.prepend(cabecera);
  document.body.append(navInferior);
  document.body.classList.add("con-nav-inferior");

  pintarIconos();
  activarMenuUsuario(cabecera);
  mostrarNotificacionPendiente();
  return usuario;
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

  panel.querySelector("[data-cerrar-sesion]").addEventListener("click", cerrarSesionYSalir);
}
