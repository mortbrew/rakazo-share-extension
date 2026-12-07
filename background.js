importScripts("yt.js");

const MENU_ID = "send-to-rakazo";
const BADGE_MS = 4000;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: "Send to Rakazo",
      contexts: ["page", "video", "link", "selection"]
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  const url = pickYouTubeUrl(info);
  if (!url) {
    flash("!", "#c0392b");
    notify("Send to Rakazo", "That right-click wasn't a YouTube video or link.");
    return;
  }
  sendToRakazo(url, tab && tab.title).then(
    () => flash("OK", "#2e7d32"),
    (err) => {
      flash("!", "#c0392b");
      notify("Send to Rakazo failed", String((err && err.message) || err));
    }
  );
});

// The toolbar icon sends the current tab, for the same job without the right-click.
chrome.action.onClicked.addListener((tab) => {
  const url = canonicalYouTubeUrl(tab && tab.url);
  if (!url) {
    flash("!", "#c0392b");
    notify("Send to Rakazo", "This tab isn't a YouTube video.");
    return;
  }
  sendToRakazo(url, tab.title).then(
    () => flash("OK", "#2e7d32"),
    (err) => {
      flash("!", "#c0392b");
      notify("Send to Rakazo failed", String((err && err.message) || err));
    }
  );
});

async function sendToRakazo(url, title) {
  const { webhookUrl, webhookKey } = await chrome.storage.local.get(["webhookUrl", "webhookKey"]);
  if (!webhookUrl) {
    throw new Error("No webhook URL saved yet. Right-click this extension in Edge and choose Options.");
  }
  // The key is used exactly as the routine card shows it, for both headers below.
  const key = (webhookKey || "").trim();
  if (!key) {
    throw new Error("No key saved. Open Options and paste the key the routine's webhook trigger shows.");
  }
  const body = JSON.stringify({ url, title: title || "", source: "edge-extension" });
  const headers = {
    "Content-Type": "application/json",
    // Rakazo's card shows this header verbatim; the server compares it to the key.
    Authorization: "Bearer " + key
  };
  Object.assign(headers, await signRequest(body, key));
  const res = await fetch(webhookUrl, { method: "POST", headers, body });
  const text = await res.text().catch(() => "");
  if (!res.ok) {
    const detail = text.slice(0, 200).replace(/\s+/g, " ").trim();
    let hint = "";
    if (res.status === 401) {
      hint = " The key saved in Options doesn't match the routine's key.";
    } else if (res.status === 404) {
      hint = " Check the URL is the routine's webhook URL, not the Git one.";
    }
    throw new Error(
      "Rakazo answered HTTP " + res.status + (detail ? " — " + detail : "") + hint
    );
  }
  return true;
}

// Standard Webhooks signature: `v1,` + base64 HMAC-SHA256 of `{id}.{timestamp}.{body}`,
// keyed with the key's own text bytes — the same way Rakazo's server verifies it.
// Sent alongside the bearer header, so either accepted style works.
async function signRequest(body, key) {
  const id = "msg_" + crypto.randomUUID().replace(/-/g, "");
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const cryptoKey = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const mac = await crypto.subtle.sign(
    "HMAC", cryptoKey, new TextEncoder().encode(id + "." + timestamp + "." + body)
  );
  const signature = btoa(String.fromCharCode(...new Uint8Array(mac)));
  return {
    "webhook-id": id,
    "webhook-timestamp": timestamp,
    "webhook-signature": "v1," + signature
  };
}

function flash(text, color) {
  chrome.action.setBadgeBackgroundColor({ color });
  chrome.action.setBadgeText({ text });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), BADGE_MS);
}

function notify(title, message) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icons/icon128.png",
    title,
    message
  });
}
