import React from 'react';
import { knownGifHost } from './gif-message.js';
import { searchAttachmentKind } from './message-search.js';
import { isVoiceMessage } from './voice-message-format.js';
import './search-attachment.css';

const labels = { image: 'Image attachment', gif: 'GIF', video: 'Video attachment', audio: 'Audio attachment', file: 'File attachment' };

export function SearchAttachment({ message }) {
  const [failed, setFailed] = React.useState(false);
  const kind = searchAttachmentKind(message);
  if (!kind) return null;
  if (!failed && (kind === 'image' || kind === 'gif') && knownGifHost(message.imageUrl)) {
    return <img className="search-attachment-preview" src={message.imageUrl}
      alt={labels[kind]} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
  }
  return <span className="search-attachment-label">{isVoiceMessage(message.imageUrl) ? 'Voice message' : labels[kind]}</span>;
}
