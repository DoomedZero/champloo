#!/usr/bin/env python3
import argparse
import json
import mimetypes
import os
import re
import shutil
import socket
import struct
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote

CONFIG_FILE = Path.home() / ".champloo_config.json"
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def clean(text):
    return re.sub(r'[<>:"/\\|?*]', "", str(text)).strip() or "Unknown"


def read_m4a_tags(filepath):
    """Reads track#, disc#, title, artist, album, and cover art from .m4a binary atoms."""
    tags = {"track": None, "disc": 1, "title": None, "artist": None, "album": None, "cover": None}
    containers = {b"moov", b"udta", b"meta", b"ilst"}

    def parse_atoms(data, offset=0, end=None):
        if end is None:
            end = len(data)
        while offset + 8 <= end:
            size, atom_type = struct.unpack(">I4s", data[offset:offset + 8])
            if size == 1 and offset + 16 <= end:
                size = struct.unpack(">Q", data[offset + 8:offset + 16])[0]
                header_len = 16
            else:
                header_len = 8

            if size < header_len or offset + size > end:
                break

            payload_start = offset + header_len + (4 if atom_type == b"meta" else 0)

            if atom_type in containers:
                parse_atoms(data, payload_start, offset + size)
            elif atom_type in {b"trkn", b"disk", b"\xa9nam", b"\xa9ART", b"\xa9alb", b"covr"}:
                sub = payload_start
                while sub + 8 <= offset + size:
                    d_size, d_type = struct.unpack(">I4s", data[sub:sub + 8])
                    if d_size < 8 or sub + d_size > offset + size:
                        break
                    if d_type == b"data" and d_size >= 16:
                        val = data[sub + 16 : sub + d_size]
                        if atom_type == b"trkn":
                            t = (
                                struct.unpack(">H", val[2:4])[0]
                                if len(val) >= 4
                                else (struct.unpack(">H", val[0:2])[0] if len(val) >= 2 else 0)
                            )
                            tags["track"] = t if t > 0 else None
                        elif atom_type == b"disk" and len(val) >= 4:
                            d = struct.unpack(">H", val[2:4])[0]
                            tags["disc"] = d if d > 0 else 1
                        elif atom_type == b"\xa9nam":
                            tags["title"] = val.decode("utf-8", errors="ignore")
                        elif atom_type == b"\xa9ART":
                            tags["artist"] = val.decode("utf-8", errors="ignore")
                        elif atom_type == b"\xa9alb":
                            tags["album"] = val.decode("utf-8", errors="ignore")
                        elif atom_type == b"covr" and not tags["cover"]:
                            tags["cover"] = val
                    sub += d_size
            offset += size

    parse_atoms(filepath.read_bytes())
    return tags


def organize_raw(raw_dir: Path, lib_dir: Path):
    if not raw_dir.exists():
        print(f"Raw folder not found: {raw_dir}")
        sys.exit(1)

    lib_dir.mkdir(parents=True, exist_ok=True)
    all_m4a = sorted(raw_dir.rglob("*.m4a"), key=lambda f: f.stat().st_mtime)
    fallback_counters = {}
    added = 0

    for src_file in all_m4a:
        meta = read_m4a_tags(src_file)

        album = clean(meta["album"] or (src_file.parent.name if src_file.parent != raw_dir else "Singles"))
        artist = clean(meta["artist"] or "Unknown Artist")
        clean_stem = re.sub(r"^\d+[\s._-]+(.+?\s-\s)?", "", src_file.stem)
        title = clean(meta["title"] or clean_stem)

        prefix_match = re.match(r"^(\d{1,3})[\s._-]+", src_file.stem)
        fallback_counters[album] = fallback_counters.get(album, 0) + 1

        if prefix_match and int(prefix_match.group(1)) > 0:
            raw_track = int(prefix_match.group(1))
        elif meta["track"]:
            raw_track = meta["track"]
        else:
            raw_track = fallback_counters[album]

        track_num = (meta["disc"] * 100 + raw_track) if meta["disc"] > 1 else raw_track

        album_dir = lib_dir / album
        album_dir.mkdir(exist_ok=True)

        dest_file = album_dir / f"{track_num:02d}_{artist} - {title}.m4a"
        if not dest_file.exists():
            shutil.copy2(src_file, dest_file)
            added += 1
            print(f"  [+] {album}/{dest_file.name}")

        cover_path = album_dir / "cover.jpg"
        if not cover_path.exists():
            if meta["cover"]:
                cover_path.write_bytes(meta["cover"])
            else:
                folder_imgs = [f for f in src_file.parent.iterdir() if f.suffix.lower() in IMAGE_EXTS]
                if folder_imgs:
                    shutil.copy2(folder_imgs[0], cover_path)

    print(f"Scanned {len(all_m4a)} files ({added} new tracks copied to {lib_dir}).")
def build_json(lib_dir: Path):
    lib_dir.mkdir(parents=True, exist_ok=True)
    albums = []
    for album_dir in sorted(p for p in lib_dir.iterdir() if p.is_dir()):
        tracks = []
        for f in sorted(album_dir.glob("*.m4a")):
            m = re.match(r"^(\d+)_(.+?) - (.+)\.m4a$", f.name)
            tracks.append({
                "index": int(m.group(1)) if m else 999,
                "artist": m.group(2) if m else "Unknown",
                "title": m.group(3) if m else f.stem,
                "src": f.relative_to(lib_dir).as_posix()
            })
        tracks.sort(key=lambda t: t["index"])
        if tracks:
            cover = album_dir / "cover.jpg"
            albums.append({
                "album": album_dir.name,
                "cover": cover.relative_to(lib_dir).as_posix() if cover.exists() else None,
                "tracks": tracks
            })

    db_path = lib_dir / "library.json"
    db_path.write_text(json.dumps({"albums": albums}, indent=2), encoding="utf-8")
    print(f"Updated {db_path} ({len(albums)} album(s)).")


