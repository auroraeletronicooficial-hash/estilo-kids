'use client';

/**
 * Compresses an uploaded image file in the browser into a lightweight WebP/JPEG data URL
 * well under Firestore document size limits while maintaining crisp storefront clarity.
 */
export async function compressImageFile(file: File, maxDimension = 960, quality = 0.78): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido ou corrompido.'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Contexto gráfico indisponível para otimizar a imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/webp', quality);
        if (dataUrl.length > 260000) {
          const fallbackUrl = canvas.toDataURL('image/jpeg', 0.65);
          if (fallbackUrl.length > 280000) {
            reject(new Error('Imagem muito pesada mesmo após compressão. Utilize uma foto menor ou insira uma URL.'));
            return;
          }
          resolve(fallbackUrl);
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Validates that an uploaded video file has duration <= 30 seconds and fits safely.
 */
export async function validateAndReadVideoFile(file: File): Promise<{ url: string; duration: number }> {
  if (!file.type.startsWith('video/')) {
    throw new Error('Selecione um arquivo de vídeo válido (MP4, WebM ou MOV).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const duration = await new Promise<number>((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        resolve(video.duration || 0);
      };
      video.onerror = () => reject(new Error('Não foi possível ler os metadados do vídeo.'));
      video.src = objectUrl;
    });

    if (duration > 30.5) {
      throw new Error(`O vídeo possui ${Math.ceil(duration)}s. A duração máxima permitida é de 30 segundos.`);
    }

    if (file.size > 300 * 1024) {
      throw new Error(
        'Para salvar vídeo diretamente sem servidor de mídia externo, o arquivo deve ter até 300 KB (ou informe a URL direta do vídeo MP4).'
      );
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Falha ao ler arquivo de vídeo.'));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });

    return { url: dataUrl, duration };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
