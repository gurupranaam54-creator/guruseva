import re
from urllib.parse import parse_qs, urlsplit

from app.models import SongProvider

YOUTUBE_ID = re.compile(r"[A-Za-z0-9_-]{11}")
SPOTIFY_PATH = re.compile(r"/(?:intl-[a-z]+/)?(track|album|playlist|episode)/([A-Za-z0-9]{22})/?")


def parse_song_link(url: str) -> tuple[SongProvider, str] | None:
    """Reduce a pasted link to a provider and id.

    Only the id is stored and the player address is rebuilt from it, so a pasted link
    can never place an unknown website inside our pages.
    """
    parts = urlsplit(url.strip())
    if parts.scheme not in ("http", "https"):
        return None
    host = (parts.hostname or "").removeprefix("www.").removeprefix("m.")

    if host == "open.spotify.com":
        match = SPOTIFY_PATH.fullmatch(parts.path)
        return (SongProvider.SPOTIFY, f"{match[1]}/{match[2]}") if match else None

    if host == "youtu.be":
        video_id = parts.path.strip("/")
    elif host in ("youtube.com", "music.youtube.com"):
        if parts.path == "/watch":
            video_id = parse_qs(parts.query).get("v", [""])[0]
        else:
            prefix, _, video_id = parts.path.strip("/").partition("/")
            if prefix not in ("embed", "live", "shorts"):
                return None
    else:
        return None
    return (SongProvider.YOUTUBE, video_id) if YOUTUBE_ID.fullmatch(video_id) else None
