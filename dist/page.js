const menu = document.querySelector(".menu");
const nav = document.getElementById("navigation");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
nav.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    setMenu(false);
    menu.focus();
  }
});

const filters = document.querySelectorAll("[data-filter]");
const guides = document.querySelectorAll("[data-category]");
filters.forEach(filter => {
  filter.addEventListener("click", () => {
    const category = filter.dataset.filter;
    filters.forEach(button => button.setAttribute("aria-pressed", String(button === filter)));
    guides.forEach(guide => {
      guide.hidden = category !== "all" && guide.dataset.category !== category;
    });
  });
});
