const channelId = "UCiR2cYTfipPGUjIK5D_Ufvw";
const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
const playlistUrl = `https://www.youtube-nocookie.com/embed/videoseries?list=UU${channelId.slice(2)}`;
const videoIdPattern = /^[a-zA-Z0-9_-]{11}$/;

function cleanVideos(videos) {
  const seen = new Set();
  return videos.filter(({ id, title }) => {
    if (!videoIdPattern.test(id) || typeof title !== "string" || !title.trim() || seen.has(id)) return false;
    seen.add(id);
    return true;
  }).slice(0, 4).map(({ id, title }) => ({ id, title: title.replace(/\s+/g, " ").trim().slice(0, 240) }));
}

function decodeXml(text) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  return text.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (entity, code) => {
    if (code in named) return named[code];
    if (!code.startsWith("#")) return entity;
    const value = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return value > 0 && value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff)
      ? String.fromCodePoint(value) : entity;
  });
}

function fromFeed(xml) {
  return cleanVideos(Array.from(xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g), ([, entry]) => ({
    id: entry.match(/<yt:videoId>([\w-]+)<\/yt:videoId>/)?.[1],
    title: decodeXml(entry.match(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/)?.[1] ?? ""),
    published: Date.parse(entry.match(/<published>([^<]+)<\/published>/)?.[1]),
  })).sort((a, b) => (b.published || 0) - (a.published || 0)));
}

function fromPlaylist(html) {
  const payload = html.match(/"embedded_player_response"\s*:\s*("(?:[^"\\]|\\[\s\S])*")/)?.[1];
  if (!payload) return [];
  const player = JSON.parse(JSON.parse(payload));
  const contents = player.embedPreview?.thumbnailPreviewRenderer?.playlist?.playlistPanelRenderer?.contents ?? [];
  return cleanVideos(contents.flatMap(({ playlistPanelVideoRenderer: item }) => item ? [{
    id: item.videoId,
    title: item.title?.runs?.map(run => run.text).join("") ?? item.title?.simpleText,
  }] : []));
}

async function fetchVideos(url, parse, options = {}) {
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(3500) });
    return response.ok ? parse(await response.text()) : [];
  } catch {
    return [];
  }
}

async function latestVideos(request, ctx) {
  const cache = globalThis.caches?.default;
  const cacheKey = new Request(new URL("/api/latest-videos", request.url));
  const cached = await cache?.match(cacheKey).catch(() => undefined);
  if (cached) return cached;

  const videos = await fetchVideos(feedUrl, fromFeed);
  const latest = videos.length ? videos : await fetchVideos(playlistUrl, fromPlaylist, {
    headers: { Referer: new URL("/", request.url).href },
  });
  if (!latest.length) {
    return Response.json({ videos: [] }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const response = Response.json({ videos: latest }, { headers: { "Cache-Control": "public, max-age=300" } });
  if (cache) ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
  return response;
}

export default {
  async fetch(request, _env, ctx) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname === "/api/latest-videos") {
      const result = await latestVideos(request, ctx);
      return request.method === "HEAD" ? new Response(null, result) : result;
    }

    if (pathname === "/blog") {
      url.pathname = "/blog/";
      return Response.redirect(url, 308);
    }

    const asset = assets[pathname.endsWith("/") ? pathname + "index.html" : pathname];
    if (!asset) return new Response("Page not found", { status: 404 });
    const [type, contents, isBinary] = asset;
    const body = request.method === "HEAD" ? null : isBinary ? Uint8Array.from(atob(contents), c => c.charCodeAt(0)) : contents;
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
};
