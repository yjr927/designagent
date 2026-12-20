"""Run Forma on a Mac or in a private GitHub Codespace: python3 server.py"""
import argparse
import getpass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import secrets
import sys
import threading
from urllib.parse import urlsplit, quote
import webbrowser

from openai_service import DESIGN_MODEL, IMAGE_MODEL, ServiceError, design, icons, request_openai

ROOT = Path(__file__).resolve().parent
PUBLIC = {"index.html", "assets/art.js", "demo/Forma-Demo.html", "demo/Forma-Demo.mp4"}
PUBLIC.update("src/"+filename for filename in (
    "style.css", "desk.css", "demo.css", "agent.js", "graphics.js", "studio.js",
    "demo.js", "cloud.js", "trace.js", "app.js"))
MAX_BODY = 3_600_000

class FormaServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, port, key):
        super().__init__(("127.0.0.1", port), Handler)
        self.key = key
        self.token = secrets.token_urlsafe(32)
        self.slot = threading.BoundedSemaphore(1)
        port = self.server_port
        self.origin = f"http://127.0.0.1:{port}"
        self.origins = {self.origin, f"http://localhost:{port}"}
        if os.getenv("CODESPACES") == "true" and os.getenv("CODESPACE_NAME"):
            domain = os.getenv("GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN", "app.github.dev")
            self.origin = f"https://{os.environ['CODESPACE_NAME']}-{port}.{domain}"
            self.origins.add(self.origin)

class Handler(BaseHTTPRequestHandler):
    server_version = "Forma"

    def log_message(self, *args):
        pass

    def reply(self, status, body, mime="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy",
            "default-src 'self'; script-src 'self' 'sha256-T/XEdzhXkAgzobDahc2G48ycyjVn0QWW8/nYCJ3BOnI='; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; "
            "frame-ancestors 'none'; form-action 'none'")
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def authorized(self):
        offered = self.headers.get("Authorization", "").encode()
        return secrets.compare_digest(offered, ("Bearer " + self.server.token).encode())

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/status":
            return self.reply(200, {"available": bool(self.server.key), "paired": self.authorized(),
                                    "textModel":DESIGN_MODEL,"imageModel":IMAGE_MODEL})
        filename = path.lstrip("/") or "index.html"
        if filename not in PUBLIC:
            return self.reply(404, {"error":"File not found."})
        mime = mimetypes.guess_type(filename)[0] or "application/octet-stream"
        self.reply(200, (ROOT/filename).read_bytes(), mime)

    def do_POST(self):
        routes = {"/api/design":design, "/api/icons":icons}
        handler = routes.get(self.path)
        if not handler:
            return self.reply(404, {"error":"Unknown action."})
        if self.headers.get("Origin") not in self.server.origins or not self.authorized():
            return self.reply(403, {"error":"Open the private studio link printed by the Forma server."})
        if not self.server.key:
            return self.reply(503, {"error":"Set OPENAI_API_KEY and restart Forma."})
        if self.headers.get_content_type() != "application/json":
            return self.reply(415, {"error":"Expected JSON."})
        try:
            size = int(self.headers.get("Content-Length", 0))
        except ValueError:
            size = 0
        if not 0 < size <= MAX_BODY:
            return self.reply(413, {"error":"Choose fewer or smaller references."})
        if not self.server.slot.acquire(blocking=False):
            return self.reply(429, {"error":"A design is already generating. Wait for it to finish."})
        try:
            self.connection.settimeout(20)
            request = json.loads(self.rfile.read(size))
            if not isinstance(request,dict):
                raise ValueError
            self.reply(200, handler(request, self.server.key))
        except (ValueError, UnicodeError, RecursionError):
            self.reply(400, {"error":"Invalid request data."})
        except ServiceError as error:
            self.reply(error.status, {"error":str(error)})
        except OSError:
            self.reply(408, {"error":"Request interrupted."})
        except Exception:
            self.reply(500, {"error":"Forma could not finish the request."})
        finally:
            self.server.slot.release()

def main():
    parser = argparse.ArgumentParser(description="Forma design studio")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--open", action="store_true", help="Open the private link in your browser")
    parser.add_argument("--check", action="store_true", help="Check both model permissions")
    args = parser.parse_args()
    key = os.getenv("OPENAI_API_KEY", "").strip()
    if not key and sys.stdin.isatty():
        key = getpass.getpass("OpenAI API key (hidden, press Enter for local mode): ").strip()
    if args.check:
        if not key:
            sys.exit("Set OPENAI_API_KEY first.")
        for model in (DESIGN_MODEL, IMAGE_MODEL):
            try:
                request_openai(key, "models/" + quote(model,safe=""))
            except ServiceError as error:
                sys.exit(str(error))
            print("Model available:", model)
        return
    with FormaServer(args.port,key) as server:
        link = server.origin + ("/#connect="+server.token if key else "/")
        print("Open this private Forma link in your browser:\n"+link,flush=True)
        if args.open:
            webbrowser.open(link)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()

