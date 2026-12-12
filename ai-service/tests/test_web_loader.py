import socket

from unittest.mock import MagicMock, patch

import pytest

from langchain_core.documents import Document

from src.ingestion.web_loader import (
    validate_url,
    resolve_public_ips,
    fetch_website,
    extract_website_content,
    load_university_website
)


MODULE = "src.ingestion.web_loader"

SOURCE_ID = "507f1f77bcf86cd799439011"

VALID_URL = "https://www.sastra.edu/"


SAMPLE_HTML = b"""
<html>
    <head>
        <title>University Information</title>
        <style>body { color: red; }</style>
    </head>

    <body>
        <header>University Header</header>

        <nav>Home About Contact</nav>

        <main>
            <h1>Academic Regulations</h1>
            <p>Students must follow university regulations.</p>
            <p>Examinations are conducted every semester.</p>
        </main>

        <script>alert("hello");</script>

        <footer>Copyright University</footer>
    </body>
</html>
"""


# ---------------- TEST FIXTURES ----------------

@pytest.fixture(autouse=True)
def allowed_domains():

    with patch(
        f"{MODULE}.RAG_ALLOWED_DOMAINS",
        ("sastra.edu",)
    ):
        yield


@pytest.fixture
def mock_connection():

    connection = MagicMock()

    response = MagicMock()

    response.status = 200

    response.getheader.side_effect = (
        lambda name, default=None: {
            "Content-Type": "text/html",
            "Content-Length": str(len(SAMPLE_HTML)),
            "Content-Encoding": "identity"
        }.get(name, default)
    )

    response.read.return_value = SAMPLE_HTML

    connection.getresponse.return_value = response

    return connection


# ---------------- URL VALIDATION ----------------

def test_valid_url():

    assert validate_url(VALID_URL) == VALID_URL


def test_valid_subdomain():

    url = "https://example.sastra.edu/admissions"

    assert validate_url(url) == url


def test_remove_fragment():

    assert validate_url(
        "https://sastra.edu/page#section"
    ) == "https://sastra.edu/page"


def test_invalid_scheme():

    with pytest.raises(ValueError):
        validate_url("http://sastra.edu/")


def test_invalid_domain():

    with pytest.raises(ValueError):
        validate_url("https://google.com/")


def test_fake_subdomain():

    with pytest.raises(ValueError):
        validate_url("https://sastra.edu.example.com/")


def test_localhost_url():

    with pytest.raises(ValueError):
        validate_url("https://localhost/")


def test_direct_ip_url():

    with pytest.raises(ValueError):
        validate_url("https://127.0.0.1/")


def test_invalid_port():

    with pytest.raises(ValueError):
        validate_url("https://sastra.edu:8080/")


def test_url_credentials():

    with pytest.raises(ValueError):
        validate_url("https://user:password@sastra.edu/")


def test_empty_url():

    with pytest.raises(ValueError):
        validate_url("")


# ---------------- DNS VALIDATION ----------------

def test_public_ip_resolution():

    records = [
        (
            socket.AF_INET,
            socket.SOCK_STREAM,
            6,
            "",
            ("8.8.8.8", 443)
        )
    ]

    with patch(
        f"{MODULE}.socket.getaddrinfo",
        return_value=records
    ):

        result = resolve_public_ips("sastra.edu")

    assert result == ["8.8.8.8"]


def test_private_ip_resolution():

    records = [
        (
            socket.AF_INET,
            socket.SOCK_STREAM,
            6,
            "",
            ("192.168.1.1", 443)
        )
    ]

    with patch(
        f"{MODULE}.socket.getaddrinfo",
        return_value=records
    ):

        with pytest.raises(ValueError):
            resolve_public_ips("sastra.edu")


def test_loopback_ip_resolution():

    records = [
        (
            socket.AF_INET,
            socket.SOCK_STREAM,
            6,
            "",
            ("127.0.0.1", 443)
        )
    ]

    with patch(
        f"{MODULE}.socket.getaddrinfo",
        return_value=records
    ):

        with pytest.raises(ValueError):
            resolve_public_ips("sastra.edu")


