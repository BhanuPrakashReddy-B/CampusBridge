import os

from config.config import (
    GOOGLE_API_KEY,
    LLM_MODEL
)


# ---------------- API CREDENTIALS ----------------

GOOGLE_API_KEY_2 = os.getenv(
    "GOOGLE_API_KEY_2",
    ""
)


# ---------------- MODEL CONFIGURATION ----------------

LLM_FALLBACK_MODEL = os.getenv(
    "LLM_FALLBACK_MODEL",
    "gemini-3.1-flash-lite"
)


# ---------------- RETRY CONFIGURATION ----------------

GEMINI_MAX_RETRIES = int(
    os.getenv("GEMINI_MAX_RETRIES", "1")
)

GEMINI_RETRY_DELAY = float(
    os.getenv("GEMINI_RETRY_DELAY", "2")
)

GEMINI_COOLDOWN_SECONDS = int(
    os.getenv("GEMINI_COOLDOWN_SECONDS", "60")
)

GEMINI_TIMEOUT_SECONDS = int(
    os.getenv("GEMINI_TIMEOUT_SECONDS", "30")
)

GEMINI_MAX_OUTPUT_TOKENS = int(
    os.getenv("GEMINI_MAX_OUTPUT_TOKENS", "2048")
)


# ---------------- GET API KEYS ----------------

def get_api_keys() -> list[str]:

    keys = [
        GOOGLE_API_KEY,
        GOOGLE_API_KEY_2
    ]

    valid_keys = []

    for key in keys:

        key = key.strip()

        if not key:
            continue

        if key.startswith("your_"):
            continue

        if key not in valid_keys:

            valid_keys.append(key)

    return valid_keys


# ---------------- GET AVAILABLE MODELS ----------------

def get_model_names() -> list[str]:

    models = [
        LLM_MODEL,
        LLM_FALLBACK_MODEL
    ]

    return list(
        dict.fromkeys(
            model.strip()
            for model in models
            if model.strip()
        )
    )


# ---------------- VALIDATE CONFIGURATION ----------------

def validate_gemini_config() -> None:

    if not get_api_keys():

        raise ValueError(
            "No Gemini API keys configured"
        )

    if not get_model_names():

        raise ValueError(
            "No Gemini models configured"
        )

    if GEMINI_MAX_RETRIES < 0:

        raise ValueError(
            "Maximum retries cannot be negative"
        )

    if GEMINI_RETRY_DELAY <= 0:

        raise ValueError(
            "Retry delay must be positive"
        )

    if GEMINI_COOLDOWN_SECONDS <= 0:

        raise ValueError(
            "Cooldown duration must be positive"
        )

    if GEMINI_TIMEOUT_SECONDS <= 0:

        raise ValueError(
            "Request timeout must be positive"
        )

    if GEMINI_MAX_OUTPUT_TOKENS <= 0:

        raise ValueError(
            "Maximum output tokens must be positive"
        )