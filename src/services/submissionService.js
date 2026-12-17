import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase.js";
import { uploadImageToCloudinary } from "../utils/cloudinaryUpload";

function hasMeaningfulValue(value) {
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.some(hasMeaningfulValue);
  if (value && typeof value === "object") return Object.values(value).some(hasMeaningfulValue);
  return false;
}

function removeUndefinedValues(value) {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return value.map(removeUndefinedValues).filter((entry) => entry !== undefined);
  }
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entry]) => entry !== undefined)
        .map(([key, entry]) => [key, removeUndefinedValues(entry)])
    );
  }
  return value;
}

export async function submitRecord({
  textData = {},
  imageFile = null,
  role,
  userInfo = {},
  onStatusChange
}) {
  if (!role || !["admin", "student"].includes(role)) {
    throw new Error("A valid admin or student role is required.");
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("Sign in before submitting a record.");
  }
  if (!textData || typeof textData !== "object" || Array.isArray(textData)) {
    throw new Error("Text data must be an object.");
  }

  const fields = removeUndefinedValues(textData);
  const hasText = hasMeaningfulValue(fields);
  if (!hasText && !imageFile) {
    throw new Error("Enter some text or choose an image before submitting.");
  }

  let image = { publicId: null, url: null };
  if (imageFile) {
    onStatusChange?.("Uploading image...");
    image = await uploadImageToCloudinary(imageFile);
  }

  if (!hasText) {
    onStatusChange?.("Submission complete.");
    return {
      ...image,
      imageUrl: image.url,
      cloudinaryPublicId: image.publicId,
      recordId: null,
      savedToFirestore: false
    };
  }

  onStatusChange?.("Saving record...");
  const record = {
    fields,
    role,
    userId: currentUser.uid,
    userName: (userInfo?.name || currentUser.displayName || "").slice(0, 100),
    userEmail: (currentUser.email || "").slice(0, 254),
    imageUrl: image.url,
    cloudinaryPublicId: image.publicId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    const saved = await addDoc(collection(db, "submissions"), record);
    onStatusChange?.("Submission complete.");
    return {
      ...image,
      imageUrl: image.url,
      cloudinaryPublicId: image.publicId,
      recordId: saved.id,
      savedToFirestore: true
    };
  } catch (error) {
    if (imageFile) {
      throw new Error(`The image uploaded, but Firestore could not save the record: ${error.message}`);
    }
    throw error;
  }
}
