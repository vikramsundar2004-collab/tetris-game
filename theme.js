const THEME_KEY = "tetris-theme";

function getTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  return savedTheme === "light" || savedTheme === "dark" ? savedTheme : "dark";
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
}

function updateThemeButton(button, theme) {
  if (!button) return;
  button.textContent = theme === "dark" ? "Bright Mode" : "Dark Mode";
}

const currentTheme = getTheme();
setTheme(currentTheme);

const themeToggle = document.getElementById("theme-toggle");
updateThemeButton(themeToggle, currentTheme);

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const activeTheme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    const nextTheme = activeTheme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    updateThemeButton(themeToggle, nextTheme);
  });
}
