import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

// configure cloudinary
function ensureCloudinaryConfigured() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud_name || !api_key || !api_secret) {
    throw new Error("Image upload failed: Cloudinary credentials are not configured.");
  }
  cloudinary.config({ cloud_name, api_key, api_secret });
}

function removeLocalFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.warn("Failed to remove temporary upload file:", err?.message || err);
  }
}

// to upload files to cloudinary
export async function uploadToCloudinary(filePath, folder = "Doctor") {
  try {
    ensureCloudinaryConfigured();
    if (!filePath) {
      throw new Error("Image upload failed: No file path provided.");
    }
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: "image",
    });
    return result;
  } catch (err) {
    console.error("Cloudinary upload error", err?.message || err);
    throw new Error(err?.message?.startsWith("Image upload failed") ? err.message : `Image upload failed: ${err?.message || "unknown error"}`);
  } finally {
    removeLocalFile(filePath);
  }
}

// to delete an image that is present in cloudinary if user removes from the UI
export async function deleteFromCloudinary(publicId) {
  try {
    if (!publicId) return;
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error("Cloudinary delete error", err?.message || err);
    throw err;
  }
}

export default cloudinary;
