// ✦ NEW FILE
import { useEffect } from "react";
import { FaTimes } from "react-icons/fa";

const ImageLightbox = ({ src, onClose }) => {
  // close when Esc is pressed
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)" }}
      onClick={onClose}   // click on the dark area closes it
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-9 h-9 rounded-xl flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
        style={{ background: "rgba(255,255,255,0.08)", border: "0.5px solid rgba(255,255,255,0.15)" }}
      >
        <FaTimes size={14} />
      </button>

      <img
        src={src}
        alt="preview"
        className="max-w-full max-h-[85vh] rounded-2xl object-contain"
        style={{ border: "0.5px solid rgba(124,58,237,0.35)", boxShadow: "0 24px 64px rgba(0,0,0,0.6)" }}
        onClick={(e) => e.stopPropagation()}   // clicking the image itself doesn't close
      />
    </div>
  );
};

export default ImageLightbox;