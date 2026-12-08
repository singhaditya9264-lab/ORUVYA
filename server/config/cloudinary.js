import { v2 as cloudinary } from "cloudinary";

// Reads CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET lazily so dotenv has run.
export const getCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
};
