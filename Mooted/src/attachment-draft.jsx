import React from "react";
import {ChatMedia} from './chat-video.jsx';
import {isVideoMedia,isPdfMedia,isMp3Media} from './chat-media.js';
import { Eye, Pencil, Trash2, Check, X } from "lucide-react";

export default function AttachmentDraft({ attachment, onPreview, onRename, onRemove }) {
  const [renaming, setRenaming] = React.useState(false);
  const [name, setName] = React.useState(attachment.name);

  React.useEffect(() => {
    setName(attachment.name);
    setRenaming(false);
  }, [attachment.url, attachment.name]);

  const saveName = () => {
    const clean = name.trim().slice(0, 120);
    if (clean) onRename(clean);
    else setName(attachment.name);
    setRenaming(false);
  };

  return (
    <section className="attachment-draft" aria-label="Attachment ready to send">
      <div className="attachment-draft-card">
        <ChatMedia src={attachment.url} file={attachment.file} alt="Attachment preview" />
        <nav aria-label="Attachment actions">
          {!isVideoMedia(attachment.url,attachment.file)&&!isPdfMedia(attachment.url,attachment.file)&&!isMp3Media(attachment.url,attachment.file)&&<button type="button" title="Preview attachment" onClick={onPreview}>
            <Eye />
          </button>}
          <button
            type="button"
            title="Rename attachment"
            onClick={() => setRenaming(true)}
          >
            <Pencil />
          </button>
          <button
            type="button"
            className="danger"
            title="Remove attachment"
            onClick={onRemove}
          >
            <Trash2 />
          </button>
        </nav>
        {renaming ? (
          <form
            className="attachment-draft-rename"
            onSubmit={(event) => {
              event.preventDefault();
              saveName();
            }}
          >
            <input
              autoFocus
              value={name}
              maxLength="120"
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setName(attachment.name);
                  setRenaming(false);
                }
              }}
            />
            <button type="submit" title="Save filename"><Check /></button>
            <button
              type="button"
              title="Cancel rename"
              onClick={() => {
                setName(attachment.name);
                setRenaming(false);
              }}
            ><X /></button>
          </form>
        ) : (
          <span title={attachment.name}>{attachment.name}</span>
        )}
      </div>
    </section>
  );
}
