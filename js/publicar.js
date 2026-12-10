/* ==========================================================================
   publicar.js — Publicar o editar un anuncio (publicar.html)
   --------------------------------------------------------------------------
   La misma página sirve para las dos cosas: si la URL trae ?editar=<id>,
   el formulario se rellena con ese anuncio y al guardar se actualiza;
   si no, se crea un anuncio nuevo.
   ========================================================================== */

// URLSearchParams lee los parámetros de la URL (lo que va después de "?").
// Al editar, en la navegación se resalta "Mis anuncios" en vez de "Publicar".
const parametrosPublicar = new URLSearchParams(window.location.search);
const idEditar = parametrosPublicar.get("editar");
const usuarioPublicar = montarLayout(idEditar ? "mis-anuncios" : "publicar");

// Solo el dueño del anuncio o el administrador pueden editarlo.
function puedeEditar(producto, usuario) {
  return (
    Boolean(producto) &&
    (producto.vendedorId === usuario.id || usuario.rol === "administrador")
  );
}

// Rellena un <select> con las opciones de un catálogo.
function llenarSelect(select, opciones, textoVacio) {
  select.innerHTML =
    `<option value="">${textoVacio}</option>` +
    opciones
      .map((opcion) => `<option>${escaparHTML(opcion)}</option>`)
      .join("");
}

