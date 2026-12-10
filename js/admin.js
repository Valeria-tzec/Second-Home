/* ==========================================================================
   admin.js — Panel de administración (admin.html)
   --------------------------------------------------------------------------
   Solo para el rol administrador. Muestra un resumen (anuncios activos,
   caducados y usuarios) y permite moderar: eliminar anuncios, dar de baja
   los caducados, eliminar usuarios, entrar como otro usuario y
   restablecer los datos de demostración.
   ========================================================================== */

/* -- Datos -- */
// Igual que estadoVisible(), pero a los caducados les añade la fecha.
function estadoParaAdmin(producto) {
  const estado = estadoVisible(producto);
  if (estado.clase === "caducado") {
    //igual ve cuando caducó
    estado.texto += " " + formatearFecha(fechaDeBaja(producto));
  }
  return estado;
}

// Números de las tarjetas de resumen del panel.
function contarResumen() {
  const productos = obtenerProductos();
  return {
    activos: productos.filter(
      (p) => p.estado === "Disponible" && !estaCaducado(p),
    ).length,
    caducados: productos.filter(estaCaducado).length,
    usuarios: obtenerUsuarios().length,
  };
}

// Búsqueda flexible: ...campos (parámetro rest) recibe cualquier número de
// textos; todas las palabras buscadas deben aparecer en alguno de ellos.
function coincide(textoBuscado, ...campos) {
  const contenido = normalizarTexto(campos.filter(Boolean).join(" "));
  return normalizarTexto(textoBuscado)
    .split(/\s+/)
    .filter(Boolean)
    .every((palabra) => contenido.includes(palabra));
}

// Anuncios de la pestaña elegida ("todos" o "caducados") filtrados por la búsqueda.
function productosVisibles(vista, texto) {
  let lista = obtenerProductos();
  if (vista === "caducados") {
    // Los que caducaron hace más tiempo, primero.
    lista = lista
      .filter(estaCaducado)
      .sort((a, b) => fechaDeBaja(a).localeCompare(fechaDeBaja(b)));
  } else {
    lista = lista.sort((a, b) =>
      (b.fechaCreacion || "").localeCompare(a.fechaCreacion || ""),
    );
  }
  return lista.filter((producto) => {
    const vendedor = obtenerUsuarioPorId(producto.vendedorId);
    return coincide(
      texto,
      producto.titulo,
      producto.zona,
      producto.categoria,
      vendedor?.nombre,
    );
  });
}

// Usuarios filtrados por la búsqueda; el administrador siempre aparece primero.
function usuariosVisibles(texto) {
  return obtenerUsuarios()
    .filter((u) => coincide(texto, u.nombre, u.correo, u.universidad))
    .sort((a, b) =>
      a.rol === "administrador" ? -1 : b.rol === "administrador" ? 1 : 0,
    );
}

/* -- HTML -- */
// Fila de un anuncio: foto, título (enlace al detalle), vendedor, estado
// y botón de eliminar.
function filaProductoHTML(producto) {
  const vendedor = obtenerUsuarioPorId(producto.vendedorId);

  const estado = estadoParaAdmin(producto);
  // El admin ve por qué se dio de baja: fecha del vendedor o fin de cuatrimestre.
  const motivo = bajaPorFinDeCuatrimestre(producto)
    ? "fin de cuatrimestre"
    : "fecha límite del vendedor";
  const nota =
    estado.clase === "caducado"
      ? `<span class="fila-admin__nota">Baja automática por ${motivo}: ya no aparece en el catálogo</span>`
      : "";

  return `
    <li class="fila-admin">
      <img class="fila-admin__foto" src="${escaparHTML(rutaImagen(producto.imagen))}" alt="" loading="lazy" />
      <div class="fila-admin__info">
        <a class="fila-admin__titulo" href="producto.html?id=${encodeURIComponent(producto.id)}">
          ${escaparHTML(producto.titulo)}
        </a>
        <span class="fila-admin__sub">
          ${escaparHTML(vendedor ? vendedor.nombre : "Usuario eliminado")} · ${escaparHTML(producto.zona)}
        </span>
        <span><span class="pastilla-estado pastilla-estado--${estado.clase}">${escaparHTML(estado.texto)}</span></span>
        ${nota}
      </div>
      <button type="button" class="boton-icono boton-icono--peligro"
        data-eliminar-producto="${escaparHTML(producto.id)}"
        aria-label="Eliminar «${escaparHTML(producto.titulo)}»" title="Eliminar anuncio">
        ${icono("papelera")}
      </button>
    </li>`;
}