def test_dns_failure():

    with patch(
        f"{MODULE}.socket.getaddrinfo",
        side_effect=socket.gaierror
    ):

        with pytest.raises(ValueError):
            resolve_public_ips("sastra.edu")


# ---------------- WEBSITE FETCHING ----------------

def test_fetch_website(mock_connection):

    with (
        patch(
            f"{MODULE}.resolve_public_ips",
            return_value=["8.8.8.8"]
        ),
        patch(
            f"{MODULE}.PinnedHTTPSConnection",
            return_value=mock_connection
        )
    ):

        result = fetch_website(VALID_URL)

    assert result == SAMPLE_HTML

    mock_connection.close.assert_called_once()


def test_redirect_rejected(mock_connection):

    mock_connection.getresponse.return_value.status = 302

    with (
        patch(
            f"{MODULE}.resolve_public_ips",
            return_value=["8.8.8.8"]
        ),
        patch(
            f"{MODULE}.PinnedHTTPSConnection",
            return_value=mock_connection
        )
    ):

        with pytest.raises(ValueError, match="redirects"):
            fetch_website(VALID_URL)


def test_large_website_response(mock_connection):

    with (
        patch(
            f"{MODULE}.resolve_public_ips",
            return_value=["8.8.8.8"]
        ),
        patch(
            f"{MODULE}.PinnedHTTPSConnection",
            return_value=mock_connection
        ),
        patch(
            f"{MODULE}.RAG_MAX_WEB_SIZE",
            10
        )
    ):

        with pytest.raises(ValueError, match="maximum size"):
            fetch_website(VALID_URL)


def test_invalid_content_type(mock_connection):

    response = mock_connection.getresponse.return_value

    response.getheader.side_effect = (
        lambda name, default=None: {
            "Content-Type": "application/pdf"
        }.get(name, default)
    )

    with (
        patch(
            f"{MODULE}.resolve_public_ips",
            return_value=["8.8.8.8"]
        ),
        patch(
            f"{MODULE}.PinnedHTTPSConnection",
            return_value=mock_connection
        )
    ):

        with pytest.raises(ValueError, match="HTML"):
            fetch_website(VALID_URL)


# ---------------- WEBSITE EXTRACTION ----------------

def test_extract_website_content():

    result = extract_website_content(SAMPLE_HTML)

    assert result["title"] == "University Information"

    assert "Academic Regulations" in result["text"]

    assert "Examinations" in result["text"]


def test_unwanted_content_removed():

    result = extract_website_content(SAMPLE_HTML)

    assert "Home About Contact" not in result["text"]

    assert "Copyright University" not in result["text"]

    assert "alert" not in result["text"]

    assert "color: red" not in result["text"]


def test_empty_website_content():

    with pytest.raises(ValueError):

        extract_website_content(
            b"<html><body></body></html>"
        )


def test_website_text_limit():

    with patch(
        f"{MODULE}.RAG_MAX_WEB_TEXT_LENGTH",
        10
    ):

        with pytest.raises(ValueError):
            extract_website_content(SAMPLE_HTML)


# ---------------- WEBSITE DOCUMENT LOADING ----------------

def test_load_university_website():

    with patch(
        f"{MODULE}.fetch_website",
        return_value=SAMPLE_HTML
    ):

        result = load_university_website(
            VALID_URL,
            SOURCE_ID
        )

    assert len(result["documents"]) == 1

    assert isinstance(
        result["documents"][0],
        Document
    )

    assert result["title"] == "University Information"

    assert len(result["content_hash"]) == 64


def test_website_metadata():

    with patch(
        f"{MODULE}.fetch_website",
        return_value=SAMPLE_HTML
    ):

        result = load_university_website(
            VALID_URL,
            SOURCE_ID
        )

    metadata = result["documents"][0].metadata

    assert metadata["source_id"] == SOURCE_ID

    assert metadata["source_type"] == "university_website"

    assert metadata["source_group"] == "campus"

    assert metadata["url"] == VALID_URL


def test_custom_website_title():

    with patch(
        f"{MODULE}.fetch_website",
        return_value=SAMPLE_HTML
    ):

        result = load_university_website(
            VALID_URL,
            SOURCE_ID,
            "Academic Information"
        )

    assert result["title"] == "Academic Information"