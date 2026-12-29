// The Blog tab on a big profile (server: src/profile-blog-api.js).
import React from 'react';
import {Flag, Heart, NotebookPen, Pencil, Trash2} from 'lucide-react';
import MessageMarkdown from './message-markdown.jsx';
import {confirmDeletion} from './channel-delete-confirm.jsx';
import {shortAge} from './dm-preview.js';
import {localDate} from './local-date.js';
import './profile-blog.css';

const MAX = 500;
async function request(method, url, body) {
  const response = await fetch(url, {method, headers: {'Content-Type': 'application/json'}, body: body && JSON.stringify(body)}).catch(() => null);
  const data = response?.status === 204 ? {} : await response?.json().catch(() => null);
  if (!response?.ok) throw Error(data?.error || 'Something went wrong. Check your connection and try again.');
  return data;
}
const when = value => { const age = shortAge(value); return age === 'now' ? 'Just now' : age + ' ago'; };

function Writer({value = '', label, action, onSave, onCancel}) {
  const [text, setText] = React.useState(value), [busy, setBusy] = React.useState(false), [error, setError] = React.useState(''), box = React.useRef(null);
  React.useLayoutEffect(() => { const area = box.current; area.style.height = 'auto'; area.style.height = Math.min(area.scrollHeight + 2, 240) + 'px'; }, [text]);
  const send = async event => {
    event?.preventDefault(); if (busy || !text.trim()) return;
    setBusy(true); setError('');
    try { await onSave(text); if (!onCancel) setText(''); } catch (problem) { setError(problem.message); }
    setBusy(false);
  };
  return <form className="pb-writer" onSubmit={send}>
    <textarea ref={box} rows={2} autoFocus={Boolean(onCancel)} value={text} maxLength={MAX} placeholder="What's on your mind?" aria-label={label} onChange={event => setText(event.target.value)}
      onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) send(event); if (event.key === 'Escape' && onCancel) { event.stopPropagation(); onCancel(); } }}/>
    <footer><small className={text.length > MAX - 50 ? 'is-near' : ''}>{text.length} / {MAX}</small>{onCancel && <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>}<button type="submit" className="is-main" disabled={busy || !text.trim()}>{busy ? 'Saving…' : action}</button></footer>
    {error && <p className="pb-error" role="alert">{error}</p>}
  </form>;
}

export function ProfileBlog({member, Avatar}) {
  const [state, setState] = React.useState({loading: true, posts: [], more: false, staff: false}), [editing, setEditing] = React.useState(null), [error, setError] = React.useState(''), [busy, setBusy] = React.useState(false);
  const url = `/api/users/${encodeURIComponent(member.id)}/posts`, own = Boolean(member.self);
  React.useEffect(() => {
    let active = true;
    request('GET', url).then(data => active && setState({loading: false, posts: data.posts, more: data.more, staff: Boolean(data.staff)})).catch(problem => { if (active) { setError(problem.message); setState(value => ({...value, loading: false})); } });
    return () => { active = false; };
  }, [url]);
  const attempt = async job => { setError(''); try { await job(); } catch (problem) { setError(problem.message); } };
  const replace = post => setState(value => ({...value, posts: value.posts.map(item => item.id === post.id ? post : item)}));
  const more = () => attempt(async () => { setBusy(true); try { const data = await request('GET', `${url}?before=${state.posts.at(-1).id}`); setState(value => ({...value, posts: [...value.posts, ...data.posts.filter(post => !value.posts.some(item => item.id === post.id))], more: data.more})); } finally { setBusy(false); } });
  const like = post => attempt(async () => replace((await request(post.liked ? 'DELETE' : 'PUT', `/api/posts/${post.id}/like`)).post));
  const remove = async post => {
    if (!await confirmDeletion({title: 'Delete post', text: own ? 'Are you sure you want to delete this post? You can’t undo this.' : `Delete this post by ${member.displayName}? This can’t be undone.`})) return;
    attempt(async () => { await request('DELETE', own ? `/api/me/posts/${post.id}` : `/api/staff/posts/${post.id}`); setState(value => ({...value, posts: value.posts.filter(item => item.id !== post.id)})); });
  };
  const report = post => window.dispatchEvent(new CustomEvent('mooted-report-target', {detail: {profilePostId: post.id, reportedUserId: member.id, targetName: member.displayName, targetContent: post.content, title: 'Report post'}}));
  if (state.loading) return <p className="full-profile-mutual-status" role="status">Loading posts…</p>;
  return <div className="profile-blog">
    {own && <Writer label="New post" action="Post" onSave={async text => { const {post} = await request('POST', '/api/me/posts', {content: text}); setState(value => ({...value, posts: [post, ...value.posts]})); }}/>}
    {error && <p className="pb-error" role="alert">{error}</p>}
    {state.posts.map(post => <article key={post.id} className="pb-post">
      <Avatar user={member} className="app-avatar pb-avatar"/>
      <div><header><b>{member.displayName}</b><time dateTime={localDate(post.createdAt).toISOString()} title={localDate(post.createdAt).toLocaleString('en-GB', {dateStyle: 'long', timeStyle: 'short'})}>{when(post.createdAt)}{post.editedAt && ' · edited'}</time></header>
        {editing === post.id ? <Writer value={post.content} label="Edit post" action="Save" onCancel={() => setEditing(null)} onSave={async text => { replace((await request('PATCH', `/api/me/posts/${post.id}`, {content: text})).post); setEditing(null); }}/>
          : <><div className="pb-text"><MessageMarkdown text={post.content}/></div>
            <footer><button type="button" className={'pb-like' + (post.liked ? ' is-liked' : '')} aria-pressed={post.liked} aria-label={`${post.liked ? 'Unlike' : 'Like'}, ${post.likes} ${post.likes === 1 ? 'like' : 'likes'}`} onClick={() => like(post)}><Heart aria-hidden="true" fill={post.liked ? 'currentColor' : 'none'}/>{post.likes > 0 && post.likes.toLocaleString('en-GB')}</button>
              <span>{own && <button type="button" title="Edit" aria-label="Edit post" onClick={() => setEditing(post.id)}><Pencil aria-hidden="true"/></button>}
                {!own && <button type="button" title="Report" aria-label="Report post" onClick={() => report(post)}><Flag aria-hidden="true"/></button>}
                {(own || state.staff) && <button type="button" title="Delete" aria-label="Delete post" onClick={() => remove(post)}><Trash2 aria-hidden="true"/></button>}</span></footer></>}
      </div></article>)}
    {state.more && <button type="button" className="pb-more" disabled={busy} onClick={more}>{busy ? 'Loading…' : 'Show older posts'}</button>}
    {!state.posts.length && !error && <div className="recent-games-empty"><NotebookPen aria-hidden="true"/><b>No posts yet</b><p>{own ? 'Write your first post above. People who can see your full profile can read it.' : `When ${member.displayName} posts something, it shows up here.`}</p></div>}
  </div>;
}
