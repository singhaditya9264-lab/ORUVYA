import { useRef, useState } from "react";
import { deleteVendorImage, uploadVendorImages } from "../../api/vendorApi";
import { apiError } from "../../lib/format";

export const VendorPhotos = ({ vendor, onChange }) => {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await uploadVendorImages(files);
      onChange(data.data);
    } catch (err) {
      setError(apiError(err, "Upload failed"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (publicId) => {
    if (!window.confirm("Delete this photo?")) return;
    try {
      const { data } = await deleteVendorImage(publicId);
      onChange(data.data);
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <div className="card">
      <h3>Portfolio photos ({vendor.images.length}/12)</h3>
      <p className="muted" style={{ marginBottom: 14 }}>The first photo is your cover image. JPG, PNG or WEBP up to 5 MB each.</p>

      {vendor.images.length > 0 && (
        <div className="photo-grid">
          {vendor.images.map((img) => (
            <div className="photo" key={img.publicId}>
              <img src={img.url} alt="" />
              <button onClick={() => remove(img.publicId)} aria-label="Delete photo">✕</button>
            </div>
          ))}
        </div>
      )}

      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={upload} />
      <button className="btn" disabled={busy || vendor.images.length >= 12} onClick={() => input.current.click()}>
        {busy ? "Uploading…" : "+ Upload photos"}
      </button>
      {error && <p className="err-text" style={{ marginTop: 12 }}>{error}</p>}
    </div>
  );
};
