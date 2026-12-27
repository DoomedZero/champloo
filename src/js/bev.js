const LIBRARY_BASE = new URL('/library/', window.location.origin);
const MANIFEST_URL = new URL('library.json', LIBRARY_BASE);

const gridEl = document.getElementById('grid');
const metaEl = document.getElementById('library-meta');
const statusEl = document.getElementById('status');
const folderInput = document.getElementById('folder-input');

let activeBlobUrls = [];

const resolveLibraryPath = (relPath) => {
  if (!relPath) return '';
  return new URL(relPath.replace(/^\/+/, ''), LIBRARY_BASE).href;
};

const revokeBlobUrls = () => {
  for (const url of activeBlobUrls) URL.revokeObjectURL(url);
  activeBlobUrls = [];
};

const resolveManifestPath = (relPath, baseUrl = MANIFEST_URL) => {
  if (!relPath) return '';
  return new URL(relPath.replace(/^\/+/, ''), baseUrl).href;
};

const openAlbumInPlayer = (album, index) => {
  const payload = {
    index,
    album: album.album,
    manifestUrl: MANIFEST_URL.href,
  };
  sessionStorage.setItem('champloo:selectedAlbum', JSON.stringify(payload));

  // Works when you later swap bev.html -> index.html and route to your player view
  const target = new URL('./player.html', window.location.href);
  target.hash = `album=${encodeURIComponent(String(index))}`;
  window.location.href = target.href;
};

const renderAlbums = (albums, resolveCoverSrc) => {
  revokeBlobUrls();
  gridEl.replaceChildren();

  if (!albums.length) {
    statusEl.textContent = 'no albums found in library.json';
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
    const coverSrc = resolveCoverSrc(album);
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

  // TV / D-pad friendly initial focus
  const firstCard = gridEl.querySelector('.card');
  if (firstCard) firstCard.focus({ preventScroll: true });
};

const loadFromHttpManifest = async () => {
  statusEl.textContent = 'reading library.json...';
  try {
    const res = await fetch(MANIFEST_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const albums = Array.isArray(data?.albums) ? data.albums : [];

    renderAlbums(albums, (album) => resolveLibraryPath(album.cover));
  } catch (err) {
    metaEl.textContent = 'offline / manual';
    statusEl.textContent = `could not load library.json (${err.message}). use "folder" for offline mode.`;
  }
};

// Mode 2 fallback: user picks the library folder directly
folderInput?.addEventListener('change', async (e) => {
  const files = Array.from(e.target.files ?? []);
  if (!files.length) return;

  const fileMap = new Map();
  for (const file of files) {
    const rel = (file.webkitRelativePath || file.name).replace(/^[^/]+\//, '');
    fileMap.set(rel, file);
  }

  const jsonFile = fileMap.get('library.json');
  if (!jsonFile) {
    statusEl.textContent = 'library.json not found in selected folder';
    return;
  }

  try {
    const data = JSON.parse(await jsonFile.text());
    const albums = Array.isArray(data?.albums) ? data.albums : [];

    // Store album track maps in session/window for single-session offline handoff
    window.__champlooOfflineLibrary = { albums, fileMap };

    renderAlbums(albums, (album) => {
      const file = fileMap.get(album.cover);
      if (!file) return '';
      const url = URL.createObjectURL(file);
      activeBlobUrls.push(url);
      return url;
    });
  } catch {
    statusEl.textContent = 'invalid library.json in selected folder';
  }
});

window.addEventListener('pagehide', revokeBlobUrls);

loadFromHttpManifest();