const FALLBACK_COVER = "/assets/default-cover.svg";

export function getYouTubeVideoId(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let id = "";
    if (host === "youtu.be") id = url.pathname.split("/").filter(Boolean)[0] || "";
    else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      id = url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/)?.[1] || "";
    }
    return /^[\w-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}

export function getYouTubeEmbedUrl(value) {
  const videoId = getYouTubeVideoId(value);
  return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
}

export function getYouTubeThumbnailUrl(value) {
  const videoId = getYouTubeVideoId(value);
  return videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : FALLBACK_COVER;
}

export function getDriveFileId(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.hostname.toLowerCase() !== "drive.google.com") return "";
    return url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || url.searchParams.get("id") || "";
  } catch {
    return "";
  }
}

export function getDrivePreviewUrl(value) {
  const fileId = getDriveFileId(value);
  return fileId ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview` : "";
}

export function getDriveDownloadUrl(value) {
  const fileId = getDriveFileId(value);
  return fileId ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}` : "";
}

export function getCloudinaryPdfDownloadUrl(value) {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (!/^https:\/\/res\.cloudinary\.com\/[^/]+\/raw\/upload\//i.test(url)) return "";
  return url.replace("/raw/upload/", "/raw/upload/fl_attachment/");
}

export function isLocalAssetPath(value) {
  return typeof value === "string" && value.startsWith("/assets/") &&
    !value.startsWith("//") && !value.includes("..") && !/[?#]/.test(value);
}

export function handleLocalImageError(event) {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied) return;
  image.dataset.fallbackApplied = "true";
  image.src = FALLBACK_COVER;
}
