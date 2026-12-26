#!/usr/bin/env python3
"""BaseTools One-Click Local Preview Launcher (auto-picks free port & opens browser)."""
import http.server
import socketserver
import threading
import time
import webbrowser
from functools import partial
from pathlib import Path

DIST = Path(__file__).resolve().parent / "dist"


def find_server(start_port: int = 8765):
    handler = partial(http.server.SimpleHTTPRequestHandler, directory=str(DIST))
    for port in range(start_port, start_port + 20):
        try:
            socketserver.TCPServer.allow_reuse_address = True
            httpd = socketserver.TCPServer(("127.0.0.1", port), handler)
            return port, httpd
        except OSError:
            continue
    raise RuntimeError("No free port available between 8765 and 8784.")


def main() -> None:
    port, httpd = find_server(8765)
    url = f"http://127.0.0.1:{port}/"
    print("=" * 56)
    print(f"  BaseTools V2 已启动！正在自动打开浏览器：{url}")
    print("  （关闭本窗口即可停止本地预览）")
    print("=" * 56)

    def open_later():
        time.sleep(0.5)
        webbrowser.open(url)

    threading.Thread(target=open_later, daemon=True).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止本地预览。")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