// Fila de un usuario con su actividad. En la fila del propio administrador
// no hay botones (no se puede eliminar a sí mismo).
function filaUsuarioHTML(usuario, admin) {
  const anuncios = obtenerProductos().filter(
    (p) => p.vendedorId === usuario.id,
  ).length;
  const esAdmin = usuario.rol === "administrador";
  const detalles = [usuario.correo, usuario.universidad]
    .filter(Boolean)
    .join(" · ");
  const chats = obtenerConversacionesDeUsuario(usuario.id).length;
  const actividad = esAdmin
    ? "Cuenta de administración"
    : `${anuncios} ${anuncios === 1 ? "anuncio" : "anuncios"} · ${chats} ${chats === 1 ? "conversación" : "conversaciones"}`;

  const botones =
    usuario.id === admin.id
      ? '<span class="fila-admin__tu">Tú</span>'
      : `
      <button type="button" class="boton boton--secundario boton--chico" data-entrar-como="${escaparHTML(usuario.id)}">
        Entrar como
      </button>
      <button type="button" class="boton-icono boton-icono--peligro"
        data-eliminar-usuario="${escaparHTML(usuario.id)}"
        aria-label="Eliminar a ${escaparHTML(usuario.nombre)}" title="Eliminar usuario">
        ${icono("papelera")}
      </button>`;

  return `
    <li class="fila-admin">
      <span class="fila-admin__avatar${esAdmin ? " fila-admin__avatar--admin" : ""}" aria-hidden="true">
        ${escaparHTML(iniciales(usuario.nombre))}
      </span>
      <div class="fila-admin__info">
        <strong class="fila-admin__titulo">${escaparHTML(usuario.nombre)}</strong>
        <span class="fila-admin__sub">${escaparHTML(detalles)}</span>
        <span class="fila-admin__nota">${escaparHTML(actividad)}</span>
      </div>
      <div class="fila-admin__botones">${botones}</div>
    </li>`;
}

/* -- Página */
const usuarioAdmin = document.querySelector(".pagina-admin")
  ? montarLayout("admin")
  : null;

