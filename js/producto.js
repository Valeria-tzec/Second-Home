const PAGO_Y_ENTREGA = "En persona";

function obtenerIdDeURL() {
  return new URLSearchParams(window.location.search).get("id");
}

function etiquetasHTML(producto) {
  const etiquetas = [];
  if (
    producto.etiquetaModalidad &&
    producto.etiquetaModalidad !== "Disponible hasta fecha"
  ) {
    etiquetas.push(
      `<li class="etiqueta etiqueta--azul">${escaparHTML(producto.etiquetaModalidad)}</li>`,
    );
  }
  if (producto.disponibleHasta && producto.estado !== "Vendido") {
    const urgente = seVaPronto(producto) ? " etiqueta--urgente" : "";
    etiquetas.push(
      `<li class="etiqueta etiqueta--naranja${urgente}">Disponible hasta ${formatearFecha(producto.disponibleHasta)}</li>`,
    );
  }
  return etiquetas.length
    ? `<ul class="detalle__etiquetas">${etiquetas.join("")}</ul>`
    : "";
}

function avisoHTML(producto, esDueno) {
  const estado = estadoVisible(producto);
  if (estado.clase === "vendido") {
    return '<p class="aviso">Este artículo ya se vendió.</p>';
  }
  if (estado.clase === "caducado") {
    return esDueno
      ? '<p class="aviso">Tu anuncio caducó y ya no aparece en el catálogo. Edítalo para ampliar la fecha.</p>'
      : '<p class="aviso">Este anuncio caducó y ya no está disponible.</p>';
  }
  return "";
}

function vendedorHTML(vendedor) {
  if (!vendedor) return "";
  const datos = [
    vendedor.universidad,
    vendedor.periodoIntercambio && `Intercambio ${vendedor.periodoIntercambio}`,
  ]
    .filter(Boolean)
    .join(" · ");
  return `
    <section class="vendedor" aria-label="Vendedor">
      <span class="vendedor__avatar" aria-hidden="true">${escaparHTML(iniciales(vendedor.nombre))}</span>
      <div>
        <strong class="vendedor__nombre">${escaparHTML(vendedor.nombre)}</strong>
        <span class="vendedor__datos">${escaparHTML(datos)}</span>
      </div>
    </section>`;
}

function accionesHTML(producto, usuario) {
  const enlaceEditar = `publicar.html?editar=${encodeURIComponent(producto.id)}`;

  if (producto.vendedorId === usuario.id) {
    const interesados = obtenerConversacionesDeUsuario(usuario.id).filter(
      (c) => c.productoId === producto.id,
    ).length;
    return `
      <div class="detalle__barra detalle__barra--dueno">
        <a class="boton boton--secundario" href="${enlaceEditar}">Editar anuncio</a>
        <a class="boton boton--azul" href="mensajes.html">
          ${icono("chat")} Mensajes${interesados ? ` (${interesados})` : ""}
        </a>
      </div>`;
  }

  const precio = `
    <div class="detalle__barra-precio">
      <span>Precio</span>
      <strong>${formatearPrecio(producto.precio)}</strong>
    </div>`;

  // El administrador no compra: puede retirar el anuncio si incumple las normas (RF06).
  if (usuario.rol === "administrador") {
    return `<div class="detalle__barra">${precio}
      <button class="boton boton--peligro" type="button" id="eliminar-anuncio">
        ${icono("papelera")} Eliminar anuncio
      </button></div>`;
  }

  const yaHayChat = obtenerConversacionesDeUsuario(usuario.id).some(
    (c) => c.productoId === producto.id && c.compradorId === usuario.id,
  );
  const enlaceChat = `mensajes.html?producto=${encodeURIComponent(producto.id)}`;

  // Si ya escribió antes puede volver al chat aunque el artículo esté vendido
  if (yaHayChat) {
    return `<div class="detalle__barra">${precio}
      <a class="boton boton--principal" href="${enlaceChat}">${icono("chat")} Ver conversación</a></div>`;
  }
  if (estadoVisible(producto).clase !== "disponible") {
    return `<div class="detalle__barra">${precio}
      <button class="boton boton--principal" type="button" disabled>No disponible</button></div>`;
  }
  return `<div class="detalle__barra">${precio}
    <a class="boton boton--principal" href="${enlaceChat}">${icono("chat")} Contactar al vendedor</a></div>`;
}
function detalleHTML(producto, vendedor, usuario) {
  const estado = estadoVisible(producto);
  const esDueno = producto.vendedorId === usuario.id;

  return `
    <div class="detalle__galeria">
      <a class="detalle__volver" id="volver" href="index.html" aria-label="Volver al catálogo">${icono("atras")}</a>
      <span class="estado pastilla-estado pastilla-estado--${estado.clase}">${estado.texto}</span>
      <img class="detalle__imagen" src="${escaparHTML(rutaImagen(producto.imagen))}"
        alt="Foto de ${escaparHTML(producto.titulo)}" />
    </div>

    <div class="detalle__info">
      <h1 class="detalle__titulo">${escaparHTML(producto.titulo)}</h1>
      <p class="detalle__precio${estado.clase === "vendido" ? " detalle__precio--tachado" : ""}">
        ${formatearPrecio(producto.precio)}
      </p>
      ${etiquetasHTML(producto)}
      ${avisoHTML(producto, esDueno)}

      <dl class="datos">
        <div><dt>Categoría</dt><dd>${escaparHTML(producto.categoria)}</dd></div>
        <div><dt>Zona</dt><dd>${escaparHTML(producto.zona)}</dd></div>
        <div><dt>Publicado</dt><dd>${formatearFecha(producto.fechaCreacion)}</dd></div>
        <div><dt>Pago y entrega</dt><dd>${PAGO_Y_ENTREGA}</dd></div>
      </dl>

      <section class="detalle__seccion">
        <h2>Descripción</h2>
        <p>${escaparHTML(producto.descripcion) || "El vendedor no añadió descripción."}</p>
      </section>

      ${vendedorHTML(vendedor)}
      ${accionesHTML(producto, usuario)}
    </div>`;
}

