import React from 'react';
import { ArrowLeft, Heart, Search, Star, TrendingUp, X } from 'lucide-react';
import { HoverGif } from './gif-hover.jsx';
import { setGifFavouriteLocally,loadGifFavourites,subscribeGifFavourites } from './gif-favourites.js';

// GIF tab of the composer picker (Day 2, task 17). A landing view of tiles (Favourites, Trending,
// then categories) leads into result lists; typing in the search box always shows search results.
export const GIF_PROVIDER = 'KLIPY';
const GIF_CATEGORIES = ['love', 'happy', 'cry', 'yes', 'no', 'lol', 'wow', 'dance', 'thank you', 'hello'];

// First pages are cached for the session, so tile previews and the list they open share one request.
// Failures are kept for a short while so reopening the picker doesn't hammer an unconfigured API.
const pageCache = new Map();
const FAILURE_TTL = 30_000;
function fetchGifPage(term) {
  const cached = pageCache.get(term);
  if (cached && (!cached.failedAt || Date.now() - cached.failedAt < FAILURE_TTL)) return cached.promise;
  const entry = {};
  entry.promise = fetch(`/api/gifs?${new URLSearchParams(term ? { q: term } : {})}`)
    .then(async (response) => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.error || 'GIFs could not be loaded.');
        error.status = response.status;
        throw error;
      }
      return { gifs: data.gifs || [], next: data.next || '' };
    })
    .catch((error) => {
      entry.failedAt = Date.now();
      throw error;
    });
  pageCache.set(term, entry);
  return entry.promise;
}

function useTilePreviews() {
  const [previews, setPreviews] = React.useState({});
  React.useEffect(() => {
    let live = true;
    const set = (term, gif) => live && gif && setPreviews((current) => ({ ...current, [term]: gif.previewUrl || gif.url }));
    fetchGifPage('')
      .then((page) => {
        set('', page.gifs[0]);
        GIF_CATEGORIES.forEach((term) => fetchGifPage(term).then((result) => set(term, result.gifs[0])).catch(() => {}));
      })
      // Trending failed (e.g. 503: KLIPY isn't configured) - categories would fail too, so tiles stay solid.
      .catch(() => {});
    return () => { live = false; };
  }, []);
  return previews;
}

function GifTile({ className = '', preview, label, icon, onClick }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <button type="button" className={`mooted-gif-tile ${className}${preview && !failed ? ' has-preview' : ''}`} onClick={onClick}>
      {preview && !failed && <HoverGif src={preview} hoverTarget=".mooted-gif-tile" alt="" loading="lazy" onError={() => setFailed(true)} />}
      <span>{icon}{label}</span>
    </button>
  );
}

function GifLanding({ onOpen }) {
  const previews = useTilePreviews();
  return (
    <div className="mooted-gif-tiles">
      <GifTile className="mooted-gif-tile-favourites" label="Favourites" icon={<Star fill="currentColor" />} onClick={(event) => onOpen('favourites', event)} />
      <GifTile className="mooted-gif-tile-trending" preview={previews['']} label="Trending GIFs" icon={<TrendingUp />} onClick={(event) => onOpen('trending', event)} />
      {GIF_CATEGORIES.map((term, index) => (
        <GifTile key={term} className={`mooted-gif-tile-category tone-${index % 5}`} preview={previews[term]} label={term} onClick={(event) => onOpen(term, event)} />
      ))}
    </div>
  );
}

