import re

from rest_framework import serializers

MOBILE_RE = re.compile(r"^(\+91)?[6-9]\d{9}$")


def validate_mobile(value: str) -> str:
    """Accept a 10-digit Indian mobile number (starts with 6-9), optional +91 prefix."""
    cleaned = re.sub(r"[\s-]", "", value or "")
    if not MOBILE_RE.match(cleaned):
        raise serializers.ValidationError(
            "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9 (optionally prefixed with +91)."
        )
    return cleaned[-10:]


def validate_strong_password(value: str) -> str:
    missing = []
    if len(value) < 8:
        missing.append("at least 8 characters")
    if not re.search(r"[A-Z]", value):
        missing.append("an uppercase letter")
    if not re.search(r"[a-z]", value):
        missing.append("a lowercase letter")
    if not re.search(r"\d", value):
        missing.append("a number")
    if not re.search(r"[^A-Za-z0-9]", value):
        missing.append("a special character")
    if missing:
        raise serializers.ValidationError("Password must contain " + ", ".join(missing) + ".")
    return value
