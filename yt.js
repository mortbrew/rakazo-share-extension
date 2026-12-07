// Pure URL helpers — no browser APIs, so this file can be unit-tested in node.

// Pull the 11-ish character video id out of any common YouTube URL shape.
function ytVideoId(rawUrl) {
  if (!rawUrl) return null;
  let url;
  try {
    url = new URL(rawUrl);
  } catch (e) {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/")[1];
    return id || null;
  }
  if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      const v = url.searchParams.get("v");
      return v || null;
    }
    const m = url.pathname.match(/^\/(?:shorts|live|embed|v)\/([A-Za-z0-9_-]{6,})/);
    if (m) return m[1];
  }
  return null;
}

// Canonical watch URL, or null when the URL is not a YouTube video.
function canonicalYouTubeUrl(rawUrl) {
  const id = ytVideoId(rawUrl);
  return id ? "https://www.youtube.com/watch?v=" + id : null;
}

// Right-clicking a YouTube player hands us a blob: URL (the page streams via MSE),
// so prefer whichever candidate is genuinely a YouTube link and fall back to the page.
function pickYouTubeUrl(info) {
  const candidates = [info.linkUrl, info.srcUrl, info.pageUrl];
  for (const candidate of candidates) {
    const canonical = canonicalYouTubeUrl(candidate);
    if (canonical) return canonical;
  }
  return null;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { ytVideoId, canonicalYouTubeUrl, pickYouTubeUrl };
}
