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
}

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
        status.textContent = isPlaying ? 'Playing' : isActive ? '' : '';

        btn.append(num, name, status);
        btn.addEventListener('click', () => {
            state.currentIndex = index;
            renderQueue();
            renderNowPlaying();
            loadTrack(index, true);
        });

        li.appendChild(btn);
        fragment.appendChild(li);
    });

    queue.appendChild(fragment);
};

folderInput.addEventListener('change', (e) => {

    const files = Array.from(e.target.files ?? []);

    if (coverUrl) URL.revokeObjectURL(coverUrl);
    coverUrl = getCoverUrl(files);

    const audioFiles = getAudioFiles(files);
    state.tracks = audioFiles.map((file) => {
        const { artist, title } = parseTrackMeta(file.name);
        return {
            file,
            artist,
            title,
            coverUrl
        };
    });

    state.currentIndex = state.tracks.length ? 0 : -1;
    renderQueue();
    renderNowPlaying();
});

const setCover = (url) => {
    if (!url) coverImg.hidden = true;
    coverImg.src = url;
    coverImg.hidden = false;
};

const renderNowPlaying = () => {
    const track = state.tracks[state.currentIndex];

    if (!track) {
        trackTitle.textContent = 'No track selected';
        trackArtist.textContent = 'Select a folder';
        coverImg.hidden = true;
        coverImg.removeAttribute('src');
        return;
    }

    trackTitle.textContent = track.title;
    coverFallback.textContent = track.title;
    trackArtist.textContent = track.artist || '';
    setCover(track.coverUrl);
};

renderNowPlaying();

let currentAudioUrl = null;

const updateToggleButton = () => {
    toggleBtn.textContent = state.isPlaying ? 'Pause' : 'Play';
    toggleBtn.setAttribute('aria-label', state.isPlaying ? 'Pause' : 'Play');
};

const loadTrack = (index, autoplay = false) => {
    if (index < 0 || index >= state.tracks.length) return;

    state.currentIndex = index;
    const track = state.tracks[index];

    if (currentAudioUrl) {
        URL.revokeObjectURL(currentAudioUrl);
    }
    currentAudioUrl = URL.createObjectURL(track.file);
    audio.src = currentAudioUrl;

    renderQueue();
    renderNowPlaying();

    if (autoplay) {
        audio.play().catch(() => {
            state.isPlaying = false;
            updateToggleButton();
        });
    } else {
        state.isPlaying = false;
        updateToggleButton();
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
};

function playNext() {
    if (!state.tracks.length) return;
    loadTrack((state.currentIndex + 1) % state.tracks.length, true);
};

function playPrev() {
    if (!state.tracks.length) return;
    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }
    loadTrack((state.currentIndex - 1 + state.tracks.length) % state.tracks.length, true);
};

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
    scrubber.style.setProperty('--progress', `${(clamped * 100).toFixed(2)}%`);
};

audio.addEventListener('timeupdate', () => {
    if (isScrubbing || !audio.duration) return;
    setScrubberProgress(audio.currentTime / audio.duration);
});

audio.addEventListener('loadedmetadata', () => {
    setScrubberProgress(0);
});

const seekFromClientX = (clientX, commit = false) => {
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