(() => {
  const MAX_WIDTH = 1024;
  const JPEG_QUALITY = 0.7;
  const IMAGE_PREPARE_TIMEOUT_MS = 30000;
  const UPLOAD_TIMEOUT_MS = 180000;
  const app = () => window.ControlAvaluosDesktop;

  function compressImage(file) {
    if (!(file instanceof File) || !String(file.type || '').startsWith('image/')) return Promise.resolve(file);
    return new Promise((resolve, reject) => {
      const image = new Image();
      const objectUrl = URL.createObjectURL(file);
      let settled = false;
      const finish = (error, result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        image.onload = null;
        image.onerror = null;
        URL.revokeObjectURL(objectUrl);
        if (error) reject(error); else resolve(result);
      };
      const timer = setTimeout(() => finish(new Error(`La fotografía ${file.name} tardó demasiado en prepararse. Los datos del formulario se conservaron. Revisa ese archivo antes de intentar nuevamente.`)), IMAGE_PREPARE_TIMEOUT_MS);
      image.onload = () => {
        try {
          const scale = Math.min(1, MAX_WIDTH / image.naturalWidth);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext('2d', { alpha: false });
          if (!context) throw new Error('No fue posible preparar la imagen.');
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            if (settled) return;
            if (!blob) return finish(new Error(`No fue posible comprimir ${file.name}.`));
            try {
              const base = file.name.replace(/\.[^.]+$/, '') || 'imagen';
              finish(null, new File([blob], `${base}.jpg`, { type: 'image/jpeg', lastModified: Date.now() }));
            } catch (error) { finish(error); }
          }, 'image/jpeg', JPEG_QUALITY);
        } catch (error) { finish(error); }
      };
      image.onerror = () => finish(new Error(`No fue posible leer ${file.name}.`));
      image.src = objectUrl;
    });
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error(`No fue posible preparar ${file.name}.`));
      reader.readAsDataURL(file);
    });
  }

  async function uploadFiles(files, options = {}) {
    const selected = [...(files || [])].filter(Boolean).slice(0, Number(options.maxFiles || 8));
    if (!selected.length) return [];
    const formData = new FormData();
    for (const original of selected) {
      const file = await compressImage(original);
      formData.append('files', file, file.name);
    }
    const controller = new AbortController();
    let timer;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error('La carga de fotografías o PDF superó los 3 minutos de espera. No se continuó con el registro de la solicitud y los datos del formulario se conservaron. Revisa la conexión y los archivos antes de intentar nuevamente.'));
        controller.abort();
      }, UPLOAD_TIMEOUT_MS);
    });
    let result;
    try {
      // No reintentar POST automáticamente: el servidor pudo recibir archivos
      // aunque el navegador no alcanzara a recibir la respuesta.
      result = await Promise.race([
        app().apiRequest('/uploads', { method: 'POST', body: formData, signal: controller.signal, retries: 0 }),
        deadline,
      ]);
    } finally { clearTimeout(timer); }
    if (!Array.isArray(result?.files) || result.files.length !== selected.length || result.files.some((file) => !file?.url)) {
      throw new Error('El servidor no confirmó todos los archivos adjuntos. No se continuó con el registro de la solicitud. Los datos del formulario se conservaron; revisa el formato de los archivos.');
    }
    return result.files.map((file) => ({ ...file, url: new URL(file.url, app().getApiBaseUrl()).href }));
  }

  async function uploadDataUrl(dataUrl, name = 'imagen.jpg') {
    if (!dataUrl || !String(dataUrl).startsWith('data:')) return dataUrl ? { url: dataUrl, name } : null;
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const files = await uploadFiles([new File([blob], name, { type: blob.type || 'image/jpeg' })], { maxFiles: 1 });
    return files[0] || null;
  }

  window.ControlAvaluosImageUtils = { MAX_WIDTH, JPEG_QUALITY, compressImage, uploadFiles, uploadDataUrl };
})();
