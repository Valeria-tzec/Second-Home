const TAMANO_MAXIMO_IMAGEN = 50 * 1024;
const LADO_MAXIMO_IMAGEN = 800;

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