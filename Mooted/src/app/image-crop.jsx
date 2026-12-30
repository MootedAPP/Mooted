// Cropping a picture before it is uploaded.
import React from 'react';
import {X} from 'lucide-react';
import {hasWebpAnimation} from '../gif-hover.jsx';

export function CommunityImageCropModal({ file, type, onCancel, onDone, iconLabel="server icon" }) {
  const [preview,setPreview]=React.useState(null);
  const ready=preview?.file===file;
  const animated=ready&&preview.animated;
  const wide = type === "invite", banner = wide || type === "banner", bannerLabel = wide ? "invite background" : "banner",
    aspect = banner ? 16 / 9 : 1,
    outputWidth = wide ? 1920 : banner ? 960 : 512,
    outputHeight = wide ? 1080 : banner ? 540 : 512,
    canvasRef = React.useRef(null),
    imageRef = React.useRef(null),
    dragRef = React.useRef(null);
  const [zoom, setZoom] = React.useState(1),
    [offset, setOffset] = React.useState({ x: 0, y: 0 });
  React.useEffect(() => {
    const image = new window.Image(),
      url = URL.createObjectURL(file);
    let active = true;
    image.onload = async () => {
      const animated = file.type === "image/gif" ||
        (file.type === "image/webp" && hasWebpAnimation(await file.slice(0, 21).arrayBuffer().catch(() => null)));
      if (!active) return;
      imageRef.current = image;
      setPreview({file,url,animated});
    };
    image.src = url;
    return () => { active=false; URL.revokeObjectURL(url); };
  }, [file]);
  const cropRect = React.useCallback(() => {
    const image = imageRef.current;
    if (!image) return null;
    const imageAspect = image.naturalWidth / image.naturalHeight;
    let baseWidth, baseHeight;
    if (imageAspect > aspect) {
      baseHeight = image.naturalHeight;
      baseWidth = baseHeight * aspect;
    } else {
      baseWidth = image.naturalWidth;
      baseHeight = baseWidth / aspect;
    }
    const width = baseWidth / zoom,
      height = baseHeight / zoom,
      maxX = (image.naturalWidth - width) / 2,
      maxY = (image.naturalHeight - height) / 2;
    return {
      x: (image.naturalWidth - width) / 2 + offset.x * maxX,
      y: (image.naturalHeight - height) / 2 + offset.y * maxY,
      width,
      height,
    };
  }, [aspect, zoom, offset]);
  React.useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current,
      context = canvas?.getContext("2d"),
      rect = cropRect();
    if (!canvas || !context || !rect) return;
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    context.clearRect(0, 0, outputWidth, outputHeight);
    context.drawImage(
      imageRef.current,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      0,
      0,
      outputWidth,
      outputHeight,
    );
  }, [ready, cropRect, outputWidth, outputHeight]);
  const pointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, offset };
  };
  const pointerMove = (event) => {
    if (!dragRef.current) return;
    const bounds = event.currentTarget.getBoundingClientRect(),
      dx = (event.clientX - dragRef.current.x) / Math.max(1, bounds.width),
      dy = (event.clientY - dragRef.current.y) / Math.max(1, bounds.height);
    setOffset({
      x: Math.max(-1, Math.min(1, dragRef.current.offset.x - dx * 2)),
      y: Math.max(-1, Math.min(1, dragRef.current.offset.y - dy * 2)),
    });
  };
  const finish = () => {
    if(animated){onDone(file);return}
    canvasRef.current.toBlob(
      (blob) =>
        blob &&
        onDone(
          new File([blob], `${type}-${Date.now()}.webp`, {
            type: "image/webp",
          }),
        ),
      "image/webp",
      0.9,
    );
  };
  return (
    <div
      className="community-crop-shade"
      onMouseDown={(event) =>
        event.target === event.currentTarget && onCancel()
      }
    >
      <section className={`community-crop-modal${banner ? " banner" : ""}`}>
        <header>
          <h2>{animated?"Preview":"Crop"} {banner ? bannerLabel : iconLabel}</h2>
          <button type="button" onClick={onCancel}>
            <X />
          </button>
        </header>
        <p>
          {animated?"Your image stays animated and is fitted automatically when saved.":<>Drag to reposition your {banner ? bannerLabel : iconLabel} and use
          the controls to adjust the crop.</>}
        </p>
        <div
          className={`community-crop-stage${banner ? " banner" : ""}`}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={() => (dragRef.current = null)}
          onPointerCancel={() => (dragRef.current = null)}
        >
          <canvas ref={canvasRef} hidden={animated} style={animated?{display:"none"}:undefined} />
          {animated&&<img src={preview.url} alt="Animated image preview" draggable={false} style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>}
          {!ready && <span>Loading image…</span>}
        </div>
        <div className="community-crop-controls" hidden={animated} style={animated?{display:"none"}:undefined}>
          <label>
            <b>Zoom</b>
            <input
              type="range"
              min="1"
              max="3"
              step=".01"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            />
          </label>
          <label>
            <b>Height</b>
            <input
              type="range"
              min="-1"
              max="1"
              step=".01"
              value={offset.y}
              onChange={(event) =>
                setOffset((current) => ({
                  ...current,
                  y: Number(event.target.value),
                }))
              }
            />
          </label>
          <button
            type="button"
            title="Reset crop"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            ↻
          </button>
        </div>
        <footer>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            Reset
          </button>
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" onClick={() => onDone(file)}>
            Skip cropping
          </button>
          <button
            type="button"
            className="primary"
            disabled={!ready}
            onClick={finish}
          >
            Save {banner ? bannerLabel : "icon"}
          </button>
        </footer>
      </section>
    </div>
  );
}
