const parametrosPublicar = new URLSearchParams(window.location.search);
const idEditar = parametrosPublicar.get("editar");
const usuarioPublicar = montarLayout(idEditar ? "mis-anuncios" : "publicar");

function puedeEditar(producto, usuario) {
  return (
    Boolean(producto) &&
    (producto.vendedorId === usuario.id || usuario.rol === "administrador")
  );
}

function llenarSelect(select, opciones, textoVacio) {
  select.innerHTML =
    `<option value="">${textoVacio}</option>` +
    opciones
      .map((opcion) => `<option>${escaparHTML(opcion)}</option>`)
      .join("");
}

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

  let imagen = producto ? producto.imagen : "";

  llenarSelect(el.categoria, catalogos.categorias, "Elige una categoría");
  llenarSelect(el.zona, catalogos.zonasSevilla, "Elige una zona");
  llenarSelect(el.modalidad, catalogos.etiquetas, "Elige una modalidad");
  el.hasta.min = fechaLocalISO();

  // Ningún anuncio puede durar más allá del cuatrimestre actual
  const finCuatrimestre = finDeCuatrimestre();
  el.hasta.max = finCuatrimestre;
  document.getElementById("hasta-ayuda").textContent =
    `Como máximo hasta el ${formatearFecha(finCuatrimestre)}, cuando termina el cuatrimestre.`;

  function mostrarFoto(src) {
    el.fotoVista.src = rutaImagen(src);
    el.fotoVista.hidden = false;
    el.fotoTexto.textContent = "Cambiar foto";
  }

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

  el.modalidad.addEventListener("change", () => {
    if (el.modalidad.value === "Donación/Regalo") el.precio.value = 0;
  });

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
