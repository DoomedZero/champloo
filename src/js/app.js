const LIBRARY_BASE = new URL('/library/', window.location.origin);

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
    albums: [],
    activeAlbumIndex: -1,
    tracks: [],
    currentIndex: -1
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

function playNext() {
    if (!state.tracks.length) return;

    const nextTrack = state.currentIndex + 1;

    if (nextTrack < state.tracks.length) {
        loadTrack(nextTrack, true);
        return;
    }

    const nextAlbum = state.activeAlbumIndex + 1;

    if (nextAlbum < state.albums.length) {
        selectAlbum(nextAlbum);
        return;
    }

    audio.pause();
    renderQueue();
    updateToggleButton();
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

audio.addEventListener('ended', playNext);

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

export function setAlbums(albums) {
    state.albums = Array.isArray(albums) ? albums : [];
}

export function selectAlbum(index) {
    const album = state.albums[index];

    if (!album) {
        throw new Error('Album not found.');
    }

    // Don't restart an album that's already loaded.
    if (index === state.activeAlbumIndex && state.tracks.length) {
        return;
    }

    const coverUrl = resolveLibraryUrl(album.cover);

    const tracks = (album.tracks || [])
        .map(track => ({
            url: resolveLibraryUrl(track.src),
            artist: track.artist || 'Unknown',
            title: track.title || 'Untitled',
            coverUrl
        }))
        .filter(track => track.url);

    if (!tracks.length) {
        throw new Error('No playable tracks in this album.');
    }

    state.activeAlbumIndex = index;
    state.tracks = tracks;

    loadTrack(0, true);
}

miniToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    togglePlay();
})

renderNowPlaying();