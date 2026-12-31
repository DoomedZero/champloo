const LIBRARY_BASE = new URL('/library/', window.location.origin);
const MANIFEST_URL = new URL('library.json', LIBRARY_BASE);
const SELECTED_ALBUM_KEY = 'champloo:selectedAlbum';

const queue = document.getElementById('queue');

const coverImg = document.getElementById('cover-img');
const coverFallback = document.getElementById('cover-fallback');
const trackTitle = document.getElementById('track-title');
const trackArtist = document.getElementById('track-artist');

const scrubber = document.getElementById('scrubber');

const audio = new Audio();
const transportEl = document.querySelector('.transport');
const toggleBtn = transportEl?.querySelector('[data-action="toggle"]');

const miniTitle = document.getElementById('mini-title');
const miniToggle = document.getElementById('mini-toggle');

const state = {
    activeAlbumIndex: null,
    albumCount: 0,
    tracks: [],
    currentIndex: -1,
    isPlaying: false
};

const resolveLibraryUrl = (relPath) => {
    if (!relPath) return null;
    return new URL(String(relPath).replace(/^\/+/, ''), LIBRARY_BASE).href;
};

const formatIndex = (index) => String(index + 1).padStart(2, '0');

const renderQueue = () => {
    queue.innerHTML = '';

    const fragment = document.createDocumentFragment();

    state.tracks.forEach((track, index) => {
        const li = document.createElement('li');
        li.className = 'queue-item';
        li.dataset.index = String(index);

        const isActive = index === state.currentIndex;
        const isPlaying = isActive && state.isPlaying;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'track-btn';
        btn.classList.toggle('is-active', isActive);
        btn.classList.toggle('is-playing', isPlaying);

        const num = document.createElement('span');
        num.className = 'track-num';
        num.textContent = formatIndex(index);

        const name = document.createElement('span');
        name.className = 'track-name';
        name.textContent = track.title;

        const status = document.createElement('span');
        status.className = 'track-status';
        status.textContent = isPlaying ? 'Playing' : '';

        btn.append(num, name, status);
        btn.addEventListener('click', () => {
            loadTrack(index, true);
        });

        li.appendChild(btn);
        fragment.appendChild(li);
    });

    queue.appendChild(fragment);
};

const setCover = (url) => {
    if (!url) {
        coverImg.hidden = true;
        coverImg.removeAttribute('src');
        return;
    }
    coverImg.src = url;
    coverImg.hidden = false;
};

coverImg?.addEventListener('error', () => {
    coverImg.hidden = true;
    coverImg.removeAttribute('src');
});

const renderNowPlaying = () => {
    const track = state.tracks[state.currentIndex];

    if (!track) {
        trackTitle.textContent = 'No track selected';
        miniTitle.textContent = 'No track selected';
        trackArtist.textContent = 'Pick an album from library';
        coverFallback.textContent = 'champloo';
        setCover(null);
        return;
    }

    trackTitle.textContent = track.title;
    miniTitle.textContent = track.title;
    coverFallback.textContent = track.title || 'champloo';
    trackArtist.textContent = track.artist || '';
    setCover(track.coverUrl);
};

const updateToggleButton = () => {

    toggleBtn.textContent = state.isPlaying ? 'Pause' : 'Play';
    toggleBtn.setAttribute('aria-label', state.isPlaying ? 'Pause' : 'Play');

    miniToggle.textContent = state.isPlaying ? 'Pause' : 'Play';
};

const loadTrack = (index, autoplay = false) => {
    if (index < 0 || index >= state.tracks.length) return;

    const track = state.tracks[index];
    if (!track?.url) return;

    state.currentIndex = index;
    audio.src = track.url;
    audio.load();

    renderQueue();
    renderNowPlaying();

    if (autoplay) {
        audio.play().catch(() => {
            state.isPlaying = false;
            updateToggleButton();
            renderQueue();
        });
    } else {
        state.isPlaying = false;
        updateToggleButton();
        renderQueue();
    }
};

function togglePlay() {
    if (!state.tracks.length) return;

    if (!audio.src) {
        loadTrack(state.currentIndex >= 0 ? state.currentIndex : 0, true);
        return;
    }

    if (audio.paused) {
        audio.play().catch(() => { });
    } else {
        audio.pause();
    }
}