function noEncontradoHTML() {
  return `
    <div class="vacio">
      <div class="vacio__icono" data-icono="sinResultados"></div>
      <h1>No encontramos este anuncio</h1>
      <p>Puede que lo hayan eliminado o que el enlace esté incompleto.</p>
      <a class="boton boton--principal" href="index.html">Volver al catálogo</a>
    </div>`;
}

const usuarioDetalle = document.querySelector(".pagina-producto")
  ? montarLayout("producto")
  : null;

if (usuarioDetalle) {
  const contenedor = document.getElementById("detalle");
  const producto = obtenerProductoPorId(obtenerIdDeURL());

  if (!producto) {
    contenedor.innerHTML = noEncontradoHTML();
    contenedor.classList.add("detalle--vacio");
    pintarIconos(contenedor);
  } else {
    document.title = `${producto.titulo} | SecondHome`;
    contenedor.innerHTML = detalleHTML(
      producto,
      obtenerUsuarioPorId(producto.vendedorId),
      usuarioDetalle,
    );

    // si la foto falla se muestra la imagen de respaldo
    const imagen = contenedor.querySelector(".detalle__imagen");
    imagen.addEventListener("error", () => {
      if (!imagen.dataset.respaldo) {
        imagen.dataset.respaldo = "1";
        imagen.src = "img/placeholder.svg";
      }
    });

    document.getElementById("volver").addEventListener("click", (evento) => {
      if (document.referrer.startsWith(window.location.origin + "/")) {
        evento.preventDefault();
        window.history.back();
      }
    });

    document
      .getElementById("eliminar-anuncio")
      ?.addEventListener("click", async () => {
        const confirmado = await confirmar({
          titulo: "¿Eliminar este anuncio?",
          mensaje: `«${producto.titulo}» se borrará de forma permanente y sus conversaciones dejarán de estar disponibles.`,
        });
        if (!confirmado) return;
        if (!eliminarProducto(producto.id)) {
          mostrarNotificacion("No se pudo eliminar el anuncio", "error");
          return;
        }
        notificarAlCargar("Anuncio eliminado");
        window.location.href = "admin.html";
      });
  }

  // Si otra pestaña edita, vende o borra este anuncio, recargamos para
  // mostrar su estado real (y los botones que corresponden).
  alCambiarDatos([CLAVES.productos, CLAVES.mensajes], () =>
    window.location.reload(),
  );
}
