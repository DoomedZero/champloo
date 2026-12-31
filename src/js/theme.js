const root = document.documentElement;
const themeButton = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon-use');

themeIcon.setAttribute("href", `src/icons.svg#${root.dataset.theme || 'dark'}-icon`);

themeButton.addEventListener('click', () => {
    const currentTheme = root.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    root.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    themeIcon.setAttribute("href", `src/icons.svg#${newTheme}-icon`);
});
