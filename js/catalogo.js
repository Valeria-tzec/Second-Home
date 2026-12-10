/* ==========================================================================
   catalogo.js — Página principal: catálogo de anuncios (index.html)
   --------------------------------------------------------------------------
   Muestra las tarjetas de productos con búsqueda por texto, filtros
   (zona, categoría, modalidad, precio) y ordenación. Los filtros elegidos
   se guardan en sessionStorage para conservarlos al volver de un anuncio.
   ========================================================================== */

// El slider de precio llega hasta 50 €; en 50 significa "sin límite".
const PRECIO_SIN_LIMITE = 50;
const SE_VAN_PRONTO = "Se van pronto";

// Estado inicial de los filtros (también se usa para "Limpiar filtros").
const FILTROS_INICIALES = {
  texto: "",
  zona: "",
  categoria: "",
  modalidad: "",
  precioMax: PRECIO_SIN_LIMITE,
  orden: "recientes",
};

// Devuelve true si un producto pasa TODOS los filtros activos.
// Un filtro vacío ("") significa "todas las opciones".
function cumpleFiltros(producto, f) {
  if (f.zona && producto.zona !== f.zona) return false;
  if (f.categoria && producto.categoria !== f.categoria) return false;

  if (f.modalidad === SE_VAN_PRONTO) {
    if (!seVaPronto(producto)) return false;
  } else if (f.modalidad && producto.etiquetaModalidad !== f.modalidad) {
    return false;
  }

  if (
    f.precioMax < PRECIO_SIN_LIMITE &&
    Number(producto.precio) > f.precioMax
  ) {
    return false;
  }

  // Búsqueda por texto: cada palabra escrita debe aparecer en el título,
  // la descripción o la categoría (sin importar acentos ni mayúsculas).
  if (f.texto.trim()) {
    const contenido = normalizarTexto(
      [producto.titulo, producto.descripcion, producto.categoria].join(" "),
    );
    const palabras = normalizarTexto(f.texto).split(/\s+/).filter(Boolean);
    if (!palabras.every((palabra) => contenido.includes(palabra))) return false;
  }
  return true;
}

// Funciones de comparación para .sort() según el orden elegido.
const ORDENES = {
  recientes: (a, b) =>
    (b.fechaCreacion || "").localeCompare(a.fechaCreacion || ""),
  "precio-asc": (a, b) => Number(a.precio) - Number(b.precio),
  "precio-desc": (a, b) => Number(b.precio) - Number(a.precio),
};

// Aplica filtros y orden. Los vendidos siempre van al final de la lista.
// Se usa [...productos] para trabajar con una copia y no modificar el original.
function filtrarYOrdenar(productos, f) {
  const comparar = ORDENES[f.orden] || ORDENES.recientes;

  // se invierte la lista para que, con la misma fecha, salga antes del último publicado.
  return [...productos]
    .reverse()
    .filter((producto) => cumpleFiltros(producto, f))
    .sort((a, b) => {
      const aVendido = a.estado === "Vendido";
      const bVendido = b.estado === "Vendido";
      if (aVendido !== bVendido) return aVendido ? 1 : -1;
      return comparar(a, b);
    });
}

// Número que aparece en el botón "Filtros" (la búsqueda y el orden no cuentan).
function contarFiltrosActivos(f) {
  return [
    f.zona,
    f.categoria,
    f.modalidad,
    f.precioMax < PRECIO_SIN_LIMITE,
  ].filter(Boolean).length;
}

// Texto de la insignia naranja: "Último día", "Queda 1 día", "Quedan 5 días".
function textoSeVaPronto(producto) {
  const dias = diasParaCaducar(producto);
  if (dias === 0) return "Último día";
  return dias === 1 ? "Queda 1 día" : `Quedan ${dias} días`;
}

