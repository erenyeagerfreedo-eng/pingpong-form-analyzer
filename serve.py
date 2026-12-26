#!/usr/bin/env python3
"""Zero-dependency local HTTP server for the Ping-Pong Form Analyzer."""

import argparse
import functools
import os
import sys
import threading
import time
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


APP_DIR = Path(__file__).resolve().parent
DEFAULT_PORT = 8765
MAX_PORT_TRIES = 11  # 8765..8775


class NoCacheHandler(SimpleHTTPRequestHandler):
    """Serve app files with explicit MIME types and no-store headers on web assets."""

    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".wasm": "application/wasm",
        ".task": "application/octet-stream",
    }

    def end_headers(self) -> None:
        path = self.path.split("?", 1)[0].split("#", 1)[0].lower()
        if path == "/" or path.endswith((".html", ".htm", ".js", ".mjs", ".css")):
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
            self.send_header("Pragma", "no-cache")
            self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, format: str, *args) -> None:
        # Keep console output clean and ignore benign aborted connections.
        msg = format % args
        if "favicon.ico" in msg:
            return
        sys.stdout.write(f"[HTTP] {msg}\n")
        sys.stdout.flush()


def bind_server(host: str, start_port: int, directory: Path) -> tuple[ThreadingHTTPServer, int]:
    handler = functools.partial(NoCacheHandler, directory=str(directory))
    last_err: OSError | None = None
    for offset in range(MAX_PORT_TRIES):
        port = start_port + offset
        try:
            httpd = ThreadingHTTPServer((host, port), handler)
            httpd.daemon_threads = True
            return httpd, port
        except OSError as exc:
            last_err = exc
    raise RuntimeError(
        f"Failed to bind {host}:{start_port}-{start_port + MAX_PORT_TRIES - 1}: {last_err}"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Start Ping-Pong Form Analyzer local server.")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Preferred port (default: 8765)")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--no-browser", action="store_true", help="Do not auto-open browser")
    args = parser.parse_args()

    os.chdir(APP_DIR)
    try:
        httpd, port = bind_server(args.host, args.port, APP_DIR)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr, flush=True)
        return 1

    url = f"http://{args.host}:{port}/review.html"
    print("=" * 56, flush=True)
    print(f"Ping-Pong Form Analyzer running at: {url}", flush=True)
    print(f"Serving folder: {APP_DIR}", flush=True)
    print("Keep this window open while reviewing. Close it to stop.", flush=True)
    print("=" * 56, flush=True)

    if not args.no_browser:
        def _open() -> None:
            time.sleep(0.25)
            try:
                webbrowser.open(url)
            except Exception as exc:
                print(f"[WARN] Could not auto-open browser: {exc}", flush=True)

        threading.Thread(target=_open, daemon=True).start()

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[INFO] Server stopped by user.", flush=True)
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
