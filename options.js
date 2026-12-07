const urlField = document.getElementById("url");
const keyField = document.getElementById("key");
const status = document.getElementById("status");

chrome.storage.local.get(["webhookUrl", "webhookKey"]).then(({ webhookUrl, webhookKey }) => {
  if (webhookUrl) urlField.value = webhookUrl;
  if (webhookKey) keyField.value = webhookKey;
});

document.getElementById("save").addEventListener("click", async () => {
  const webhookUrl = urlField.value.trim();
  const webhookKey = keyField.value.trim();
  if (webhookUrl && !/^https:\/\//i.test(webhookUrl)) {
    status.textContent = "The URL needs to start with https://";
    return;
  }
  await chrome.storage.local.set({ webhookUrl, webhookKey });
  status.textContent = webhookKey ? "Saved. Key stored." : "Saved, but no key yet — sends will fail with 401.";
});

document.getElementById("test").addEventListener("click", async () => {
  const webhookUrl = urlField.value.trim();
  const webhookKey = keyField.value.trim();
  if (!webhookUrl) {
    status.textContent = "Paste the webhook URL first.";
    return;
  }
  if (!webhookKey) {
    status.textContent = "Paste the key first — without it Rakazo answers 401.";
    return;
  }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const body = JSON.stringify({
    url: (tab && tab.url) || "https://youtu.be/G-6rIOy3UBA",
    title: (tab && tab.title) || "",
    source: "edge-extension-test"
  });
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + webhookKey
      },
      body
    });
    const text = await res.text().catch(() => "");
    const detail = text.slice(0, 300).replace(/\s+/g, " ").trim();
    status.textContent =
      "HTTP " + res.status + (detail ? " — " + detail : "") +
      (res.ok
        ? "  Accepted. Open Video Summarizer's chat; the summary appears there."
        : res.status === 401
          ? "  The key doesn't match the routine's key."
          : "  The URL may be the wrong trigger's.");
  } catch (e) {
    status.textContent = "Couldn't reach it: " + e.message;
  }
});