// Construye el HTML de una tarjeta del catálogo. Toda la tarjeta es un
// enlace a producto.html?id=... (encodeURIComponent protege el id en la URL).
function tarjetaHTML(producto) {
  const vendido = producto.estado === "Vendido";
  const insignias = [];

  if (
    producto.etiquetaModalidad &&
    producto.etiquetaModalidad !== "Disponible hasta fecha"
  ) {
    insignias.push(
      `<span class="insignia">${escaparHTML(producto.etiquetaModalidad)}</span>`,
    );
  }
  if (vendido) {
    insignias.push('<span class="insignia insignia--vendido">Vendido</span>');
  } else if (seVaPronto(producto)) {
    insignias.push(
      `<span class="insignia insignia--pronto">${textoSeVaPronto(producto)}</span>`,
    );
  }

  return `
    <a class="tarjeta${vendido ? " tarjeta--vendido" : ""}" href="producto.html?id=${encodeURIComponent(producto.id)}">
      <img class="tarjeta__imagen" src="${escaparHTML(rutaImagen(producto.imagen))}" alt="" loading="lazy" />
      <div class="tarjeta__insignias">${insignias.join("")}</div>
      <div class="tarjeta__cuerpo">
        <h3 class="tarjeta__titulo">${escaparHTML(producto.titulo)}</h3>
        <p class="tarjeta__meta">
          ${icono("ubicacion")}
          <span>${escaparHTML(producto.zona)} · Hasta ${formatearFecha(fechaDeBaja(producto))}</span>
        </p>
        <p class="tarjeta__precio">
          ${vendido ? '<span class="solo-lector">Vendido, precio anterior </span>' : ""}${formatearPrecio(producto.precio)}
        </p>
      </div>
    </a>`;
}

// Botones "chip" de un grupo de filtros. aria-pressed indica cuál está
// seleccionado (el CSS lo resalta y los lectores de pantalla lo anuncian).
function chipsHTML(opciones, valorActual, textoTodas) {
  return [
    { valor: "", texto: textoTodas },
    ...opciones.map((o) => ({ valor: o, texto: o })),
  ]
    .map(
      (o) =>
        `<button type="button" class="chip" data-valor="${escaparHTML(o.valor)}" aria-pressed="${o.valor === valorActual}">${escaparHTML(o.texto)}</button>`,
    )
    .join("");
}

/* ---------- Código de la página ---------- */

// Solo se ejecuta si estamos en la página del catálogo.
const usuarioCatalogo = document.querySelector(".pagina-catalogo")
  ? montarLayout("catalogo")
  : null;