// Prepara el formulario. "producto" es null al publicar uno nuevo.
function iniciarFormulario(usuario, producto) {
  const catalogos = obtenerCatalogos();
  const el = {
    tituloPagina: document.getElementById("titulo-pagina"),
    form: document.getElementById("form-anuncio"),
    foto: document.getElementById("foto"),
    fotoVista: document.getElementById("foto-vista"),
    fotoTexto: document.getElementById("foto-texto"),
    fotoInfo: document.getElementById("foto-info"),
    titulo: document.getElementById("titulo"),
    precio: document.getElementById("precio"),
    hasta: document.getElementById("disponible-hasta"),
    descripcion: document.getElementById("descripcion"),
    categoria: document.getElementById("categoria"),
    zona: document.getElementById("zona"),
    modalidad: document.getElementById("modalidad"),
    grupoEstado: document.getElementById("grupo-estado"),
    error: document.getElementById("error-formulario"),
    cancelar: document.getElementById("cancelar"),
    enviar: document.getElementById("enviar"),
  };

  // Foto actual del anuncio (base64 o URL). Cambia si se elige otra.
  let imagen = producto ? producto.imagen : "";

  llenarSelect(el.categoria, catalogos.categorias, "Elige una categoría");
  llenarSelect(el.zona, catalogos.zonasSevilla, "Elige una zona");
  llenarSelect(el.modalidad, catalogos.etiquetas, "Elige una modalidad");
  // La fecha límite no puede ser anterior a hoy.
  el.hasta.min = fechaLocalISO();

  // Ningún anuncio puede durar más allá del cuatrimestre actual
  const finCuatrimestre = finDeCuatrimestre();
  el.hasta.max = finCuatrimestre;
  document.getElementById("hasta-ayuda").textContent =
    `Como máximo hasta el ${formatearFecha(finCuatrimestre)}, cuando termina el cuatrimestre.`;

  // Si la vista previa no carga (URL externa caída), se usa el placeholder.
  el.fotoVista.addEventListener("error", () => {
    if (!el.fotoVista.dataset.respaldo) {
      el.fotoVista.dataset.respaldo = "1";
      el.fotoVista.src = "img/placeholder.svg";
    }
  });

  // Vista previa de la foto dentro del formulario.
  function mostrarFoto(src) {
    el.fotoVista.src = rutaImagen(src);
    el.fotoVista.hidden = false;
    el.fotoTexto.textContent = "Cambiar foto";
  }

  // Modo edición: se cambian textos y se rellenan los campos.
  if (producto) {
    el.tituloPagina.textContent = "Editar anuncio";
    document.title = "Editar anuncio | SecondHome";
    el.enviar.textContent = "Guardar cambios";
    el.cancelar.href = "mis-anuncios.html";
    el.grupoEstado.hidden = false;
    el.titulo.value = producto.titulo;
    el.precio.value = producto.precio;
    // fecha en que realmente se dará de baja.
    el.hasta.value = fechaDeBaja(producto);
    el.descripcion.value = producto.descripcion;
    el.categoria.value = producto.categoria;
    el.zona.value = producto.zona;
    el.modalidad.value = producto.etiquetaModalidad;
    el.form.querySelector(
      `input[name="estado"][value="${producto.estado}"]`,
    ).checked = true;
    mostrarFoto(producto.imagen);
  } else {
    el.zona.value = usuario.zonaPreferida || "";
  }

  // Al elegir una foto se comprime con comprimirImagen() (imagenes.js).
  // async/await espera a que termine la compresión sin congelar la página.
  el.foto.addEventListener("change", async () => {
    const archivo = el.foto.files[0];
    if (!archivo) return;
    el.fotoInfo.textContent = "Comprimiendo foto…";
    try {
      imagen = await comprimirImagen(archivo);
      mostrarFoto(imagen);
      el.fotoInfo.textContent = `Foto lista (${Math.round(imagen.length / 1024)} KB)`;
    } catch (error) {
      el.foto.value = "";
      el.fotoInfo.textContent = "";
      mostrarNotificacion(error.message, "error");
    }
  });

  // Si se elige "Donación/Regalo", el precio se pone a 0 automáticamente.
  el.modalidad.addEventListener("change", () => {
    if (el.modalidad.value === "Donación/Regalo") el.precio.value = 0;
  });

  // Reúne los valores del formulario en un objeto. El precio se redondea
  // a 2 decimales; si está vacío queda NaN para que la validación lo detecte.
  function leerFormulario() {
    return {
      titulo: el.titulo.value.trim(),
      precio:
        el.precio.value === ""
          ? NaN
          : Math.round(Number(el.precio.value) * 100) / 100,
      disponibleHasta: el.hasta.value,
      descripcion: el.descripcion.value.trim(),
      categoria: el.categoria.value,
      zona: el.zona.value,
      etiquetaModalidad: el.modalidad.value,
      imagen: imagen || "img/placeholder.svg",
    };
  }

  // Validaciones del formulario. Devuelve [campo, mensaje] con el primer
  // error encontrado, o null si todo está bien.
  function validar(datos) {
    if (datos.titulo.length < 3)
      return [el.titulo, "El título debe tener al menos 3 caracteres"];
    if (Number.isNaN(datos.precio) || datos.precio < 0) {
      return [el.precio, "Escribe un precio válido (0 si es un regalo)"];
    }
    if (!datos.disponibleHasta || datos.disponibleHasta < fechaLocalISO()) {
      return [el.hasta, "La fecha límite no puede ser anterior a hoy"];
    }
    if (datos.disponibleHasta > finCuatrimestre) {
      return [
        el.hasta,
        `El anuncio no puede durar más allá del fin de cuatrimestre (${formatearFecha(finCuatrimestre)})`,
      ];
    }
    if (datos.descripcion.length < 10) {
      return [
        el.descripcion,
        "La descripción debe tener al menos 10 caracteres",
      ];
    }
    if (!datos.categoria) return [el.categoria, "Elige una categoría"];
    if (!datos.zona) return [el.zona, "Elige una zona"];
    if (!datos.etiquetaModalidad) return [el.modalidad, "Elige una modalidad"];
    if (datos.etiquetaModalidad === "Donación/Regalo" && datos.precio !== 0) {
      return [el.precio, "Una donación o regalo debe tener precio 0"];
    }
    return null;
  }

  // Envío del formulario: preventDefault() evita que el navegador recargue
  // la página; luego se valida y se guarda en LocalStorage.
  el.form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    el.form
      .querySelectorAll("[aria-invalid]")
      .forEach((campo) => campo.removeAttribute("aria-invalid"));

    const datos = leerFormulario();
    const problema = validar(datos);
    if (problema) {
      const [campo, mensaje] = problema;
      el.error.textContent = mensaje;
      campo.setAttribute("aria-invalid", "true");
      campo.focus();
      return;
    }
    el.error.textContent = "";

    if (producto) {
      const estado = el.form.querySelector(
        'input[name="estado"]:checked',
      ).value;
      const cambios = { ...datos, estado };
      // Renovar un anuncio caducado lo pasa al cuatrimestre actual.
      if (estaCaducado(producto)) cambios.fechaRenovacion = fechaLocalISO();
      if (!actualizarProducto(producto.id, cambios)) {
        mostrarNotificacion(
          "No se pudo guardar: no queda espacio en el navegador",
          "error",
        );
        return;
      }
      notificarAlCargar("Anuncio actualizado con éxito");
      window.location.href = "mis-anuncios.html";
    } else {
      if (!agregarProducto({ ...datos, vendedorId: usuario.id })) {
        mostrarNotificacion(
          "No se pudo publicar: no queda espacio en el navegador",
          "error",
        );
        return;
      }
      notificarAlCargar("Anuncio publicado con éxito");
      window.location.href = "index.html";
    }
  });
}

/* ---------- Código de la página ---------- */

// El administrador solo modera: puede editar anuncios, pero no publicar.
// location.replace() redirige sin dejar esta página en el historial.
if (usuarioPublicar?.rol === "administrador" && !idEditar) {
  notificarAlCargar("El administrador no publica anuncios", "error");
  window.location.replace("admin.html");
} else if (usuarioPublicar) {
  const productoEditar = idEditar ? obtenerProductoPorId(idEditar) : null;
  if (idEditar && !puedeEditar(productoEditar, usuarioPublicar)) {
    notificarAlCargar("No puedes editar este anuncio", "error");
    window.location.replace("index.html");
  } else {
    iniciarFormulario(usuarioPublicar, productoEditar);
  }
}