export function GifBrowser({ onPick }) {
  const requestRevision = React.useRef(0), scrollRef = React.useRef(null);
  const [query, setQuery] = React.useState(''),
    [debounced, setDebounced] = React.useState(''),
    // null = landing tiles, 'favourites', 'trending' or a category search term.
    [view, setView] = React.useState(null),
    [gifs, setGifs] = React.useState([]),
    [favourites, setFavourites] = React.useState([]),
    [next, setNext] = React.useState(''),
    [loading, setLoading] = React.useState(false),
    [loadingMore, setLoadingMore] = React.useState(false),
    [error, setError] = React.useState('');
  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);
  const favouritesOnly = !debounced && view === 'favourites';
  const term = debounced || (view && view !== 'favourites' && view !== 'trending' ? view : '');
  const listing = Boolean(debounced) || (view !== null && view !== 'favourites');
  const load = React.useCallback(async (position = '', append = false) => {
    const revision = ++requestRevision.current;
    append ? setLoadingMore(true) : setLoading(true);
    setError('');
    try {
      let page;
      if (position) {
        const params = new URLSearchParams();
        if (term) params.set('q', term);
        params.set('pos', position);
        const response = await fetch(`/api/gifs?${params}`), data = await response.json();
        if (!response.ok) throw new Error(data.error || 'GIFs could not be loaded.');
        page = { gifs: data.gifs || [], next: data.next || '' };
      } else page = await fetchGifPage(term);
      if (revision !== requestRevision.current) return;
      setGifs((current) => Array.from(new Map((append ? [...current, ...page.gifs] : page.gifs).map((gif) => [gif.id, gif])).values()));
      setNext(page.next);
    } catch (reason) {
      if (revision === requestRevision.current) setError(reason.message);
    } finally {
      if (revision === requestRevision.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [term]);
  React.useLayoutEffect(() => {
    if (!listing) { requestRevision.current++; setGifs([]); setNext(''); setLoading(false); setError(''); return; }
    setGifs([]);
    load();
  }, [listing, load]);
  React.useEffect(() => {
    const unsubscribe=subscribeGifFavourites(setFavourites);
    loadGifFavourites({force:true}).then(setFavourites);
    return unsubscribe;
  }, []);
  // Opening a tile with the keyboard removes the tile, so the keyboard goes on to the first GIF in it.
  const enterList = React.useRef(false);
  React.useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [view, debounced]);
  React.useEffect(() => {
    if (!enterList.current || view === null || loading) return;
    const first = scrollRef.current?.querySelector('.mooted-gif-grid:not(.mooted-gif-loading)>button');
    if (first) { enterList.current = false; first.focus({ preventScroll: true }); }
  }, [view, loading, gifs, favourites]);
  const toggleFavourite = async (gif) => {
    const active = favourites.some((item) => item.id === gif.id);
    setFavourites((current) => (active ? current.filter((item) => item.id !== gif.id) : [gif, ...current]));
    const response = await fetch(`/api/gifs/favourites/${encodeURIComponent(gif.id)}`, {
      method: active ? 'DELETE' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: active ? undefined : JSON.stringify(gif),
    }).catch(() => null);
    if (!response?.ok) setFavourites((current) => (active ? [gif, ...current] : current.filter((item) => item.id !== gif.id)));
    else setGifFavouriteLocally(gif, !active);
  };
  const visibleGifs = favouritesOnly ? favourites : gifs;
  const title = debounced ? `GIF results for “${debounced}”` : view === 'favourites' ? 'Favourite GIFs' : view === 'trending' ? 'Trending GIFs' : view;
  const landing = !debounced && view === null;
  return (
    <section className={`mooted-gif-browser${landing ? ' is-landing' : ''}`}>
      <label className="mooted-gif-search">
        <Search />
        <input
          autoFocus={!window.matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${GIF_PROVIDER}`}
        />
        {query && (
          <button type="button" title="Clear search" aria-label="Clear search" onClick={() => setQuery('')}>
            <X />
          </button>
        )}
      </label>
      {!landing && (
        <div className="mooted-gif-heading">
          {!debounced && (
            <button type="button" className="mooted-gif-back" title="Back" aria-label="Back" onClick={() => setView(null)}>
              <ArrowLeft />
            </button>
          )}
          <b>{title}</b>
          <span>Powered by {GIF_PROVIDER}</span>
        </div>
      )}
      <div className="mooted-gif-scroll" ref={scrollRef}>
        {landing ? (
          <GifLanding onOpen={(next, event) => { if (event?.detail === 0) { enterList.current = true; scrollRef.current?.closest('.mooted-gif-browser').querySelector('input')?.focus(); } setView(next); }} />
        ) : loading && !favouritesOnly ? (
          <div className="mooted-gif-grid mooted-gif-loading">
            {Array.from({ length: 10 }, (_, index) => <i key={index} />)}
          </div>
        ) : error && !favouritesOnly ? (
          <div className="mooted-gif-state">
            <span>GIF</span>
            <b>Couldn’t load GIFs</b>
            <p>{error}</p>
            <button type="button" onClick={() => { pageCache.delete(term); load(); }}>Try again</button>
          </div>
        ) : visibleGifs.length ? (
          <>
            <div className="mooted-gif-grid">
              {visibleGifs.map((gif) => {
                const favourite = favourites.some((item) => item.id === gif.id);
                return (
                  <button
                    type="button"
                    key={gif.id}
                    title={gif.title}
                    onClick={() => onPick?.(gif)}
                    style={{ '--gif-ratio': gif.width && gif.height ? `${gif.width}/${gif.height}` : '4/3' }}
                  >
                    <HoverGif src={gif.previewUrl || gif.url} hoverTarget=".mooted-gif-grid>button" alt={gif.title} loading="lazy" />
                    <span>{gif.title}</span>
                    <i
                      role="button"
                      tabIndex="0"
                      aria-label={favourite ? 'Remove from favourites' : 'Add to favourites'}
                      className={favourite ? 'favourite' : ''}
                      onClick={(event) => { event.stopPropagation(); toggleFavourite(gif); }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          event.stopPropagation();
                          toggleFavourite(gif);
                        }
                      }}
                    >
                      <Heart fill={favourite ? 'currentColor' : 'none'} />
                    </i>
                  </button>
                );
              })}
            </div>
            {!favouritesOnly && next && (
              <button type="button" className="mooted-gif-more" disabled={loadingMore} onClick={() => load(next, true)}>
                {loadingMore ? 'Loading…' : 'Load more GIFs'}
              </button>
            )}
          </>
        ) : (
          <div className="mooted-gif-state">
            <Heart />
            <b>{favouritesOnly ? 'No favourite GIFs yet' : 'No GIFs found'}</b>
            <p>{favouritesOnly ? 'Use the heart on a GIF to save it here.' : 'Try a different search.'}</p>
          </div>
        )}
      </div>
    </section>
  );
}