if (usuarioCatalogo) {
  const catalogos = obtenerCatalogos();
  const opcionesModalidad = [...(catalogos.etiquetas || []), SE_VAN_PRONTO];

  const el = {
    buscar: document.getElementById("buscar"),
    abrir: document.getElementById("abrir-filtros"),
    contador: document.getElementById("contador-filtros"),
    activos: document.getElementById("filtros-activos"),
    panel: document.getElementById("panel-filtros"),
    cerrar: document.getElementById("cerrar-filtros"),
    fondo: document.getElementById("fondo-filtros"),
    zona: document.getElementById("chips-zona"),
    categoria: document.getElementById("chips-categoria"),
    modalidad: document.getElementById("chips-modalidad"),
    precio: document.getElementById("precio-max"),
    precioTexto: document.getElementById("precio-max-texto"),
    limpiar: document.getElementById("limpiar-filtros"),
    ver: document.getElementById("ver-resultados"),
    orden: document.getElementById("orden"),
    total: document.getElementById("total-resultados"),
    rejilla: document.getElementById("rejilla"),
    vacio: document.getElementById("vacio"),
    vacioTitulo: document.getElementById("vacio-titulo"),
    vacioTexto: document.getElementById("vacio-texto"),
    vacioLimpiar: document.getElementById("vacio-limpiar"),
    vacioTodo: document.getElementById("vacio-todo"),
  };

  // Recupera los filtros guardados en sessionStorage (duran mientras la
  // pestaña siga abierta). Si el JSON está dañado, se empieza de cero.
  let filtros = { ...FILTROS_INICIALES };
  try {
    filtros = {
      ...filtros,
      ...JSON.parse(sessionStorage.getItem("sh_filtros") || "{}"),
    };
  } catch {
    filtros = { ...FILTROS_INICIALES };
  }

  // Único punto para cambiar filtros: actualiza el estado, lo guarda y
  // vuelve a pintar todo. Así la pantalla siempre refleja el estado actual.
  function cambiarFiltros(cambios) {
    filtros = { ...filtros, ...cambios };
    try {
      sessionStorage.setItem("sh_filtros", JSON.stringify(filtros));
    } catch (error) {
      console.warn("No se pudieron guardar los filtros", error);
    }
    renderizar();
  }

  // Pinta el panel de filtros (chips, slider de precio y orden).
  function renderizarPanel() {
    el.zona.innerHTML = chipsHTML(
      catalogos.zonasSevilla,
      filtros.zona,
      "Todas las zonas",
    );
    el.categoria.innerHTML = chipsHTML(
      catalogos.categorias,
      filtros.categoria,
      "Todas",
    );
    el.modalidad.innerHTML = chipsHTML(
      opcionesModalidad,
      filtros.modalidad,
      "Todas",
    );
    el.precio.value = filtros.precioMax;
    el.precioTexto.textContent =
      filtros.precioMax >= PRECIO_SIN_LIMITE
        ? "sin límite"
        : filtros.precioMax === 0
          ? "gratis"
          : "€" + filtros.precioMax;
    el.orden.value = filtros.orden;
    if (el.buscar.value !== filtros.texto) el.buscar.value = filtros.texto;

    const activos = contarFiltrosActivos(filtros);
    el.contador.hidden = activos === 0;
    el.contador.textContent = activos;
  }

  // Fila de chips con los filtros activos; al pulsar uno se quita ese filtro.
  function renderizarActivos() {
    const chips = [];
    if (filtros.zona) chips.push({ clave: "zona", texto: filtros.zona });
    if (filtros.categoria)
      chips.push({ clave: "categoria", texto: filtros.categoria });
    if (filtros.modalidad)
      chips.push({ clave: "modalidad", texto: filtros.modalidad });
    if (filtros.precioMax < PRECIO_SIN_LIMITE) {
      chips.push({
        clave: "precioMax",
        texto:
          filtros.precioMax === 0
            ? "Solo gratis"
            : "Hasta €" + filtros.precioMax,
      });
    }
    el.activos.innerHTML = chips
      .map(
        (c) =>
          `<button type="button" class="chip chip--activo" data-quitar="${c.clave}">${escaparHTML(c.texto)} <span aria-hidden="true">×</span><span class="solo-lector">(quitar filtro)</span></button>`,
      )
      .join("");
    el.activos.hidden = chips.length === 0;
  }

  // Pinta las tarjetas y, si no hay resultados, el mensaje de "vacío"
  // adecuado (catálogo vacío o filtros sin coincidencias).
  function renderizarResultados() {
    const visibles = obtenerProductosCatalogo();
    const resultados = filtrarYOrdenar(visibles, filtros);
    const disponibles = resultados.filter((p) => p.estado !== "Vendido").length;

    el.total.textContent = `· ${disponibles} ${disponibles === 1 ? "disponible" : "disponibles"}`;
    el.ver.textContent = `Ver ${resultados.length} ${resultados.length === 1 ? "resultado" : "resultados"}`;
    el.rejilla.innerHTML = resultados.map(tarjetaHTML).join("");
    el.rejilla.hidden = resultados.length === 0;
    el.vacio.hidden = resultados.length > 0;

    if (resultados.length === 0) {
      const catalogoVacio = visibles.length === 0;
      el.vacioTitulo.textContent = catalogoVacio
        ? "Todavía no hay anuncios"
        : "No encontramos resultados";
      el.vacioTexto.textContent = catalogoVacio
        ? "Sé la primera persona en publicar algo para tu Second Home."
        : (filtros.texto.trim()
            ? `No hay anuncios de «${filtros.texto.trim()}» con estos filtros. `
            : "No hay anuncios con estos filtros. ") +
          "Prueba con otra zona o amplía el rango de precio.";
      el.vacioLimpiar.hidden =
        catalogoVacio || contarFiltrosActivos(filtros) === 0;
      el.vacioTodo.hidden = catalogoVacio;
    }
  }

  // Vuelve a pintar la página completa. Como innerHTML recrea los botones,
  // se recuerda qué chip tenía el foco y se le devuelve después
  // (importante para quien navega con teclado).
  function renderizar() {
    const enfocado = document.activeElement;
    const grupo = enfocado?.closest?.("#panel-filtros .chips")?.id;
    const valor = enfocado?.dataset?.valor;

    renderizarPanel();
    renderizarActivos();
    renderizarResultados();

    if (grupo && valor !== undefined) {
      document
        .querySelector(`#${grupo} [data-valor="${CSS.escape(valor)}"]`)
        ?.focus();
    }
  }

  // Abre/cierra el panel lateral de filtros y bloquea el scroll de fondo.
  function abrirPanel(abierto) {
    el.panel.classList.toggle("filtros--abierto", abierto);
    el.fondo.hidden = !abierto;
    el.abrir.setAttribute("aria-expanded", String(abierto));
    document.body.classList.toggle("sin-scroll", abierto);
    if (abierto) el.cerrar.focus();
    else el.abrir.focus();
  }

  /* ---------- Eventos ---------- */

  // "input" se dispara con cada tecla: la búsqueda filtra mientras se escribe.
  el.buscar.addEventListener("input", () =>
    cambiarFiltros({ texto: el.buscar.value }),
  );
  el.orden.addEventListener("change", () =>
    cambiarFiltros({ orden: el.orden.value }),
  );
  el.precio.addEventListener("input", () =>
    cambiarFiltros({ precioMax: Number(el.precio.value) }),
  );

  [
    // Delegación de eventos: un solo listener por grupo de chips en lugar de
    // uno por botón; con closest() se averigua qué chip se pulsó.
    [el.zona, "zona"],
    [el.categoria, "categoria"],
    [el.modalidad, "modalidad"],
  ].forEach(([contenedor, clave]) => {
    contenedor.addEventListener("click", (evento) => {
      const chip = evento.target.closest("[data-valor]");
      if (chip) cambiarFiltros({ [clave]: chip.dataset.valor });
    });
  });

  el.activos.addEventListener("click", (evento) => {
    const chip = evento.target.closest("[data-quitar]");
    if (chip)
      cambiarFiltros({
        [chip.dataset.quitar]: FILTROS_INICIALES[chip.dataset.quitar],
      });
  });

  // "Limpiar" quita los filtros pero conserva la búsqueda y el orden.
  const limpiarFiltros = () =>
    cambiarFiltros({
      ...FILTROS_INICIALES,
      texto: filtros.texto,
      orden: filtros.orden,
    });
  el.limpiar.addEventListener("click", limpiarFiltros);
  el.vacioLimpiar.addEventListener("click", limpiarFiltros);
  el.vacioTodo.addEventListener("click", () =>
    cambiarFiltros({ ...FILTROS_INICIALES }),
  );

  el.abrir.addEventListener("click", () => abrirPanel(true));
  el.cerrar.addEventListener("click", () => abrirPanel(false));
  el.ver.addEventListener("click", () => abrirPanel(false));
  el.fondo.addEventListener("click", () => abrirPanel(false));
  document.addEventListener("keydown", (evento) => {
    if (
      evento.key === "Escape" &&
      el.panel.classList.contains("filtros--abierto")
    )
      abrirPanel(false);
  });

  // Si una foto no carga (por ejemplo, una URL externa caída), se cambia
  // por el placeholder. El evento "error" no burbujea, por eso se escucha
  // en fase de captura (tercer parámetro true). data-respaldo evita un
  // bucle infinito si también fallara el placeholder.
  el.rejilla.addEventListener(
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

  // Si en otra pestaña se publica o edita un anuncio, el catálogo se actualiza.
  window.addEventListener("storage", (evento) => {
    if (evento.key === CLAVES.productos) renderizar();
  });

  renderizar();
}
