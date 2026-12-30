// The image viewer and the menu on images.
import React from 'react';
import {createPortal} from 'react-dom';
import {X, Download, Copy, Link2} from 'lucide-react';
import {copyImagePixels} from '../copy-image.js';
import {ChatMedia} from '../chat-video.jsx';

const fullImageUrl = (src) => new URL(src, window.location.origin).href;
const copyImageUrl = (src) => navigator.clipboard?.writeText(fullImageUrl(src));
const copyImage=async src=>{try{await copyImagePixels(src)}catch(error){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:error.message||'Could not copy image.',tone:'warning'}}))}};
const saveImage = async (src) => {
  // connect-src allows only this origin, so a remote image (e.g. a GIF) opens in a new tab instead.
  const response = await fetch(src).catch(() => null);
  if (!response) { window.open(src, "_blank", "noopener,noreferrer"); return; }
  if (!response.ok) return;
  const blob = await response.blob(),
    objectUrl = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = objectUrl;
  link.download =
    decodeURIComponent(
      new URL(src, window.location.origin).pathname.split("/").pop(),
    ) || "mooted-image";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

export function ImageContextMenu({ src, position, onClose }) {
  const menuRef = React.useRef(null);
  React.useEffect(() => {
    const dismiss = event => { if (!menuRef.current?.contains(event.target)) onClose(); };
    const key = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('keydown', key);
    window.addEventListener('blur', onClose);
    return () => { document.removeEventListener('pointerdown', dismiss, true); document.removeEventListener('keydown', key); window.removeEventListener('blur', onClose); };
  }, [onClose]);
  return (
    <div
      className="image-context-menu"
      ref={menuRef}
      style={position}
      onMouseDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <button
        onClick={async () => {
          onClose();
          await copyImage(src);
        }}
      >
        <Copy />
        Copy image
      </button>
      <button
        onClick={async () => {
          onClose();
          await saveImage(src);
        }}
      >
        <Download />
        Save image as
      </button>
      <hr />
      <button
        onClick={async () => {
          onClose();
          await copyImageUrl(src);
        }}
      >
        <Link2 />
        Copy image URL
      </button>
    </div>
  );
}

export function ImageLightbox({ src, onClose }) {
  const [zoom, setZoom] = React.useState(1),
    [menu, setMenu] = React.useState(null);
  React.useEffect(() => {
    setZoom(1);
    setMenu(null);
  }, [src]);
  React.useEffect(() => {
    // Caught first, so Escape closes only the picture and not the profile or page under it.
    const close = (event) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", close, true);
    return () => window.removeEventListener("keydown", close, true);
  }, [onClose]);
  return createPortal(
    <div
      className="image-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
        setMenu(null);
      }}
    >
      <ChatMedia
        src={src}
        alt="Image preview"
        style={{ transform: `scale(${zoom})` }}
        onMouseDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setMenu({
            left: Math.max(8, Math.min(event.clientX, window.innerWidth - 222)),
            top: Math.max(8, Math.min(event.clientY, window.innerHeight - 154)),
          });
        }}
      />
      <div className="image-lightbox-tools">
        <button
          title="Zoom out"
          onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}
        >
          −
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button
          title="Zoom in"
          onClick={() => setZoom((value) => Math.min(3, value + 0.25))}
        >
          +
        </button>
        <i />
        <button title="Copy image" onClick={() => copyImage(src)}>
          <Copy />
        </button>
        <button title="Save image as" onClick={() => saveImage(src)}>
          <Download />
        </button>
        <button title="Copy image URL" onClick={() => copyImageUrl(src)}>
          <Link2 />
        </button>
      </div>
      <button className="image-lightbox-close" title="Close" onClick={onClose}>
        <X />
      </button>
      {menu && (
        <ImageContextMenu
          src={src}
          position={menu}
          onClose={() => setMenu(null)}
        />
      )}
    </div>,
    document.body,
  );
}
