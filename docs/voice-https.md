# Voice messages: why HTTPS, and how to get it on your LAN

Recording a voice message from the dashboard uses the device microphone. Browsers (and the Home Assistant mobile apps, which are browsers inside) only grant a microphone to **secure pages**: `https://…` or `localhost`. On `http://192.168.1.10:8123` the microphone API simply does not exist, whatever permission you give. This is a platform rule, the integration cannot work around it.

When Home Assistant is opened over `http://`, the microphone button shows an explanation and lets you **send an existing recording** instead (a `.m4a` made with any recorder app plays best on the SimpleX apps).

## Built-in option: the integration's own HTTPS recorder

No domain, no proxy. In *Configure → Advanced settings*, set **HTTPS voice recorder port** (for example `8124`; `0` = off). The integration then listens on that port over HTTPS with a self-signed certificate that it generates itself (stored in `.storage/simplex_recorder/`).

From the dashboard, tap the microphone: the sheet offers **Record on a secure page** (QR code + button). Open it, accept the browser's certificate warning once (*Advanced → Continue*), allow the microphone, record and send. The page only sends to the conversation it was opened for, with a link that expires after 10 minutes and can only be created by an administrator.

Notes: open it in the phone's browser (the QR code / "Open" button); the Home Assistant app's own web view may refuse a self-signed certificate. The port must be reachable from your device on the LAN (with Docker: publish it, e.g. `8124:8124` or use host networking). Do not forward it to the Internet.

## Other options to record directly

### 1. Home Assistant Cloud (Nabu Casa)
Open Home Assistant through your `https://….ui.nabu.casa` address. In the mobile app you can use it as the external URL; the app still uses your local address at home unless you leave the internal URL empty.

### 2. A reverse proxy with a real certificate (recommended on a LAN)

Step-by-step guide for this repository's Docker layout (French): [https-npm.md](https-npm.md).

You do not have to expose anything to the Internet:

1. Get a free domain, e.g. a [DuckDNS](https://www.duckdns.org) sub-domain, and point it to your **LAN** IP (the one of the proxy).
2. Run [Nginx Proxy Manager](https://nginxproxymanager.com) (or Caddy / Traefik) and request a Let's Encrypt certificate with the **DNS challenge** (no open port needed). Add a proxy host `ha.yourname.duckdns.org` → `http://<HA IP>:8123` with WebSockets enabled.
3. Tell Home Assistant to trust the proxy in `configuration.yaml`:
   ```yaml
   http:
     use_x_forwarded_for: true
     trusted_proxies:
       - 192.168.1.20   # the proxy's IP (or its Docker network)
   ```
4. Use `https://ha.yourname.duckdns.org` in the browser and as the app's internal/external URL.

If your router refuses to resolve a public name to a private address ("DNS rebinding protection"), add a local DNS rewrite for that name (router, Pi-hole, AdGuard Home).

### 3. Desktop only: allow one insecure origin
In Chrome/Edge: `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, add `http://<HA IP>:8123`, enable, relaunch. This works for a browser on a PC, **not** in the phone app.

## Checking
Open the dashboard, press the microphone. If the explanation sheet still appears, the page is still served over `http://`. If the browser asks for permission, allow it (Android app: *Settings → Apps → Home Assistant → Permissions → Microphone*).

## Format
Browsers record WebM/Opus. When `ffmpeg` is available in the Home Assistant environment (it is in Home Assistant OS and the official container) the recording is converted to AAC `.m4a` before sending, so it also plays on iOS. Without `ffmpeg` it is sent as recorded.
