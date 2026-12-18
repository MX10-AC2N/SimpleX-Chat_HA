"""Optional HTTPS voice recorder served by the integration itself.

Browsers only open a microphone on secure pages, and a Home Assistant opened
over `http://` on the LAN is not one. When the option *Voice recorder port* is
set, the integration also listens on that port over HTTPS with a self-signed
certificate it generates. A small recorder page served there is a secure
context: open it once (accept the certificate warning), record, and the voice
message goes through the usual upload pipeline.

The page lives on another origin than Home Assistant, so it cannot use the
user's login. Access is granted by a short-lived random token that an
administrator creates from the dashboard (`simplex/recorder_link`); it is bound
to one conversation.
"""

from __future__ import annotations

import datetime as dt
import ipaddress
import logging
import secrets
import ssl
import time
from pathlib import Path
from typing import Any

from aiohttp import web
from homeassistant.core import HomeAssistant

from .const import DOMAIN, MAX_UPLOAD_BYTES
from .http import process_upload

_LOGGER = logging.getLogger(__name__)

TOKEN_TTL = 600  # seconds
MAX_TOKENS = 20
PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SimpleX</title>
<style>
:root{--bg:#f3f5f4;--fg:#15201c;--card:#fff;--acc:#1f8f6b;--mut:#66736e;--err:#c0392b}
@media(prefers-color-scheme:dark){:root{--bg:#10151a;--fg:#e8efec;--card:#1b232a;--mut:#93a39c}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--fg);font:16px/1.4 system-ui,sans-serif;padding:16px}
main{width:min(420px,100%);background:var(--card);border-radius:20px;padding:24px;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.15)}
h1{font-size:18px;margin:0 0 4px}p{margin:0 0 16px;color:var(--mut);font-size:14px}
#rec{width:96px;height:96px;border-radius:50%;border:0;background:var(--acc);color:#fff;cursor:pointer;display:inline-grid;place-items:center;margin:8px 0}
#rec svg{width:42px;height:42px;stroke:#fff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#rec.on{background:var(--err);animation:p 1.2s infinite}@keyframes p{50%{box-shadow:0 0 0 14px rgba(192,57,43,.2)}}
#time{font-size:28px;font-variant-numeric:tabular-nums;margin:4px 0 12px}
audio{width:100%;margin:8px 0}.row{display:flex;gap:8px;justify-content:center;margin-top:8px}
button.b{padding:10px 18px;border-radius:999px;border:1px solid var(--mut);background:transparent;color:inherit;font:inherit;cursor:pointer}
button.b.p{background:var(--acc);border-color:var(--acc);color:#fff}#msg{min-height:22px;margin-top:14px;font-size:14px}.err{color:var(--err)}.ok{color:var(--acc)}
[hidden]{display:none!important}
</style></head><body><main>
<h1 id="title">Voice message</h1><p id="to"></p>
<div id="rec-zone"><button id="rec" aria-label="Record"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><div id="time">0:00</div></div>
<div id="review" hidden><audio id="player" controls></audio><div class="row"><button class="b" id="again"></button><button class="b p" id="send"></button></div></div>
<div id="msg"></div></main>
<script>
const L=(navigator.language||'en').startsWith('fr')?{title:'Message vocal',to:'Pour',tap:'Appuyez pour enregistrer, puis pour arrêter.',again:'Recommencer',send:'Envoyer',sending:'Envoi…',sent:'Envoyé ✔',bad:'Lien expiré : rouvrez l’enregistreur depuis Home Assistant.',mic:'Micro refusé ou indisponible.',insecure:'Cette page n’est pas sécurisée : acceptez le certificat puis rechargez.',fail:'Échec de l’envoi : '}:{title:'Voice message',to:'To',tap:'Tap to record, tap again to stop.',again:'Record again',send:'Send',sending:'Sending…',sent:'Sent ✔',bad:'Link expired: reopen the recorder from Home Assistant.',mic:'Microphone refused or unavailable.',insecure:'This page is not secure: accept the certificate, then reload.',fail:'Send failed: '};
const $=i=>document.getElementById(i),T=new URLSearchParams(location.search).get('t')||'';
let rec,chunks=[],stream,start=0,timer,blob,seconds=0,ext='.webm';
$('title').textContent=L.title;$('again').textContent=L.again;$('send').textContent=L.send;$('msg').textContent=L.tap;
const say=(t,c)=>{$('msg').textContent=t;$('msg').className=c||''};
fetch('state?t='+encodeURIComponent(T)).then(r=>r.json()).then(s=>{if(!s.valid){say(L.bad,'err');$('rec').disabled=true}else $('to').textContent=L.to+' '+s.name}).catch(()=>{});
function mime(){for(const [m,e] of [['audio/mp4',".m4a"],['audio/webm;codecs=opus','.webm'],['audio/ogg;codecs=opus','.ogg']])if(window.MediaRecorder&&MediaRecorder.isTypeSupported(m)){ext=e;return m}ext='.webm';return''}
async function toggle(){
 if(rec&&rec.state==='recording'){rec.stop();return}
 if(!window.isSecureContext||!navigator.mediaDevices){say(L.insecure,'err');return}
 try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){say(L.mic,'err');return}
 const m=mime();chunks=[];rec=new MediaRecorder(stream,m?{mimeType:m}:undefined);
 rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
 rec.onstop=()=>{clearInterval(timer);stream.getTracks().forEach(t=>t.stop());$('rec').classList.remove('on');
  seconds=Math.max(1,Math.round((Date.now()-start)/1000));blob=new Blob(chunks,{type:(rec.mimeType||'audio/webm').split(';')[0]});
  $('player').src=URL.createObjectURL(blob);$('rec-zone').hidden=true;$('review').hidden=false;say('')};
 rec.start();start=Date.now();$('rec').classList.add('on');say('');
 timer=setInterval(()=>{const s=Math.floor((Date.now()-start)/1000);$('time').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(s>=600)rec.stop()},250)}
$('rec').onclick=toggle;
$('again').onclick=()=>{$('review').hidden=true;$('rec-zone').hidden=false;$('time').textContent='0:00';say(L.tap)};
$('send').onclick=async()=>{
 $('send').disabled=true;say(L.sending);
 const f=new FormData();f.append('t',T);f.append('duration',String(seconds));f.append('file',blob,'voice'+ext);
 try{const r=await fetch('upload',{method:'POST',body:f});const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.success)throw new Error(j.error||('HTTP '+r.status));
  say(L.sent,'ok');$('review').hidden=true;$('rec-zone').hidden=false;$('time').textContent='0:00'}
 catch(e){say(L.fail+e.message,'err')}finally{$('send').disabled=false}};
</script></body></html>
"""


class RecorderTokens:
    """Short-lived tokens that let the HTTPS page send to one conversation."""

    def __init__(self) -> None:
        self._tokens: dict[str, dict[str, Any]] = {}

    def create(self, alias: str, entry_id: str, name: str, ttl: int = TOKEN_TTL) -> str:
        self._purge()
        while len(self._tokens) >= MAX_TOKENS:
            self._tokens.pop(next(iter(self._tokens)))
        token = secrets.token_urlsafe(24)
        self._tokens[token] = {
            "alias": alias,
            "entry_id": entry_id,
            "name": name,
            "expires": time.monotonic() + ttl,
        }
        return token

    def get(self, token: str) -> dict[str, Any] | None:
        info = self._tokens.get(token or "")
        if not info:
            return None
        if info["expires"] < time.monotonic():
            self._tokens.pop(token, None)
            return None
        return info

    def _purge(self) -> None:
        now = time.monotonic()
        for tok in [t for t, i in self._tokens.items() if i["expires"] < now]:
            del self._tokens[tok]


def ensure_certificate(directory: Path) -> tuple[Path, Path]:
    """Create (once) a self-signed certificate; blocking, run in an executor."""
    from cryptography import x509  # noqa: PLC0415
    from cryptography.hazmat.primitives import hashes, serialization  # noqa: PLC0415
    from cryptography.hazmat.primitives.asymmetric import ec  # noqa: PLC0415
    from cryptography.x509.oid import NameOID  # noqa: PLC0415

    cert_path, key_path = directory / "recorder.crt", directory / "recorder.key"
    if cert_path.is_file() and key_path.is_file():
        return cert_path, key_path
    directory.mkdir(parents=True, exist_ok=True)
    key = ec.generate_private_key(ec.SECP256R1())
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Home Assistant SimpleX recorder")])
    now = dt.datetime.now(dt.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - dt.timedelta(days=1))
        .not_valid_after(now + dt.timedelta(days=3650))
        .add_extension(
            x509.SubjectAlternativeName(
                [x509.DNSName("homeassistant.local"), x509.DNSName("localhost"), x509.IPAddress(ipaddress.ip_address("127.0.0.1"))]
            ),
            critical=False,
        )
        .sign(key, hashes.SHA256())
    )
    key_path.write_bytes(
        key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        )
    )
    key_path.chmod(0o600)
    cert_path.write_bytes(cert.public_bytes(serialization.Encoding.PEM))
    return cert_path, key_path


def build_app(hass: HomeAssistant, tokens: RecorderTokens, upload=process_upload) -> web.Application:
    """The tiny web app behind the HTTPS port: page, token check, upload."""

    async def page(_request: web.Request) -> web.Response:
        return web.Response(text=PAGE, content_type="text/html", headers={"Cache-Control": "no-store"})

    async def state(request: web.Request) -> web.Response:
        info = tokens.get(request.query.get("t", ""))
        return web.json_response({"valid": bool(info), "name": (info or {}).get("name", "")})

    async def post_upload(request: web.Request) -> web.Response:
        try:
            form = await request.post()
        except Exception as exc:  # noqa: BLE001
            return web.json_response({"success": False, "error": f"Invalid upload: {exc}"}, status=400)
        info = tokens.get(str(form.get("t", "")))
        if not info:
            return web.json_response({"success": False, "error": "expired"}, status=403)
        data = {
            "alias": info["alias"],
            "entry_id": info["entry_id"],
            "kind": "audio",  # the recorder only ever sends voice messages
            "duration": form.get("duration", ""),
            "file": form.get("file"),
        }
        return await upload(hass, data)

    app = web.Application(client_max_size=MAX_UPLOAD_BYTES + 1024 * 1024)
    app.router.add_get("/", page)
    app.router.add_get("/state", state)
    app.router.add_post("/upload", post_upload)
    return app


async def async_setup_recorder(hass: HomeAssistant, entry: Any, port: int):
    """Start the HTTPS recorder on `port`; returns an async stop callable (or None when disabled/failed)."""
    if not port:
        return None
    tokens = hass.data.setdefault(f"{DOMAIN}_recorder_tokens", RecorderTokens())
    try:
        cert, key = await hass.async_add_executor_job(
            ensure_certificate, Path(hass.config.path(".storage", "simplex_recorder"))
        )
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        await hass.async_add_executor_job(context.load_cert_chain, str(cert), str(key))
        runner = web.AppRunner(build_app(hass, tokens))
        await runner.setup()
        await web.TCPSite(runner, "0.0.0.0", port, ssl_context=context).start()
    except Exception:  # noqa: BLE001 - never block the integration for an optional feature
        _LOGGER.exception("SimpleX HTTPS recorder could not start on port %s", port)
        return None
    _LOGGER.info("SimpleX HTTPS recorder listening on port %s (self-signed certificate)", port)

    async def _stop() -> None:
        await runner.cleanup()

    return _stop
