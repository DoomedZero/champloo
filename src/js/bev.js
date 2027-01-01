import { setAlbums, selectAlbum } from './app.js';

const LIBRARY_BASE = new URL('/library/', window.location.origin);
const MANIFEST_URL = new URL('library.json', LIBRARY_BASE);

const gridEl = document.getElementById('grid');
const metaEl = document.getElementById('library-meta');
const statusEl = document.getElementById('status');

const resolveLibraryPath = (relPath) => {
  if (!relPath) return '';
  return new URL(relPath.replace(/^\/+/, ''), LIBRARY_BASE).href;
};

const openAlbumInPlayer = (index) => {
  try {
    selectAlbum(index);

    showPlayer(true);
    document.getElementById('player').hidden = false;
    gridEl.hidden = true;

  } catch (err) {
    statusEl.textContent = err.message;
  }
};

const homeAlbumIcon = document.getElementById('home-album-icon');

const showPlayer = (show) => {
  document.getElementById('player').hidden = !show;
  gridEl.hidden = show;
  if(show){
    homeAlbumIcon.setAttribute("href", "src/icons.svg#home-icon");
  }
  else{
    homeAlbumIcon.setAttribute("href", "src/icons.svg#album-icon");
  }
};

const showQueue = (show) => {
  document.querySelector('#player aside').hidden = !show;
  document.querySelector('#player main').classList.toggle('with-queue', show);
  localStorage.setItem('queue', show ? 'open' : 'closed');
};

const queueButton = document.getElementById('queue-button');
queueButton.addEventListener('click', () => {
  showQueue(document.querySelector('#player aside').hidden);
})

const homeAlbumToggle = document.getElementById('home-album-toggle');
homeAlbumToggle.addEventListener('click', () => {
  showPlayer(document.getElementById('player').hidden);
})

const renderAlbums = (albums) => {
  gridEl.replaceChildren();

  if (!albums.length) {
    statusEl.textContent = 'no albums found in library.json. run champloo.py --raw <folder> to import.';
    metaEl.textContent = '0 albums';
    return;
  }

  statusEl.textContent = '';
  const totalTracks = albums.reduce((sum, a) => sum + (a.tracks?.length || 0), 0);
  metaEl.textContent = `${albums.length} albums · ${totalTracks} tracks`;

  const fragment = document.createDocumentFragment();

  albums.forEach((album, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'card';
    btn.dataset.albumIndex = String(index);

    const coverWrap = document.createElement('div');
    coverWrap.className = 'cover-wrap';

    const img = document.createElement('img');
    img.alt = `${album.album} cover`;
    img.loading = 'lazy';
    img.decoding = 'async';
    const coverSrc = resolveLibraryPath(album.cover);
    if (coverSrc) {
      img.src = coverSrc;
    } else {
      img.dataset.failed = 'true';
    }
    img.addEventListener('error', () => {
      img.dataset.failed = 'true';
    });

    const fallback = document.createElement('div');
    fallback.className = 'cover-fallback';
    fallback.textContent = 'champloo';

    coverWrap.append(img, fallback);

    const body = document.createElement('div');
    body.className = 'card-body';

    const title = document.createElement('span');
    title.className = 'album-title';
    title.textContent = album.album;

    const count = document.createElement('span');
    count.className = 'album-count';
    const trackCount = album.tracks?.length ?? 0;
    count.textContent = `${trackCount} ${trackCount === 1 ? 'track' : 'tracks'}`;

    body.append(title, count);
    btn.append(coverWrap, body);

    btn.addEventListener('click', () => openAlbumInPlayer(index));
    fragment.append(btn);
  });

  gridEl.append(fragment);

  const firstCard = gridEl.querySelector('.card');
  if (firstCard) firstCard.focus({ preventScroll: true });
};

const loadLibrary = async () => {
  statusEl.textContent = 'reading library.json...';
  try {
    const res = await fetch(MANIFEST_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const albums = Array.isArray(data?.albums) ? data.albums : [];

    setAlbums(albums);
    renderAlbums(albums);
  } catch (err) {
    metaEl.textContent = 'server offline';
    statusEl.textContent = `could not load library.json (${err.message}). start champloo.py to serve /library/.`;
  }
};

loadLibrary();