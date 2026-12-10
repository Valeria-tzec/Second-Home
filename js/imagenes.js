/* ==========================================================================
   imagenes.js — Compresión de fotos antes de guardarlas
   --------------------------------------------------------------------------
   LocalStorage tiene poco espacio (unos 5 MB), así que cada foto se reduce
   con un <canvas> hasta pesar 50 KB o menos y se guarda como texto
   (data URL en base64) dentro del propio anuncio.
   ========================================================================== */

// Límites: 50 KB por foto y 800 px en el lado más largo.
const TAMANO_MAXIMO_IMAGEN = 50 * 1024;
const LADO_MAXIMO_IMAGEN = 800;

// Convierte el archivo elegido en un objeto Image.
// Devuelve una Promesa porque la imagen tarda un momento en cargarse.
// URL.createObjectURL crea una dirección temporal para el archivo local
// y revokeObjectURL la libera cuando ya no se necesita.
function cargarImagen(archivo) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const imagen = new Image();
    imagen.onload = () => {
      URL.revokeObjectURL(url);
      resolver(imagen);
    };
    imagen.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error("El archivo no es una imagen válida"));
    };
    imagen.src = url;
  });
}

// Redimensiona y comprime la foto hasta que pese 50 KB o menos.
// Estrategia: se prueba con calidad JPEG 0.8, 0.7 ... 0.4; si aún pesa
// demasiado, se reduce el tamaño un 25 % y se vuelve a intentar (máx. 8 veces).
async function comprimirImagen(archivo) {
  if (!archivo || !archivo.type.startsWith("image/")) {
    throw new Error("Selecciona un archivo");
  }

  const imagen = await cargarImagen(archivo);
  let escala = Math.min(1, LADO_MAXIMO_IMAGEN / Math.max(imagen.width, imagen.height));
  const canvas = document.createElement("canvas");
  const contexto = canvas.getContext("2d");

  for (let intento = 0; intento < 8; intento++) {
    canvas.width = Math.max(1, Math.round(imagen.width * escala));
    canvas.height = Math.max(1, Math.round(imagen.height * escala));
    // Fondo blanco: los PNG con transparencia saldrían negros al pasar a JPEG.
    contexto.fillStyle = "#fff";
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height);

    for (let calidad = 0.8; calidad >= 0.4; calidad -= 0.1) {
      const dataURL = canvas.toDataURL("image/jpeg", calidad);
      if (dataURL.length <= TAMANO_MAXIMO_IMAGEN) return dataURL;
    }
    escala *= 0.75;
  }

  throw new Error("No se pudo reducir la imagen a menos de 50 KB");
}