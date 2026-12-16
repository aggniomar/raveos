import { useRef, useState } from "react";
import { useToast } from "../context/ToastContext.jsx";
import { getErrorMessage, uploadImage } from "../services/uploadService.js";

function splitUrls(value) {
  return String(value || "")
    .split(/\n|,/)
    .map((url) => url.trim())
    .filter(Boolean);
}

export default function ImageUpload({
  value = "",
  onChange,
  multiple = false,
  help = "JPEG, PNG, WebP or GIF · max 5 MB",
}) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const urls = multiple ? splitUrls(value) : (value ? [value] : []);

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) {
      return;
    }
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const result = await uploadImage(file);
        if (result?.url) {
          uploaded.push(result.url);
        }
      }
      if (!uploaded.length) {
        toast.error("Could not upload the image");
        return;
      }
      if (multiple) {
        onChange([...urls, ...uploaded].join("\n"));
      } else {
        onChange(uploaded[0]);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not upload the image"));
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function removeAt(index) {
    if (multiple) {
      onChange(urls.filter((_, i) => i !== index).join("\n"));
      return;
    }
    onChange("");
  }

  return (
    <div className="image-upload">
      {urls.length > 0 && (
        <div className={`image-upload-thumbs${multiple ? " multiple" : ""}`}>
          {urls.map((url, index) => (
            <figure key={`${url}-${index}`} className="image-upload-thumb">
              <img src={url} alt="" />
              <button
                className="image-upload-remove"
                type="button"
                onClick={() => removeAt(index)}
                aria-label="Remove image"
              >
                Remove
              </button>
            </figure>
          ))}
        </div>
      )}
      <div className="image-upload-actions">
        <button
          className="btn secondary"
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading
            ? "Uploading..."
            : multiple
              ? urls.length
                ? "Add images"
                : "Upload images"
              : urls.length
                ? "Replace image"
                : "Upload image"}
        </button>
        {help && <small className="field-help">{help}</small>}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple={multiple}
        hidden
        onChange={(event) => handleFiles(event.target.files)}
      />
    </div>
  );
}
