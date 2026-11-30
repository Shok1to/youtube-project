const homepage = document.body;
const themeStops = [...document.querySelectorAll("[data-theme-stop]")];
let scheduledFrame = 0;

function updateTheme() {
  scheduledFrame = 0;
  // Set a single theme for everything currently visible, including the menu.
  const switchLine = window.innerHeight * 0.33;
  let theme = "forest";
  for (const section of themeStops) {
    if (section.getBoundingClientRect().top > switchLine) break;
    theme = section.dataset.themeStop;
  }
  if (homepage.dataset.theme !== theme) homepage.dataset.theme = theme;
}

function scheduleThemeUpdate() {
  if (!scheduledFrame) scheduledFrame = requestAnimationFrame(updateTheme);
}

document.addEventListener("scroll", scheduleThemeUpdate, { passive: true, capture: true });
window.addEventListener("resize", scheduleThemeUpdate);
window.addEventListener("pageshow", scheduleThemeUpdate);
updateTheme();
