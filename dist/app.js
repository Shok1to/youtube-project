function setThumbnailFallback(thumbnail) {
  const id = thumbnail.dataset.videoId;
  const candidates = [
    `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    `https://img.youtube.com/vi/${id}/mqdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
  ].filter(url => url !== thumbnail.getAttribute("src"));

  function tryNext() {
    const url = candidates.shift();
    if (url) {
      thumbnail.src = url;
    } else {
      thumbnail.hidden = true;
      thumbnail.closest(".poster").classList.add("no-thumbnail");
    }
  }

  thumbnail.addEventListener("error", tryNext);
  thumbnail.addEventListener("load", () => {
    if (thumbnail.naturalWidth < 120) tryNext();
  });
  if (thumbnail.complete && thumbnail.naturalWidth < 120) tryNext();
}

document.querySelectorAll("[data-video-id]").forEach(setThumbnailFallback);

const playerDialog = document.getElementById("video-dialog");
const playerTitle = document.getElementById("player-title");
const playerFrame = document.querySelector(".player-frame");
const playerExternal = document.getElementById("player-external");

document.addEventListener("click", event => {
  const button = event.target.closest("[data-play]");
  if (!button || typeof playerDialog.showModal !== "function") return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();

  const { play: id, title } = button.dataset;
  const iframe = document.createElement("iframe");
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
  iframe.title = title;
  iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  playerTitle.textContent = title;
  playerExternal.href = `https://www.youtube.com/watch?v=${id}`;
  playerFrame.replaceChildren(iframe);
  playerDialog.showModal();
});

playerDialog.addEventListener("close", () => playerFrame.replaceChildren());

const oldArticleLinks = new Map([
  ["#article-accounts", "blog/tfsa-rrsp-fhsa.html"],
  ["#article-etfs", "blog/how-to-compare-etfs.html"],
  ["#article-brokers", "blog/how-to-choose-a-brokerage.html"]
]);
const articlePage = oldArticleLinks.get(location.hash);
if (articlePage) location.replace(articlePage);