class _RangeFile:
    """Wraps a file object so copyfile() only reads the requested byte slice."""
    def __init__(self, f, remaining):
        self.f = f
        self.remaining = remaining

    def read(self, size=-1):
        if self.remaining <= 0:
            return b""
        to_read = self.remaining if size < 0 else min(size, self.remaining)
        data = self.f.read(to_read)
        self.remaining -= len(data)
        return data

    def close(self):
        self.f.close()


class ChamplooHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, ui_dir=None, lib_dir=None, **kwargs):
        self.ui_dir = Path(ui_dir).resolve()
        self.lib_dir = Path(lib_dir).resolve()
        super().__init__(*args, directory=str(self.ui_dir), **kwargs)

    def translate_path(self, path):
        clean_url = path.split("?", 1)[0].split("#", 1)[0]
        if clean_url == "/library" or clean_url.startswith("/library/"):
            rel = clean_url[len("/library"):].lstrip("/")
            self.directory = str(self.lib_dir)
            result = super().translate_path("/" + rel)
            self.directory = str(self.ui_dir)
            return result
        return super().translate_path(path)

    def send_head(self):
        
        url = unquote(self.path.split("?", 1)[0].split("#", 1)[0])
        if not url.startswith("/library/") and any(p.startswith(".") for p in url.split("/")):
            self.send_error(404, "File not found")
            return None
        
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            return super().send_head()
        if not os.path.exists(path):
            self.send_error(404, "File not found")
            return None

        file_size = os.path.getsize(path)
        ctype = mimetypes.guess_type(path)[0] or "application/octet-stream"
        if path.lower().endswith(".m4a"):
            ctype = "audio/mp4"

        range_header = self.headers.get("Range")
        if range_header:
            m = re.match(r"bytes=(\d+)-(\d*)", range_header)
            if m:
                start = int(m.group(1))
                end = int(m.group(2)) if m.group(2) else file_size - 1
                if start >= file_size or end >= file_size or start > end:
                    self.send_error(416, "Requested Range Not Satisfiable")
                    return None

                length = end - start + 1
                f = open(path, "rb")
                f.seek(start)
                self.send_response(206)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
                self.send_header("Content-Length", str(length))
                self.end_headers()
                return _RangeFile(f, length)

        f = open(path, "rb")
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(file_size))
        self.end_headers()
        return f


def start_server(ui_dir: Path, lib_dir: Path, port: int, open_browser: bool = True):
    if not (ui_dir / "index.html").exists():
        print(f"Warning: index.html not found in {ui_dir} (pass --ui /path/to/project)")

    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        lan_ip = s.getsockname()[0]
    except Exception:
        lan_ip = "127.0.0.1"
    finally:
        s.close()

    handler = partial(ChamplooHandler, ui_dir=ui_dir, lib_dir=lib_dir)
    server = ThreadingHTTPServer(("0.0.0.0", port), handler)
    local_url = f"http://localhost:{port}"

    print(f"\nChamploo is live!")
    print(f"  Desktop : {local_url}")
    print(f"  TV / LAN: http://{lan_ip}:{port}")
    print(f"  UI Dir  : {ui_dir}")
    print(f"  Library : {lib_dir}\n")

    if open_browser:
        threading.Timer(0.4, lambda: webbrowser.open(local_url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")


def main():
    frozen = getattr(sys, "frozen", False)  # True inside the packaged app
    saved = json.loads(CONFIG_FILE.read_text()) if CONFIG_FILE.exists() else {}
    if frozen:
        default_ui = Path(sys._MEIPASS)
    else:
        default_ui = Path(saved.get("ui", Path(__file__).resolve().parent))
    default_lib = Path(saved.get("lib", Path.home() / "Music/library"))

    parser = argparse.ArgumentParser(description="Champloo music organizer & auto-launching web server")
    parser.add_argument("--raw", type=Path, help="Folder with unorganized .m4a songs to import")
    parser.add_argument("--lib", type=Path, default=default_lib, help="Active Champloo library folder")
    parser.add_argument("--ui", type=Path, default=default_ui, help="Folder containing index.html")
    parser.add_argument("--no-serve", action="store_true", help="Only organize/index without starting the web server")
    parser.add_argument("--no-browser", action="store_true", help="Start server without opening a browser tab")
    parser.add_argument("--port", type=int, default=8000, help="Server port (default: 8000)")
    args = parser.parse_args()
    
    # double-clicked app with a "demo" folder beside it: play the demo
    demo = Path(sys.executable).parent / "demo"
    is_demo = frozen and len(sys.argv) == 1 and demo.is_dir()
    if is_demo:
        args.raw = demo
        args.lib = demo.parent / "demo-library"

    ui_dir = args.ui.expanduser().resolve()
    lib_dir = args.lib.expanduser().resolve()
    if not is_demo:
        config = {**saved, "lib": str(lib_dir)}
        if not frozen:
            config["ui"] = str(ui_dir)
        CONFIG_FILE.write_text(json.dumps(config, indent=2))

    if args.raw:
        organize_raw(args.raw.expanduser().resolve(), lib_dir)

    build_json(lib_dir)

    if not args.no_serve:
        start_server(ui_dir, lib_dir, args.port, open_browser=not args.no_browser)


if __name__ == "__main__":
    main()
