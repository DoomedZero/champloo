const params = new URLSearchParams(location.search);
const STORAGE_KEY = 'champloo_mode_override';

if (params.has('reset')) {
    localStorage.removeItem(STORAGE_KEY);
}

let mode = null;
if (params.has('tv') || params.get('mode') === 'tv') {
    mode = 'tv';
    localStorage.setItem(STORAGE_KEY, 'tv');
} else if (params.has('desktop') || params.get('mode') === 'desktop') {
    mode = 'desktop';
    localStorage.setItem(STORAGE_KEY, 'desktop');
} else {
    mode = localStorage.getItem(STORAGE_KEY);
}

if (!mode) {
    const isTvViewport = matchMedia('(pointer: coarse) and (hover: none)').matches
        && Math.max(screen.width, screen.height) >= 1280;
    mode = isTvViewport ? 'tv' : 'desktop';
}

document.body.dataset.mode = mode;