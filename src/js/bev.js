const LIBRARY_BASE = new URL('/library/', window.location.origin);
const MANIFEST_URL = new URL('library.json', LIBRARY_BASE);

const gridEl = document.getElementById('grid');
const metaEl = document.getElementById('library-meta');
const statusEl = document.getElementById('status');

let loadedAlbum = null;

const resolveLibraryPath = (relPath) => {
  if (!relPath) return '';
  return new URL(relPath.replace(/^\/+/, ''), LIBRARY_BASE).href;
};

const openAlbumInPlayer = (album, index) => {
  const payload = {
    index,
    album: album.album,
    manifestUrl: MANIFEST_URL.href,
  };
  sessionStorage.setItem('champloo:selectedAlbum', JSON.stringify(payload));

  document.getElementById('player').hidden = false;
  gridEl.hidden = true;

  if (loadedAlbum != payload.index) {
    loadedAlbum = payload.index;
    loadAlbumFromManifest();
  }

};

const backBtn = document.getElementById('back-btn');
backBtn.addEventListener('click', () => {
  document.getElementById('player').hidden = true;
  gridEl.hidden = false;
})

const mini = document.getElementById('mini');
mini.addEventListener('click', () => {
  document.getElementById('player').hidden = false;
  gridEl.hidden = true;

  if (loadedAlbum != payload.index) {
    loadedAlbum = payload.index;
    loadAlbumFromManifest();
  }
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

    btn.addEventListener('click', () => openAlbumInPlayer(album, index));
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

    renderAlbums(albums);
  } catch (err) {
    metaEl.textContent = 'server offline';
    statusEl.textContent = `could not load library.json (${err.message}). start champloo.py to serve /library/.`;
  }
};

loadLibrary();