import { v2 as cloudinary } from 'cloudinary';

let configured = false;

export const configureCloudinary = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    console.warn('[Cloudinary] Missing credentials in .env — artwork uploads will return a clear configuration error.');
    return false;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  configured = true;
  console.log('[Cloudinary] Configured successfully');
  return true;
};

export const isCloudinaryConfigured = () => {
  if (configured) return true;
  return configureCloudinary();
};

export default cloudinary;
