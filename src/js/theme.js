const root = document.documentElement;
const themeButton = document.getElementById('theme-toggle');

themeButton.textContent = savedTheme === 'dark' ? 'dark' : 'light';

themeButton.addEventListener('click', () => {
    const currentTheme = root.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    root.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    themeButton.textContent = newTheme ;
});
