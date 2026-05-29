#!/usr/bin/env python3
"""HTTP server for Python <-> C converter (stdlib only, no pip required)."""

import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from converter import convert

PORT = int(os.environ.get("PORT", "3000"))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND = os.path.join(ROOT, "frontend")


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(f"[{self.log_date_time_string()}] {fmt % args}")

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length else b"{}"
        return json.loads(raw.decode("utf-8") or "{}")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path

        if path == "/api/health":
            return self._send_json(200, {"status": "ok", "service": "python-c-converter"})

        if path == "/" or path == "":
            path = "/index.html"

        file_path = os.path.normpath(os.path.join(FRONTEND, path.lstrip("/")))
        if not file_path.startswith(FRONTEND) or not os.path.isfile(file_path):
            file_path = os.path.join(FRONTEND, "index.html")

        mime, _ = mimetypes.guess_type(file_path)
        with open(file_path, "rb") as f:
            data = f.read()

        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        path = urlparse(self.path).path

        if path != "/api/convert":
            return self._send_json(404, {"error": "Not found"})

        try:
            body = self._read_json()
            direction = body.get("direction")
            code = body.get("code", "")

            if not direction:
                return self._send_json(400, {"error": "direction is required"})
            if not isinstance(code, str) or not code.strip():
                return self._send_json(400, {"error": "code must be a non-empty string"})

            converted = convert(direction, code)
            return self._send_json(200, {"converted": converted, "direction": direction})
        except ValueError as e:
            return self._send_json(400, {"error": str(e)})
        except json.JSONDecodeError:
            return self._send_json(400, {"error": "Invalid JSON body"})


def main():
    os.chdir(ROOT)
    server = ThreadingHTTPServer(("", PORT), Handler)
    print(f"Python <-> C Converter running at http://localhost:{PORT}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
