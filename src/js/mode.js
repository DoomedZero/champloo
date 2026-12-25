(() => {
    const KEY = 'champloo_mode';
    const params = new URLSearchParams(location.search);
    const param = params.get('mode');

    let mode;
    if (param === 'reset' || params.has('reset')) {
        localStorage.removeItem(KEY);
        mode = 'desktop';
    } else if (param === 'tv' || params.has('tv')) {
        mode = 'tv';
        localStorage.setItem(KEY, 'tv');
    } else if (param === 'desktop' || params.has('desktop')) {
        mode = 'desktop';
        localStorage.setItem(KEY, 'desktop');
    } else {
        mode = localStorage.getItem(KEY) || 'desktop';
    }

    const apply = () => {
        document.body.dataset.mode = mode;
    };

    if (document.body) {
        apply();
    } else {
        document.addEventListener('DOMContentLoaded', apply, { once: true });
    }
})();