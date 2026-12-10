/* ==========================================================================
   perfil.js — Página "Mi perfil" (perfil.html)
   --------------------------------------------------------------------------
   Muestra los datos del usuario y permite editarlos en un formulario
   desplegable (nombre, universidad, zona preferida y periodo de intercambio).
   ========================================================================== */

// montarLayout() pinta la cabecera y devuelve el usuario con sesión (o null).
const usuarioPerfil = montarLayout("perfil");

const PERIODOS_INTERCAMBIO = ["1 semestre", "2 semestres", "Curso completo"];

// Si un dato está vacío se muestra "Sin indicar".
function textoODefecto(valor) {
  return valor && String(valor).trim() ? valor : "Sin indicar";
}

// Genera las <option> de un select dejando marcada la opción actual.
// Si el usuario tenía un valor que ya no está en la lista, se añade al
// principio para no perderlo al editar.
function opcionesHTML(opciones, valorActual) {
  const lista = valorActual && !opciones.includes(valorActual) ? [valorActual, ...opciones] : opciones;
  return lista
    .map((opcion) => `<option${opcion === valorActual ? " selected" : ""}>${escaparHTML(opcion)}</option>`)
    .join("");
}

// Guarda los cambios del perfil en la lista de usuarios de LocalStorage.
function actualizarDatosUsuario(id, cambios) {
  const usuarios = obtenerUsuarios();
  const indice = usuarios.findIndex((usuario) => usuario.id === id);
  if (indice === -1) return false;
  usuarios[indice] = { ...usuarios[indice], ...cambios };
  return guardarUsuarios(usuarios);
}

if (usuarioPerfil) {
  // Referencias a los elementos del HTML, agrupadas en un objeto "el".
  const el = {
    avatar: document.getElementById("perfil-avatar"),
    nombre: document.getElementById("perfil-nombre"),
    correo: document.getElementById("perfil-correo"),
    universidad: document.getElementById("dato-universidad"),
    zona: document.getElementById("dato-zona"),
    periodo: document.getElementById("dato-periodo"),
    botonEditar: document.getElementById("boton-editar"),
    form: document.getElementById("form-perfil"),
    campoNombre: document.getElementById("nombre"),
    campoUniversidad: document.getElementById("universidad"),
    campoZona: document.getElementById("zona"),
    campoPeriodo: document.getElementById("periodo"),
    error: document.getElementById("error-perfil"),
    cancelar: document.getElementById("cancelar-perfil"),
    salir: document.getElementById("boton-salir"),
  };

  function mostrarDatos(usuario) {
    el.avatar.textContent = iniciales(usuario.nombre);
    el.nombre.textContent = usuario.nombre;
    el.correo.textContent = usuario.correo;
    el.universidad.textContent = textoODefecto(usuario.universidad);
    el.zona.textContent = textoODefecto(usuario.zonaPreferida);
    el.periodo.textContent = textoODefecto(usuario.periodoIntercambio);
  }

  // Muestra u oculta el formulario de edición y lo rellena con los datos actuales.
  function abrirFormulario(abierto) {
    el.form.hidden = !abierto;
    el.botonEditar.setAttribute("aria-expanded", String(abierto));
    el.error.textContent = "";
    el.campoNombre.removeAttribute("aria-invalid");
    if (!abierto) return;

    const usuario = obtenerUsuarioActivo();
    el.campoNombre.value = usuario.nombre;
    el.campoUniversidad.value = usuario.universidad || "";
    el.campoZona.innerHTML = opcionesHTML(obtenerCatalogos().zonasSevilla, usuario.zonaPreferida);
    el.campoPeriodo.innerHTML = opcionesHTML(PERIODOS_INTERCAMBIO, usuario.periodoIntercambio);
    el.campoNombre.focus();
  }

  el.botonEditar.addEventListener("click", () => abrirFormulario(el.form.hidden));
  el.cancelar.addEventListener("click", () => abrirFormulario(false));
  el.salir.addEventListener("click", cerrarSesionYSalir);

  // Al guardar: se valida el nombre, se guardan los cambios y se recarga
  // la página para que la cabecera muestre el nombre nuevo.
  el.form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const nombre = el.campoNombre.value.trim();
    if (nombre.length < 3) {
      el.error.textContent = "El nombre debe tener al menos 3 caracteres";
      el.campoNombre.setAttribute("aria-invalid", "true");
      el.campoNombre.focus();
      return;
    }

    const cambios = {
      nombre,
      universidad: el.campoUniversidad.value.trim(),
      zonaPreferida: el.campoZona.value,
      periodoIntercambio: el.campoPeriodo.value,
    };

    if (!actualizarDatosUsuario(usuarioPerfil.id, cambios)) {
      mostrarNotificacion("No se pudo guardar el perfil", "error");
      return;
    }
    notificarAlCargar("Perfil actualizado");
    window.location.reload();
  });

  mostrarDatos(usuarioPerfil);
}