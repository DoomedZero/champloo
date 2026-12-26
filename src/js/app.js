const folderInput = document.getElementById('folder-input');

const queue = document.getElementById('queue');

const coverImg = document.getElementById('cover-img');
const coverFallback = document.getElementById('cover-fallback');
const trackTitle = document.getElementById('track-title');
const trackArtist = document.getElementById('track-artist');

const scrubber = document.getElementById('scrubber');

const prevBtn = document.querySelector('[data-action="prev"]');
const toggleBtn = document.querySelector('[data-action="toggle"]');
const nextBtn = document.querySelector('[data-action="next"]');

const AUDIO_EXT = /\.(mp3|flac|wav|m4a|aac|ogg|opus|webm)$/i;
const state = {
    tracks: [],
    currentIndex: -1,
    isPlaying: false
};

let currentCoverUrl = null;

const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
const PREFERRED_COVER = /^(cover|folder|front|artwork)\./i;

const pickFolderCover = (fileList) => {
    const files = Array.from(fileList ?? []);
    const images = files.filter((file) => IMAGE_EXT.test(file.name));
    if (!images.length) return null;

    const chosen = images.find((file) => PREFERRED_COVER.test(file.name)) ?? images[0];
    return URL.createObjectURL(chosen);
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
        status.textContent = isPlaying ? 'Playing' : isActive ? 'Ready' : '';

        btn.append(num, name, status);
        btn.addEventListener('click', () => {
            state.currentIndex = index;
            renderQueue();
            renderNowPlaying();
        });

        li.appendChild(btn);
        fragment.appendChild(li);
    });

    queue.appendChild(fragment);
};

folderInput.addEventListener('change', (e) => {

    const files = Array.from(e.target.files ?? []);

    if (currentCoverUrl) {
        URL.revokeObjectURL(currentCoverUrl);
        currentCoverUrl = null;
    }

    currentCoverUrl = pickFolderCover(files);

    const audioFiles = getAudioFiles(files);
    state.tracks = audioFiles.map((file) => {
        const { artist, title } = parseTrackMeta(file.name);
        return {
            file,
            artist,
            title,
            coverUrl: currentCoverUrl,
        };
    });

    state.currentIndex = state.tracks.length ? 0 : -1;
    renderQueue();
    renderNowPlaying();
});

const renderNowPlaying = () => {
    const track = state.tracks[state.currentIndex];

    if (!track) {
        if (trackTitle) trackTitle.textContent = 'No track selected';
        if (trackArtist) trackArtist.textContent = '';
        if (coverImg) {
            coverImg.hidden = true;
            coverImg.removeAttribute('src');
        }
        return;
    }

    if (trackTitle) trackTitle.textContent = track.title;
    if (trackArtist) trackArtist.textContent = track.artist || '';

    if (coverImg) {
        if (currentCoverUrl) {
            coverImg.src = currentCoverUrl;
            coverImg.alt = track.title;
            coverImg.hidden = false;
        } else {
            coverImg.hidden = true;
            coverImg.removeAttribute('src');
        }
    }
};

renderNowPlaying();