async function playNext() {

    if (!state.tracks.length) return;

    const nextTrack = state.currentIndex + 1;

    if (nextTrack < state.tracks.length) {
        loadTrack(nextTrack, true);
        return;
    }

    const nextAlbum = state.activeAlbumIndex + 1;

    if (nextAlbum >= state.albumCount) {
        state.isPlaying = false;
        updateToggleButton();
        renderQueue();
        return;
    }

    try {
        await loadAlbumFromManifest(nextAlbum);
    } catch (err) {
        console.error('Could not load next album:', err);
        state.isPlaying = false;
        updateToggleButton();
    }
}

function playPrev() {
    if (!state.tracks.length) return;
    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }
    loadTrack((state.currentIndex - 1 + state.tracks.length) % state.tracks.length, true);
}

transportEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    if (action === 'toggle') togglePlay();
    else if (action === 'next') playNext();
    else if (action === 'prev') playPrev();
});

audio.addEventListener('play', () => {
    state.isPlaying = true;
    renderQueue();
    updateToggleButton();
});

audio.addEventListener('pause', () => {
    state.isPlaying = false;
    renderQueue();
    updateToggleButton();
});

audio.addEventListener('ended', playNext());

let isScrubbing = false;

const setScrubberProgress = (ratio) => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
    scrubber?.style.setProperty('--progress', `${(clamped * 100).toFixed(2)}%`);
};

audio.addEventListener('timeupdate', () => {
    if (isScrubbing || !audio.duration) return;
    setScrubberProgress(audio.currentTime / audio.duration);
});

audio.addEventListener('loadedmetadata', () => {
    setScrubberProgress(0);
});

const seekFromClientX = (clientX, commit = false) => {
    if (!scrubber) return;
    const rect = scrubber.getBoundingClientRect();

    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setScrubberProgress(ratio);

    if (commit && Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = ratio * audio.duration;
    }
};

scrubber?.addEventListener('pointerdown', (e) => {
    if (!state.tracks.length) return;
    isScrubbing = true;
    scrubber.setPointerCapture(e.pointerId);
    seekFromClientX(e.clientX, false);
});

scrubber?.addEventListener('pointermove', (e) => {
    if (!isScrubbing) return;
    seekFromClientX(e.clientX, false);
});

const finishScrub = (e) => {
    if (!isScrubbing) return;
    isScrubbing = false;
    if (scrubber?.hasPointerCapture(e.pointerId)) {
        scrubber.releasePointerCapture(e.pointerId);
    }
    seekFromClientX(e.clientX, true);
};

scrubber?.addEventListener('pointerup', finishScrub);
scrubber?.addEventListener('pointercancel', finishScrub);

const getRequestedAlbumIndex = () => {
    const hashMatch = window.location.hash.match(/album=(\d+)/);
    if (hashMatch) return Number(hashMatch[1]);

    const params = new URLSearchParams(window.location.search);
    if (params.has('album')) return Number(params.get('album'));

    const rawSaved = sessionStorage.getItem(SELECTED_ALBUM_KEY);
    if (rawSaved) {
        try {
            const parsed = JSON.parse(rawSaved);
            if (typeof parsed?.index === 'number') return parsed.index;
        } catch { }
    }
    return 0;
};

let albumLoadVersion = 0;

export const loadAlbumFromManifest = async (requestedIndex) => {
    const requestVersion = ++albumLoadVersion;
    const albumIndex = Number(requestedIndex);

    if (!Number.isInteger(albumIndex) || albumIndex < 0) {
        throw new Error('Invalid album index.');
    }
    if (
        state.activeAlbumIndex === albumIndex &&
        state.tracks.length
    ) {
        return true;
    }
    const res = await fetch(MANIFEST_URL, {
        cache: 'no-store'
    });
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const albums = Array.isArray(data?.albums) ? data.albums : [];
    const album = albums[albumIndex];
    if (!album) {
        throw new Error('Album not found.');
    }
    const albumCoverUrl = resolveLibraryUrl(album.cover);
    const tracks = (album.tracks || []).map((t) => ({
        url: resolveLibraryUrl(t.src),
        artist: t.artist || 'Unknown',
        title: t.title || 'Untitled',
        coverUrl: albumCoverUrl
    }));
    if (!tracks.length) {
        throw new Error('This album has no tracks.');
    }
    if (requestVersion !== albumLoadVersion) {
        return false;
    }
    state.albumCount = albums.length;
    state.activeAlbumIndex = albumIndex;
    state.tracks = tracks;
    loadTrack(0, true);
    return true;
};

miniToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    togglePlay();
})

renderNowPlaying();