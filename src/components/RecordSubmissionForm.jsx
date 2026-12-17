import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { submitRecord } from "../services/submissionService";

export default function RecordSubmissionForm() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const imageInputRef = useRef(null);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl("");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setStatus("");
    setImageUrl("");

    try {
      const result = await submitRecord({
        textData: { title, description },
        imageFile,
        role: user?.role,
        userInfo: user,
        onStatusChange: setStatus
      });
      setTitle("");
      setDescription("");
      setImageFile(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      setImageUrl(result.imageUrl || "");
    } catch (submitError) {
      setStatus("");
      setError(submitError.message || "The submission could not be saved.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-xl space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Create a submission</h2>
        <p className="mt-1 text-sm text-slate-600">Add text, an image, or both.</p>
      </div>

      <label className="block space-y-1 text-sm font-medium text-slate-700">
        Title
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2"
          maxLength={160}
        />
      </label>

      <label className="block space-y-1 text-sm font-medium text-slate-700">
        Description
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="min-h-28 w-full rounded-md border border-slate-300 px-3 py-2"
          maxLength={4000}
          rows={4}
        />
      </label>

      <label className="block space-y-1 text-sm font-medium text-slate-700">
        Image (optional, maximum 5 MB)
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={(event) => setImageFile(event.target.files?.[0] || null)}
          className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2"
        />
      </label>

      {previewUrl && <img src={previewUrl} alt="Selected image preview" className="max-h-64 rounded-lg object-contain" />}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {status && <p role="status" className="text-sm text-blue-700">{status}</p>}
      {imageUrl && (
        <p className="break-all text-sm text-green-700">
          Image uploaded: <a href={imageUrl} target="_blank" rel="noreferrer" className="underline">View Cloudinary image</a>
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || !user}
        className="rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? status || "Submitting..." : "Submit"}
      </button>
    </form>
  );
}
