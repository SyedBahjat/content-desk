const MAX_SIDE = 1_600; // plenty for LinkedIn and email, and small enough to save in the browser
const MAX_FILE_BYTES = 20_000_000;
const JPEG_QUALITY = 0.85;

/** Shrink a chosen picture and return it as a data URL. It never leaves the browser. */
export async function readImage(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new Error('That image is over 20 MB. Choose a smaller one.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('That file could not be opened as an image. Use a JPG, PNG or WebP.');
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not read the image. Continue without it.');
  context.fillStyle = '#fff'; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}
