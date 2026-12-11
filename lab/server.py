from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

PAGE = Path(__file__).with_name("index.html")
REDIRECTS = {"/start": "/middle", "/middle": "/"}


class LabHandler(BaseHTTPRequestHandler):
    def reply(self, content_type, body):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in REDIRECTS:
            self.send_response(302)
            self.send_header("Location", REDIRECTS[path])
            self.end_headers()
        elif path == "/":
            self.reply("text/html; charset=utf-8", PAGE.read_bytes())
        else:
            self.send_error(404)

    def do_POST(self):
        if urlsplit(self.path).path == "/done":
            self.reply("text/plain; charset=utf-8", b"Demo submission reached the local server.")
        else:
            self.send_error(404)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), LabHandler) as server:
        print("Open http://127.0.0.1:8765/ in Chrome.", flush=True)
        server.serve_forever()
