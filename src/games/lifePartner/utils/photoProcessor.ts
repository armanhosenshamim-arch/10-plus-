const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
const TARGET_SIZE_PX = 360;

export function processUploadedPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WEBP).'));
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      reject(new Error('Image is too large. Please choose a photo under 15 MB.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const width = img.naturalWidth || TARGET_SIZE_PX;
        const height = img.naturalHeight || TARGET_SIZE_PX;
        const scale = Math.min(1, TARGET_SIZE_PX / Math.max(width, height));
        const outW = Math.max(1, Math.round(width * scale));
        const outH = Math.max(1, Math.round(height * scale));

        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Could not process the selected photo.'));
          return;
        }

        ctx.drawImage(img, 0, 0, outW, outH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not prepare the selected photo.'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to read that image file. Please try another photo.'));
    };

    img.src = objectUrl;
  });
}
