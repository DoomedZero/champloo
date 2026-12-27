const LIBRARY_BASE = new URL('/library/', window.location.origin);
const MANIFEST_URL = new URL('library.json', LIBRARY_BASE);
const SELECTED_ALBUM_KEY = 'champloo:selectedAlbum';

const folderInput = document.getElementById('folder-input');

const queue = document.getElementById('queue');

const coverImg = document.getElementById('cover-img');
const coverFallback = document.getElementById('cover-fallback');
const trackTitle = document.getElementById('track-title');
const trackArtist = document.getElementById('track-artist');

const scrubber = document.getElementById('scrubber');

const audio = new Audio();
const transportEl = document.querySelector('.transport');
const prevBtn = transportEl?.querySelector('[data-action="prev"]');
const toggleBtn = transportEl?.querySelector('[data-action="toggle"]');
const nextBtn = transportEl?.querySelector('[data-action="next"]');

const AUDIO_EXT = /\.(mp3|flac|wav|m4a|aac|ogg|opus|webm)$/i;
const state = {
    tracks: [],
    currentIndex: -1,
    isPlaying: false
};

const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
let coverUrl = null;
let currentAudioUrl = null;
let currentAudioIsBlob = false;

const resolveLibraryUrl = (relPath) => {
    if (!relPath) return null;
    return new URL(String(relPath).replace(/^\/+/, ''), LIBRARY_BASE).href;
};

const revokeCurrentAudioUrl = () => {
    if (currentAudioUrl && currentAudioIsBlob) {
        URL.revokeObjectURL(currentAudioUrl);
    }
    currentAudioUrl = null;
    currentAudioIsBlob = false;
};

const getCoverUrl = (files) => {
    const img = files.find((file) => IMAGE_EXT.test(file.name));
    return img ? URL.createObjectURL(img) : null;
};

const formatIndex = (index) => String(index + 1).padStart(2, '0');

const parseTrackMeta = (filename) => {
    const stem = filename.replace(/\.[^/.]+$/, '').trim();
    const afterIndex = stem.slice(stem.indexOf('_') + 1);
    const [rawArtists, ...titleParts] = afterIndex.split(' - ');

    return {
        artist: rawArtists
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean)
            .join(', '),
        title: titleParts.join(' - ').trim() || afterIndex,
    };
};

const getAudioFiles = (filesList) => {
    return [...filesList]
        .filter((file) => file.type.startsWith('audio/') || AUDIO_EXT.test(file.name))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
};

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
        trackArtist.textContent = 'Select a folder or album';
        coverFallback.textContent = 'champloo';
        setCover(null);
        return;
    }

    trackTitle.textContent = track.title;
    coverFallback.textContent = track.title || 'champloo';
    trackArtist.textContent = track.artist || '';
    setCover(track.coverUrl);
};

const updateToggleButton = () => {
    if (!toggleBtn) return;
    toggleBtn.textContent = state.isPlaying ? 'Pause' : 'Play';
    toggleBtn.setAttribute('aria-label', state.isPlaying ? 'Pause' : 'Play');
};

const loadTrack = (index, autoplay = false) => {
    if (index < 0 || index >= state.tracks.length) return;

    state.currentIndex = index;
    const track = state.tracks[index];

    revokeCurrentAudioUrl();

    if (track.file) {
        currentAudioUrl = URL.createObjectURL(track.file);
        currentAudioIsBlob = true;
    } else if (track.url) {
        currentAudioUrl = track.url;
        currentAudioIsBlob = false;
    } else {
        return;
    }

    audio.src = currentAudioUrl;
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
        audio.play().catch(() => {});
    } else {
        audio.pause();
    }
}

function playNext() {
    if (!state.tracks.length) return;
    loadTrack((state.currentIndex + 1) % state.tracks.length, true);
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

folderInput?.addEventListener('change', (e) => {
    const files = Array.from(e.target.files ?? []);

    if (coverUrl) URL.revokeObjectURL(coverUrl);
    coverUrl = getCoverUrl(files);

    const audioFiles = getAudioFiles(files);
    state.tracks = audioFiles.map((file) => {
        const { artist, title } = parseTrackMeta(file.name);
        return {
            file,
            url: null,
            artist,
            title,
            coverUrl
        };
    });

    state.currentIndex = state.tracks.length ? 0 : -1;
    renderQueue();
    renderNowPlaying();
    if (state.tracks.length) {
        loadTrack(0, false);
    }
});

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
        } catch {}
    }
    return 0;
};

const loadAlbumFromManifest = async () => {
    const res = await fetch(MANIFEST_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const albums = Array.isArray(data?.albums) ? data.albums : [];
    if (!albums.length) return false;

    const rawIndex = getRequestedAlbumIndex();
    const albumIndex = Math.min(Math.max(Number.isFinite(rawIndex) ? rawIndex : 0, 0), albums.length - 1);
    const album = albums[albumIndex];
    const albumCoverUrl = resolveLibraryUrl(album.cover);

    state.tracks = (album.tracks || []).map((t) => ({
        file: null,
        url: resolveLibraryUrl(t.src),
        artist: t.artist || 'Unknown',
        title: t.title || 'Untitled',
        coverUrl: albumCoverUrl
    }));

    if (!state.tracks.length) return false;

    loadTrack(0, true);
    return true;
};

renderNowPlaying();
loadAlbumFromManifest().catch((err) => {
    console.warn('Manifest load skipped:', err);
});