"""File uploads: images only, size-limited, renamed, type checked by content (not by filename)."""

import secrets
from pathlib import Path

import httpx

from app.core.config import get_settings
from app.core.errors import AppError, bad_request

# Magic-byte signatures for the formats we accept.
_SIGNATURES: list[tuple[bytes, int, str, str]] = [
    (b"\x89PNG\r\n\x1a\n", 0, "png", "image/png"),
    (b"\xff\xd8\xff", 0, "jpg", "image/jpeg"),
    (b"GIF87a", 0, "gif", "image/gif"),
    (b"GIF89a", 0, "gif", "image/gif"),
]



def _supabase_auth(key: str) -> dict[str, str]:
    """Works with both Supabase key styles: new secret keys (sb_secret_...) go in `apikey`; legacy
    service_role JWTs are also sent as a bearer token."""
    headers = {"apikey": key}
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    return headers

def sniff_image(data: bytes) -> tuple[str, str]:
    for sig, offset, ext, mime in _SIGNATURES:
        if data[offset : offset + len(sig)] == sig:
            return ext, mime
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp", "image/webp"
    raise bad_request("unsupported_file", "Upload a PNG, JPEG, WebP or GIF image")


_CODE_EXTS = {
    "py",
    "js",
    "jsx",
    "ts",
    "tsx",
    "java",
    "c",
    "cpp",
    "cc",
    "h",
    "hpp",
    "cs",
    "go",
    "rs",
    "rb",
    "php",
    "html",
    "css",
    "sql",
    "txt",
    "md",
    "json",
    "kt",
    "swift",
}


def _store_bytes(data: bytes, folder: str, ext: str, mime: str) -> str:
    s = get_settings()
    name = f"{folder}/{secrets.token_hex(12)}.{ext}"

    if s.storage_backend == "supabase":
        if not (s.supabase_url and s.supabase_service_key):
            raise AppError(500, "storage_unconfigured", "File storage isn't configured")
        url = f"{s.supabase_url.rstrip('/')}/storage/v1/object/{s.supabase_bucket}/{name}"
        try:
            r = httpx.post(
                url,
                content=data,
                headers={**_supabase_auth(s.supabase_service_key), "Content-Type": mime, "x-upsert": "false"},
                timeout=30,
            )
            r.raise_for_status()
        except httpx.HTTPError as exc:
            raise AppError(502, "upload_failed", "Could not store the file") from exc
        return f"{s.supabase_url.rstrip('/')}/storage/v1/object/public/{s.supabase_bucket}/{name}"

    root = Path(s.media_root)
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return f"{s.media_url.rstrip('/')}/{name}"


def save_image(data: bytes, folder: str) -> str:
    """Store the image and return its public URL."""
    s = get_settings()
    if len(data) == 0:
        raise bad_request("empty_file", "The file is empty")
    if len(data) > s.max_upload_mb * 1024 * 1024:
        raise bad_request("file_too_large", f"Images must be under {s.max_upload_mb} MB")
    ext, mime = sniff_image(data)
    return _store_bytes(data, folder, ext, mime)


def save_code_file(data: bytes, folder: str, filename: str | None = None) -> str:
    """Store a text/code artifact for the code-fix round. Returns public URL."""
    s = get_settings()
    if len(data) == 0:
        raise bad_request("empty_file", "The file is empty")
    if len(data) > s.max_upload_mb * 1024 * 1024:
        raise bad_request("file_too_large", f"Files must be under {s.max_upload_mb} MB")

    ext = (Path(filename or "solution.txt").suffix.lstrip(".") or "txt").lower()
    if ext not in _CODE_EXTS:
        raise bad_request(
            "unsupported_file",
            "Upload a code/text file (.py, .js, .ts, .java, .txt, …)",
        )
    try:
        data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise bad_request("unsupported_file", "Code files must be UTF-8 text") from exc

    mime = "text/plain; charset=utf-8"
    return _store_bytes(data, folder, ext, mime)
