from __future__ import annotations

import hmac


def require_token(authorization_header: str | None, expected_token: str) -> None:
    if not authorization_header:
        raise PermissionError("Missing Authorization header")

    prefix = "Bearer "
    if not authorization_header.startswith(prefix):
        raise PermissionError("Invalid Authorization header format")

    supplied = authorization_header[len(prefix) :]
    if not hmac.compare_digest(supplied, expected_token):
        raise PermissionError("Invalid Authorization token")