if (usuarioAdmin && usuarioAdmin.rol !== "administrador") {
  // Un estudiante que escriba admin.html en la barra de direcciones no entra.
  notificarAlCargar("Solo el administrador puede ver el panel", "error");
  window.location.replace("index.html");
} else if (usuarioAdmin) {
  const el = {
    pagina: document.getElementById("admin"),
    nombre: document.getElementById("admin-nombre"),
    activos: document.getElementById("total-activos"),
    caducados: document.getElementById("total-caducados"),
    usuarios: document.getElementById("total-usuarios"),
    buscar: document.getElementById("buscar-admin"),
    pestanas: document.getElementById("pestanas"),
    aviso: document.getElementById("aviso-caducados"),
    avisoTexto: document.getElementById("aviso-caducados-texto"),
    eliminarCaducados: document.getElementById("eliminar-caducados"),
    lista: document.getElementById("lista-admin"),
    vacio: document.getElementById("admin-vacio"),
    vacioTitulo: document.getElementById("admin-vacio-titulo"),
    vacioTexto: document.getElementById("admin-vacio-texto"),
    restablecer: document.getElementById("restablecer"),
  };

  // Estado de la página: pestaña activa (todos / caducados / usuarios) y búsqueda.
  const estado = { vista: "todos", texto: "" };

  // El panel empieza oculto en el HTML y solo se muestra al confirmar el rol.
  el.pagina.hidden = false;
  el.nombre.textContent = usuarioAdmin.nombre;

  // Vuelve a pintar resumen, lista, aviso de caducados y mensaje de vacío.
  function renderizar() {
    const resumen = contarResumen();
    el.activos.textContent = resumen.activos;
    el.caducados.textContent = resumen.caducados;
    el.usuarios.textContent = resumen.usuarios;

    let filas;
    if (estado.vista === "usuarios") {
      filas = usuariosVisibles(estado.texto).map((u) =>
        filaUsuarioHTML(u, usuarioAdmin),
      );
    } else {
      filas = productosVisibles(estado.vista, estado.texto).map(
        filaProductoHTML,
      );
    }
    el.lista.innerHTML = filas.join("");

    el.aviso.hidden = !(estado.vista === "caducados" && resumen.caducados > 0);
    el.avisoTexto.textContent =
      resumen.caducados === 1
        ? "1 anuncio caducado ya no aparece en el catálogo. Puedes darlo de baja para liberar espacio."
        : `${resumen.caducados} anuncios caducados ya no aparecen en el catálogo. Puedes darlos de baja para liberar espacio.`;
    el.eliminarCaducados.textContent =
      resumen.caducados === 1 ? "Dar de baja" : "Dar de baja todos";

    el.vacio.hidden = filas.length > 0;
    if (estado.texto.trim()) {
      el.vacioTitulo.textContent = "Sin coincidencias";
      el.vacioTexto.textContent = "Prueba con otra palabra.";
    } else if (estado.vista === "caducados") {
      el.vacioTitulo.textContent = "No hay anuncios caducados";
      el.vacioTexto.textContent =
        "Cuando un anuncio pase su fecha límite aparecerá aquí.";
    } else {
      el.vacioTitulo.textContent = "Todavía no hay anuncios";
      el.vacioTexto.textContent =
        "Los anuncios que publiquen los estudiantes aparecerán aquí.";
    }

    el.pestanas.querySelectorAll("[data-vista]").forEach((chip) => {
      chip.setAttribute(
        "aria-pressed",
        String(chip.dataset.vista === estado.vista),
      );
    });
  }

  // Antes de borrar se pide confirmación con el diálogo de ui.js.
  // confirmar() devuelve una promesa, por eso la función es async y usa await.
  async function eliminarUnProducto(id) {
    const producto = obtenerProductoPorId(id);
    if (!producto) return;
    const confirmado = await confirmar({
      titulo: "¿Eliminar este anuncio?",
      mensaje: `«${producto.titulo}» se borrará de forma permanente y sus conversaciones dejarán de estar disponibles.`,
    });
    if (!confirmado) return;
    if (eliminarProducto(id)) mostrarNotificacion("Anuncio eliminado");
    else mostrarNotificacion("No se pudo eliminar el anuncio", "error");
    renderizar();
  }

  async function eliminarUnUsuario(id) {
    const usuario = obtenerUsuarioPorId(id);
    if (!usuario) return;
    const anuncios = obtenerProductos().filter(
      (p) => p.vendedorId === id,
    ).length;
    const confirmado = await confirmar({
      titulo: `¿Eliminar a ${usuario.nombre}?`,
      mensaje: `Se borrarán también sus ${anuncios} anuncios y todas sus conversaciones.`,
    });
    if (!confirmado) return;
    if (eliminarUsuario(id)) mostrarNotificacion("Usuario eliminado");
    else mostrarNotificacion("No se pudo eliminar el usuario", "error");
    renderizar();
  }

  // Delegación de eventos: los data-atributos del botón indican la acción
  // (data-eliminar-producto se lee en JS como dataset.eliminarProducto).
  el.lista.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (!boton) return;

    if (boton.dataset.eliminarProducto)
      eliminarUnProducto(boton.dataset.eliminarProducto);
    if (boton.dataset.eliminarUsuario)
      eliminarUnUsuario(boton.dataset.eliminarUsuario);
    if (boton.dataset.entrarComo) {
      cambiarUsuarioDemo(boton.dataset.entrarComo);
      notificarAlCargar("Ahora estás como " + obtenerUsuarioActivo().nombre);
      window.location.href = "index.html";
    }
  });

  // Botón "Dar de baja todos" de la pestaña de caducados.
  el.eliminarCaducados.addEventListener("click", async () => {
    const total = obtenerProductosCaducados().length;
    const confirmado = await confirmar({
      titulo: "¿Dar de baja los caducados?",
      mensaje: `Se eliminarán ${total} ${total === 1 ? "anuncio" : "anuncios"} y sus conversaciones.`,
      textoConfirmar: "Dar de baja",
    });
    if (!confirmado) return;
    const eliminados = eliminarProductosCaducados();
    mostrarNotificacion(
      `${eliminados} ${eliminados === 1 ? "anuncio eliminado" : "anuncios eliminados"}`,
    );
    renderizar();
  });

  // Borra todo lo creado en este navegador y recarga los datos de ejemplo.
  el.restablecer.addEventListener("click", async () => {
    const confirmado = await confirmar({
      titulo: "¿Restablecer los datos?",
      mensaje:
        "Se borrará todo lo creado en este navegador y se cargarán de nuevo los datos de ejemplo.",
      textoConfirmar: "Restablecer",
    });
    if (!confirmado) return;
    reiniciarDatos();
    // reiniciarDatos() también borra la sesión; volvemos a entrar como administrador.
    establecerUsuarioActivo(usuarioAdmin.id);
    notificarAlCargar("Datos de demostración restablecidos");
    window.location.reload();
  });

  el.buscar.addEventListener("input", () => {
    estado.texto = el.buscar.value;
    renderizar();
  });

  el.pestanas.addEventListener("click", (evento) => {
    const chip = evento.target.closest("[data-vista]");
    if (!chip) return;
    estado.vista = chip.dataset.vista;
    renderizar();
  });

  // imagen para fotos que no cargan.
  el.lista.addEventListener(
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

  // Si un estudiante publica, edita o vende en otra pestaña, el panel se actualiza solo.
  alCambiarDatos(
    [CLAVES.productos, CLAVES.usuarios, CLAVES.mensajes],
    renderizar,
  );

  renderizar();
}
