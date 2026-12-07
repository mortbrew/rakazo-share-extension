# Send to Rakazo — Edge extension

Right-click any YouTube video or link → **Send to Rakazo** → the video gets summarized by the
Video Summarizer bot and the summary lands in its chat.

## Install (one time)

1. In Edge, go to `edge://extensions`.
2. Turn on **Developer mode** (bottom-left).
3. Click **Load unpacked** and pick this folder.
4. Right-click the **Send to Rakazo** icon in the toolbar → **Options**.
5. In Rakazo, open Video Summarizer's chat → **Routines** → **Summarize a shared link** → its
   **Webhook** trigger. Click the eye to reveal the **key**, then copy the **URL** and the **key**
   into the options page and **Save**.
6. Use **Send this tab to test** once — it prints Rakazo's HTTP status and reply.
7. Pin the icon, then right-click a YouTube video anywhere and choose **Send to Rakazo**.

## What it sends

```
POST <the routine's webhook URL>
Authorization: Bearer <key>
webhook-id / webhook-timestamp / webhook-signature   (Standard Webhooks HMAC-SHA256)
{"url":"https://www.youtube.com/watch?v=...","title":"...","source":"edge-extension"}
```

The bearer header is the one the routine card shows. The signature is a second, equivalent way to
prove the key; Rakazo accepts either. The HMAC is keyed with the key's own text, matching the
server. The routine's "only when it contains" filter is set to `youtube.com, youtu.be`, so a
non-YouTube share is answered and ignored.

## Status badges

- **OK** (green): accepted. The summary appears in the bot's chat a little later.
- **!** (red): rejected. The notification carries Rakazo's HTTP status and reply; `401` means the
  key in Options doesn't match the routine's key, `404` means the URL is another trigger's.

## Notes

- The bot's webhook key belongs to the bot, so the same key works for any of its webhook routines.
  The URL is per routine only in that it names the bot: `/api/v1/bots/<botId>/webhook`.
- Rakazo shows a key once; if it's lost, rotate it in the routine's trigger card and paste the new
  one here.
- Requests go from the extension straight to Rakazo over HTTPS, wherever it is reachable — Pangolin
  in front of it needs no change, since the route is public and answers 401 on its own.
- Unpacked extensions stay loaded until you remove them; Edge shows a "Developer mode extensions"
  warning on startup that you can dismiss.
- Editing any file here needs a **Reload** on `edge://extensions` to take effect.
