import sys
import json
import re
import shutil
import struct
from pathlib import Path

SOURCE_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("./songs")
LIB_DIR = Path("./library")
DB_PATH = LIB_DIR / "library.json"
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}

def clean(text):
    return re.sub(r'[<>:"/\\|?*]', "", str(text)).strip() or "Unknown"

def read_m4a_tags(filepath):
    tags = {"track": None, "disc": 1, "title": None, "artist": None, "album": None, "cover": None}
    containers = {b"moov", b"udta", b"meta", b"ilst"}

    def parse_atoms(data, offset=0, end=None):
        if end is None:
            end = len(data)
        while offset + 8 <= end:
            size, atom_type = struct.unpack(">I4s", data[offset:offset + 8])
            if size < 8 or offset + size > end:
                break
            payload_start = offset + 8 + (4 if atom_type == b"meta" else 0)

            if atom_type in containers:
                parse_atoms(data, payload_start, offset + size)
            elif atom_type in {b"trkn", b"disk", b"\xa9nam", b"\xa9ART", b"\xa9alb", b"covr"}:
                if payload_start + 16 <= offset + size:
                    d_size, d_type = struct.unpack(">I4s", data[payload_start:payload_start + 8])
                    if d_type == b"data":
                        val = data[payload_start + 16 : payload_start + d_size]
                        if atom_type == b"trkn" and len(val) >= 4:
                            t = struct.unpack(">H", val[2:4])[0]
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
            offset += size

    parse_atoms(filepath.read_bytes())
    return tags

if not SOURCE_DIR.exists():
    print(f"Folder not found: {SOURCE_DIR.resolve()}")
    sys.exit(1)

LIB_DIR.mkdir(exist_ok=True)
all_m4a = sorted(SOURCE_DIR.rglob("*.m4a"), key=lambda f: f.stat().st_mtime)
fallback_counters = {}

for src_file in all_m4a:
    meta = read_m4a_tags(src_file)

    album = clean(meta["album"] or (src_file.parent.name if src_file.parent != SOURCE_DIR else "Singles"))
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

    album_dir = LIB_DIR / album
    album_dir.mkdir(exist_ok=True)

    dest_file = album_dir / f"{track_num:02d}_{artist} - {title}.m4a"
    if not dest_file.exists():
        shutil.copy2(src_file, dest_file)
        print(f"  [+] {album}/{dest_file.name}")

    cover_path = album_dir / "cover.jpg"
    if not cover_path.exists():
        if meta["cover"]:
            cover_path.write_bytes(meta["cover"])
        else:
            folder_imgs = [f for f in src_file.parent.iterdir() if f.suffix.lower() in IMAGE_EXTS]
            if folder_imgs:
                shutil.copy2(folder_imgs[0], cover_path)

albums = []
for album_dir in sorted(p for p in LIB_DIR.iterdir() if p.is_dir()):
    tracks = []
    for f in sorted(album_dir.glob("*.m4a")):
        m = re.match(r"^(\d+)_(.+?) - (.+)\.m4a$", f.name)
        tracks.append({
            "index": int(m.group(1)) if m else 999,
            "artist": m.group(2) if m else "Unknown",
            "title": m.group(3) if m else f.stem,
            "src": f.relative_to(LIB_DIR).as_posix()
        })
    tracks.sort(key=lambda t: t["index"])
    if tracks:
        cover = album_dir / "cover.jpg"
        albums.append({
            "album": album_dir.name,
            "cover": cover.relative_to(LIB_DIR).as_posix() if cover.exists() else None,
            "tracks": tracks
        })

DB_PATH.write_text(json.dumps({"albums": albums}, indent=2), encoding="utf-8")
print(f"\nDone! Organized {len(all_m4a)} tracks across {len(albums)} album(s).")