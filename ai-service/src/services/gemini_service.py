import logging
import time

from functools import lru_cache
from threading import Lock

from google import genai
from google.genai import types, errors

from config.gemini_config import (
    get_api_keys,
    get_model_names,
    validate_gemini_config,
    GEMINI_MAX_RETRIES,
    GEMINI_RETRY_DELAY,
    GEMINI_COOLDOWN_SECONDS,
    GEMINI_TIMEOUT_SECONDS,
    GEMINI_MAX_OUTPUT_TOKENS
)


logger = logging.getLogger(__name__)


# ---------------- SERVICE EXCEPTION ----------------

class GeminiServiceError(Exception):

    pass


# ---------------- GEMINI SERVICE ----------------

class GeminiService:

    def __init__(self):

        validate_gemini_config()

        self.api_keys = get_api_keys()

        self.models = get_model_names()

        self.clients = [

            genai.Client(
                api_key=api_key,

                http_options=types.HttpOptions(
                    timeout=GEMINI_TIMEOUT_SECONDS * 1000,

                    retry_options=types.HttpRetryOptions(
                        attempts=1
                    )
                )
            )

            for api_key in self.api_keys
        ]

        self.cooldowns = {}

        self.disabled_credentials = set()

        self.unavailable_models = set()

        self.lock = Lock()


    # ---------------- CHECK MODEL AVAILABILITY ----------------

    def is_model_available(
        self,
        model: str
    ) -> bool:

        with self.lock:

            if model in self.unavailable_models:

                return False

            cooldown_until = self.cooldowns.get(
                model,
                0
            )

            return time.monotonic() >= cooldown_until


    # ---------------- SET MODEL COOLDOWN ----------------

    def set_cooldown(
        self,
        model: str,
        seconds: float = GEMINI_COOLDOWN_SECONDS
    ) -> None:

        with self.lock:

            cooldown_until = (
                time.monotonic() + seconds
            )

            self.cooldowns[model] = max(
                self.cooldowns.get(model, 0),
                cooldown_until
            )


    # ---------------- DISABLE CREDENTIAL ----------------

    def disable_credential(
        self,
        credential_index: int
    ) -> None:

        with self.lock:

            self.disabled_credentials.add(
                credential_index
            )


    # ---------------- CHECK CREDENTIAL ----------------

    def is_credential_available(
        self,
        credential_index: int
    ) -> bool:

        with self.lock:

            return (
                credential_index
                not in self.disabled_credentials
            )


    # ---------------- GET RETRY DELAY ----------------

    def get_retry_delay(
        self,
        attempt: int
    ) -> float:

        return GEMINI_RETRY_DELAY * (2 ** attempt)


    # ---------------- GET QUOTA RETRY DELAY ----------------

    def get_quota_retry_delay(
        self,
        error: errors.APIError
    ) -> float:

        delay = float(
            GEMINI_COOLDOWN_SECONDS
        )

        response_json = getattr(
            error,
            "response_json",
            {}
        ) or {}

        details = response_json.get(
            "error",
            {}
        ).get(
            "details",
            []
        )

        for detail in details:

            if not isinstance(detail, dict):
                continue

            retry_delay = detail.get(
                "retryDelay",
                ""
            )

            if (
                isinstance(retry_delay, str)
                and retry_delay.endswith("s")
            ):

                try:

                    delay = max(
                        delay,
                        float(retry_delay[:-1])
                    )

                except ValueError:

                    continue

        return delay


    # ---------------- GENERATE CONTENT ----------------

    def generate(
        self,
        prompt: str,
        system_instruction: str | None = None
    ) -> dict:

        if not prompt.strip():

            raise ValueError(
                "Prompt cannot be empty"
            )

        for model in self.models:

            if not self.is_model_available(model):

                continue

            for index, client in enumerate(
                self.clients
            ):

                if not self.is_model_available(model):

                    break

                if not self.is_credential_available(index):

                    continue

                for attempt in range(
                    GEMINI_MAX_RETRIES + 1
                ):

                    if not self.is_model_available(model):

                        break

                    try:

                        response = client.models.generate_content(

                            model=model,

                            contents=prompt,

                            config=types.GenerateContentConfig(

                                system_instruction=system_instruction,

                                max_output_tokens=GEMINI_MAX_OUTPUT_TOKENS
                            )
                        )

                        text = response.text

                        if not text or not text.strip():

                            raise GeminiServiceError(
                                "Gemini returned an empty "
                                "or blocked response"
                            )

                        usage = getattr(
                            response,
                            "usage_metadata",
                            None
                        )

                        return {

                            "success": True,

                            "text": text.strip(),

                            "model": model,

                            "fallback_used":
                                model != self.models[0],

                            "usage": {

                                "prompt_tokens":
                                    getattr(
                                        usage,
                                        "prompt_token_count",
                                        None
                                    ),

                                "output_tokens":
                                    getattr(
                                        usage,
                                        "candidates_token_count",
                                        None
                                    ),

                                "total_tokens":
                                    getattr(
                                        usage,
                                        "total_token_count",
                                        None
                                    )
                            }
                        }

                    except errors.APIError as error:

                        status_code = error.code

                        logger.warning(
                            "Gemini request failed: "
                            "model=%s credential=%s status=%s",
                            model,
                            index + 1,
                            status_code
                        )

                        # Rate limit or quota exhaustion

                        if status_code == 429:

                            self.set_cooldown(
                                model,
                                self.get_quota_retry_delay(error)
                            )

                            break

                        # Invalid or unauthorized credential

                        if status_code in (401, 403):

                            self.disable_credential(index)

                            break

                        # Model not available

                        if status_code == 404:

                            with self.lock:

                                self.unavailable_models.add(
                                    model
                                )

                            break

                        # Temporary server errors

                        if status_code in (
                            500, 502, 503, 504
                        ):

                            if attempt < GEMINI_MAX_RETRIES:

                                time.sleep(
                                    self.get_retry_delay(
                                        attempt
                                    )
                                )

                                continue

                            self.set_cooldown(model)

                            break

                        # Invalid request or other API error

                        raise GeminiServiceError(
                            "Gemini rejected the request"
                        ) from None

                    except GeminiServiceError:

                        raise

                    except Exception as error:

                        logger.warning(
                            "Gemini connection or SDK error: %s",
                            type(error).__name__
                        )

                        raise GeminiServiceError(
                            "Unable to complete Gemini request"
                        ) from None

        raise GeminiServiceError(
            "All configured Gemini generation "
            "options are currently unavailable"
        )


    # ---------------- SERVICE STATUS ----------------

    def get_status(self) -> dict:

        with self.lock:

            current_time = time.monotonic()

            model_status = []

            for model in self.models:

                remaining_cooldown = max(
                    0,
                    self.cooldowns.get(
                        model,
                        0
                    ) - current_time
                )

                unavailable = (
                    model in self.unavailable_models
                )

                model_status.append({

                    "model": model,

                    "available": (
                        remaining_cooldown == 0
                        and not unavailable
                    ),

                    "cooldown_seconds": round(
                        remaining_cooldown,
                        2
                    ),

                    "disabled": unavailable
                })

            return {

                "configured_credentials":
                    len(self.api_keys),

                "available_credentials": (
                    len(self.api_keys)
                    - len(self.disabled_credentials)
                ),

                "models": model_status
            }


# ---------------- SHARED SERVICE INSTANCE ----------------

@lru_cache(maxsize=1)
def get_gemini_service() -> GeminiService:

    return GeminiService()


# ---------------- GENERATE AI RESPONSE ----------------

def generate_response(
    prompt: str,
    system_instruction: str | None = None
) -> dict:

    service = get_gemini_service()

    return service.generate(
        prompt,
        system_instruction
    )