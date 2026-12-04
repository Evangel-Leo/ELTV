"""Serve the simulator and APK on the private workspace preview."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APK = Path(os.environ.get('MAJOR_PREVIEW_APK', ROOT / 'out' / 'ELTV.apk'))
DATA = Path(os.environ.get('ELTV_PREVIEW_FEED', ROOT / 'data' / 'preview-snapshot.json'))

class Preview(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/ELTV.apk':
            if not APK.is_file():
                self.send_error(404)
                return
            self.send_bytes(APK.read_bytes(), 'application/vnd.android.package-archive', APK.name)
        elif self.path == '/data/current.json':
            if not DATA.is_file():
                self.send_error(404)
                return
            self.send_bytes(DATA.read_bytes(), 'application/json; charset=utf-8')
        else:
            super().do_GET()

    def send_bytes(self, body, mime, filename=None):
        self.send_response(200)
        self.send_header('Content-Type', mime)
        if filename:
            self.send_header('Content-Disposition', 'attachment; filename="ELTV.apk"')
        else:
            self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

if __name__ == '__main__':
    ThreadingHTTPServer(('0.0.0.0', 3000), partial(Preview, directory=ROOT / 'app')).serve_forever()
