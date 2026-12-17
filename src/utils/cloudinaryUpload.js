const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const CLOUDINARY_IMAGE_HOST = "res.cloudinary.com";

function validateImage(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Choose an image file.");
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Choose an image smaller than 5 MB.");
  }
}

function getCloudName() {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) {
    throw new Error("Configure the Cloudinary cloud name in .env.local.");
  }
  if (!/^[a-z0-9-]+$/i.test(cloudName)) {
    throw new Error("The Cloudinary cloud name is invalid.");
  }
  return cloudName;
}

function getUploadPreset() {
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
  if (!uploadPreset) {
    throw new Error("Configure the unsigned Cloudinary upload preset in .env.local.");
  }
  return uploadPreset;
}

export async function uploadImageToCloudinary(file, options = {}) {
  validateImage(file);

  const cloudName = getCloudName();
  const uploadPreset = getUploadPreset();

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  if (options.folder) {
    formData.append("folder", options.folder);
  }

  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: formData
    });
  } catch (error) {
    throw new Error(`Cloudinary upload could not be reached: ${error.message}`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Cloudinary returned an invalid upload response.");
  }
  if (!response.ok) {
    throw new Error(result.error?.message || `Cloudinary upload failed (${response.status}).`);
  }
  if (typeof result.secure_url !== "string" || typeof result.public_id !== "string") {
    throw new Error("Cloudinary did not return the image URL and public ID.");
  }

  const imageUrl = new URL(result.secure_url);
  if (imageUrl.protocol !== "https:" || imageUrl.hostname !== CLOUDINARY_IMAGE_HOST) {
    throw new Error("Cloudinary returned an unexpected image URL.");
  }
  return { publicId: result.public_id, url: imageUrl.toString() };
}

export async function uploadProfileImage(file) {
  const { url: uploadedImageUrl } = await uploadImageToCloudinary(file);
  const imageUrl = new URL(uploadedImageUrl);
  const path = imageUrl.pathname;
  const uploadMarker = "/upload/";
  if (!path.includes(uploadMarker)) {
    throw new Error("Cloudinary returned an invalid image URL.");
  }

  imageUrl.pathname = path.replace(
    uploadMarker,
    `${uploadMarker}c_fill,g_face,h_500,w_500,q_auto,f_auto/`
  );
  return imageUrl.toString();
}

export async function uploadPaymentReceipt(file, paymentId) {
  validateImage(file);
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP payment receipt.");
  }
  if (!/^[A-Za-z0-9_-]{10,150}$/.test(paymentId || "")) {
    throw new Error("This payment receipt reference is invalid.");
  }

  const { publicId, url } = await uploadImageToCloudinary(file, {
    folder: `paymentProofs/${paymentId}`
  });

  return {
    publicId,
    url
  };
}

export async function uploadTextbookPdf(file, options = {}) {
  if (!file || file.type !== "application/pdf") {
    throw new Error("Choose a PDF textbook file.");
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error("Choose a PDF smaller than 25 MB.");
  }

  const cloudName = getCloudName();
  const uploadPreset = getUploadPreset();
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  if (options.folder) formData.append("folder", options.folder);

  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`, {
      method: "POST",
      body: formData
    });
  } catch (error) {
    throw new Error(`Cloudinary upload could not be reached: ${error.message}`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Cloudinary returned an invalid upload response.");
  }
  if (!response.ok) {
    throw new Error(result.error?.message || `Cloudinary upload failed (${response.status}).`);
  }
  if (typeof result.secure_url !== "string" || typeof result.public_id !== "string") {
    throw new Error("Cloudinary did not return the PDF URL and public ID.");
  }
  return { publicId: result.public_id, url: result.secure_url };
}

