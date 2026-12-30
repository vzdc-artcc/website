// files are stored on UploadThing and only their key is saved
export const getFileUrl = (key: string) => `https://utfs.io/f/${key}`;

// no SVG, since it can contain scripts
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
const MAX_IMAGE_SIZE_MB = 8;

// checked in the browser before the upload and again on the server
export const getImageError = (image: File): string | null => {
    if (!IMAGE_TYPES.includes(image.type)) return 'Images must be PNG, JPEG, GIF or WebP files.';
    if (image.size === 0) return 'The image is empty.';
    if (image.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) return `Images must be smaller than ${MAX_IMAGE_SIZE_MB} MB.`;
    return null;
}
