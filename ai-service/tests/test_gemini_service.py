from unittest.mock import (
    MagicMock,
    patch
)

import pytest

from google.genai import errors

from src.services.gemini_service import (
    GeminiService,
    GeminiServiceError
)


MODULE = "src.services.gemini_service"

PRIMARY_MODEL = "primary-model"

FALLBACK_MODEL = "fallback-model"


# ---------------- MOCK SERVICE ----------------

@pytest.fixture
def service():

    with (
        patch(
            f"{MODULE}.validate_gemini_config"
        ),

        patch(
            f"{MODULE}.get_api_keys",
            return_value=[
                "test-key-1",
                "test-key-2"
            ]
        ),

        patch(
            f"{MODULE}.get_model_names",
            return_value=[
                PRIMARY_MODEL,
                FALLBACK_MODEL
            ]
        ),

        patch(
            f"{MODULE}.genai.Client"
        ) as mock_client
    ):

        mock_client.side_effect = [
            MagicMock(),
            MagicMock()
        ]

        yield GeminiService()


# ---------------- MOCK RESPONSE ----------------

def create_response(
    text: str = "Generated response"
):

    response = MagicMock()

    response.text = text

    response.usage_metadata.prompt_token_count = 20

    response.usage_metadata.candidates_token_count = 10

    response.usage_metadata.total_token_count = 30

    return response


# ---------------- MOCK API ERROR ----------------

def create_api_error(code: int):

    error_class = (

        errors.ServerError

        if code >= 500

        else errors.ClientError
    )

    return error_class(
        code,
        {
            "error": {
                "code": code,
                "message": "Simulated API error"
            }
        }
    )


# ---------------- SUCCESSFUL GENERATION ----------------

def test_successful_generation(service):

    service.clients[0].models.generate_content.return_value = (
        create_response("Hello")
    )

    result = service.generate(
        "Say hello"
    )

    assert result["success"] is True

    assert result["text"] == "Hello"

    assert result["model"] == PRIMARY_MODEL

    assert result["fallback_used"] is False


# ---------------- TOKEN USAGE ----------------

def test_token_usage(service):

    service.clients[0].models.generate_content.return_value = (
        create_response()
    )

    result = service.generate(
        "Test prompt"
    )

    assert result["usage"]["prompt_tokens"] == 20

    assert result["usage"]["output_tokens"] == 10

    assert result["usage"]["total_tokens"] == 30


# ---------------- EMPTY PROMPT ----------------

def test_empty_prompt(service):

    with pytest.raises(ValueError):

        service.generate("   ")


# ---------------- MODEL COOLDOWN ----------------

def test_model_cooldown(service):

    service.set_cooldown(
        PRIMARY_MODEL,
        60
    )

    assert not service.is_model_available(
        PRIMARY_MODEL
    )

    assert service.is_model_available(
        FALLBACK_MODEL
    )


# ---------------- COOLDOWN EXPIRATION ----------------

def test_cooldown_expiration(service):

    with patch(
        f"{MODULE}.time.monotonic",
        return_value=100
    ):

        service.set_cooldown(
            PRIMARY_MODEL,
            60
        )

    with patch(
        f"{MODULE}.time.monotonic",
        return_value=161
    ):

        assert service.is_model_available(
            PRIMARY_MODEL
        )


# ---------------- RATE LIMIT FALLBACK ----------------

def test_rate_limit_fallback(service):

    service.clients[0].models.generate_content.side_effect = [

        create_api_error(429),

        create_response("Fallback response")
    ]

    result = service.generate(
        "Test prompt"
    )

    assert result["model"] == FALLBACK_MODEL

    assert result["fallback_used"] is True

    assert not service.is_model_available(
        PRIMARY_MODEL
    )

    service.clients[1].models.generate_content.assert_not_called()


# ---------------- CREDENTIAL FAILOVER ----------------

def test_credential_failover(service):

    service.clients[0].models.generate_content.side_effect = (
        create_api_error(401)
    )

    service.clients[1].models.generate_content.return_value = (
        create_response()
    )

    result = service.generate(
        "Test prompt"
    )

    assert result["success"] is True

    assert result["model"] == PRIMARY_MODEL

    assert not service.is_credential_available(0)


# ---------------- TEMPORARY SERVER ERROR ----------------

def test_temporary_server_error(service):

    service.clients[0].models.generate_content.side_effect = [

        create_api_error(503),

        create_response()
    ]

    with (
        patch(f"{MODULE}.time.sleep") as mock_sleep,

        patch(
            f"{MODULE}.GEMINI_MAX_RETRIES",
            1
        )
    ):

        result = service.generate(
            "Test prompt"
        )

        assert result["success"] is True

        mock_sleep.assert_called_once()


# ---------------- INVALID REQUEST ----------------

def test_invalid_request(service):

    service.clients[0].models.generate_content.side_effect = (
        create_api_error(400)
    )

    with pytest.raises(GeminiServiceError):

        service.generate(
            "Test prompt"
        )

    service.clients[1].models.generate_content.assert_not_called()


# ---------------- UNAVAILABLE MODEL ----------------

def test_unavailable_model(service):

    service.clients[0].models.generate_content.side_effect = [

        create_api_error(404),

        create_response()
    ]

    result = service.generate(
        "Test prompt"
    )

    assert result["model"] == FALLBACK_MODEL

    assert not service.is_model_available(
        PRIMARY_MODEL
    )


# ---------------- ALL MODELS RATE LIMITED ----------------

def test_all_models_unavailable(service):

    service.clients[0].models.generate_content.side_effect = (
        create_api_error(429)
    )

    with pytest.raises(
        GeminiServiceError,
        match="All configured Gemini"
    ):

        service.generate(
            "Test prompt"
        )

    assert not service.is_model_available(
        PRIMARY_MODEL
    )

    assert not service.is_model_available(
        FALLBACK_MODEL
    )


# ---------------- EMPTY RESPONSE ----------------

def test_empty_response(service):

    service.clients[0].models.generate_content.return_value = (
        create_response("")
    )

    with pytest.raises(
        GeminiServiceError,
        match="empty or blocked"
    ):

        service.generate(
            "Test prompt"
        )


# ---------------- SERVICE STATUS ----------------

def test_service_status(service):

    status = service.get_status()

    assert status["configured_credentials"] == 2

    assert status["available_credentials"] == 2

    assert len(status["models"]) == 2

    assert status["models"][0]["available"] is True


# ---------------- EXPONENTIAL BACKOFF ----------------

def test_exponential_backoff(service):

    with patch(
        f"{MODULE}.GEMINI_RETRY_DELAY",
        2
    ):

        assert service.get_retry_delay(0) == 2

        assert service.get_retry_delay(1) == 4

        assert service.get_retry_delay(2) == 8