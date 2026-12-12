import socket
import ssl
import ipaddress
import http.client

from urllib.parse import urlsplit, urlunsplit

from bs4 import BeautifulSoup

from langchain_core.documents import Document

from config.rag_config import (
    RAG_ALLOWED_DOMAINS,
    RAG_WEB_TIMEOUT_SECONDS,
    RAG_MAX_WEB_SIZE,
    RAG_MAX_WEB_TEXT_LENGTH
)

from src.ingestion.document_manager import (
    compute_text_hash,
    build_campus_metadata
)


# ---------------- VALIDATE WEBSITE URL ----------------

def validate_url(url: str) -> str:

    if not isinstance(url, str) or not url.strip():
        raise ValueError("Website URL is required")

    url = url.strip()

    if len(url) > 2048:
        raise ValueError("Website URL is too long")

    if any(ord(character) < 32 for character in url):
        raise ValueError("Invalid characters in URL")

    if "\\" in url:
        raise ValueError("Invalid website URL")

    try:
        parsed = urlsplit(url)

        hostname = parsed.hostname

        port = parsed.port

    except ValueError as error:
        raise ValueError("Invalid website URL") from error

    if parsed.scheme != "https":
        raise ValueError("Only HTTPS URLs are supported")

    if not hostname:
        raise ValueError("Website hostname is required")

    if parsed.username is not None or parsed.password is not None:
        raise ValueError("URL credentials are not allowed")

    if port not in (None, 443):
        raise ValueError("Only standard HTTPS ports are allowed")

    hostname = hostname.lower().rstrip(".")

    try:
        ipaddress.ip_address(hostname)

    except ValueError:
        pass

    else:
        raise ValueError("Direct IP addresses are not allowed")

    allowed = any(
        hostname == domain
        or hostname.endswith("." + domain)
        for domain in RAG_ALLOWED_DOMAINS
    )

    if not allowed:
        raise ValueError("Website domain is not allowed")

    normalized_url = urlunsplit((
        "https",
        hostname,
        parsed.path or "/",
        parsed.query,
        ""
    ))

    return normalized_url


# ---------------- RESOLVE PUBLIC IP ADDRESSES ----------------

def resolve_public_ips(hostname: str) -> list[str]:

    try:
        records = socket.getaddrinfo(
            hostname,
            443,
            type=socket.SOCK_STREAM
        )

    except socket.gaierror as error:
        raise ValueError(
            "Unable to resolve website hostname"
        ) from error

    addresses = set()

    for record in records:

        address = record[4][0]

        ip = ipaddress.ip_address(address)

        if (
            not ip.is_global
            or ip.is_multicast
            or ip.is_reserved
            or ip.is_loopback
            or ip.is_link_local
        ):
            raise ValueError(
                "Website resolves to a restricted IP address"
            )

        addresses.add(str(ip))

    if not addresses:
        raise ValueError("Website has no public IP address")

    return sorted(addresses)


# ---------------- SECURE HTTPS CONNECTION ----------------

class PinnedHTTPSConnection(http.client.HTTPSConnection):

    def __init__(self, hostname: str, ip_address: str):

        super().__init__(
            host=hostname,
            port=443,
            timeout=RAG_WEB_TIMEOUT_SECONDS,
            context=ssl.create_default_context()
        )

        self.ip_address = ip_address

    def connect(self):

        raw_socket = socket.create_connection(
            (self.ip_address, self.port),
            timeout=self.timeout
        )

        try:
            self.sock = self._context.wrap_socket(
                raw_socket,
                server_hostname=self.host
            )

        except Exception:
            raw_socket.close()
            raise


# ---------------- FETCH WEBSITE HTML ----------------

def fetch_website(url: str) -> bytes:

    url = validate_url(url)

    parsed = urlsplit(url)

    addresses = resolve_public_ips(parsed.hostname)

    request_path = parsed.path or "/"

    if parsed.query:
        request_path += "?" + parsed.query

    connection = PinnedHTTPSConnection(
        parsed.hostname,
        addresses[0]
    )

    try:
        connection.request(
            "GET",
            request_path,
            headers={
                "User-Agent": "CampusBridgeKnowledgeBot/1.0",
                "Accept": "text/html, application/xhtml+xml",
                "Accept-Encoding": "identity",
                "Connection": "close"
            }
        )

        response = connection.getresponse()

        if 300 <= response.status < 400:
            raise ValueError(
                "Website redirects are not supported. "
                "Provide the final HTTPS URL"
            )

        if response.status != 200:
            raise ValueError(
                f"Website returned HTTP {response.status}"
            )

        content_type = response.getheader(
            "Content-Type",
            ""
        ).split(";")[0].strip().lower()

        if content_type not in (
            "text/html",
            "application/xhtml+xml"
        ):
            raise ValueError(
                "URL must return an HTML webpage"
            )

        content_encoding = response.getheader(
            "Content-Encoding",
            "identity"
        ).strip().lower()

        if content_encoding != "identity":
            raise ValueError(
                "Unsupported website content encoding"
            )

        content_length = response.getheader(
            "Content-Length"
        )

        if content_length is not None:

            try:
                size = int(content_length)

            except ValueError as error:
                raise ValueError(
                    "Invalid website content length"
                ) from error

            if size < 0 or size > RAG_MAX_WEB_SIZE:
                raise ValueError(
                    "Website response exceeds maximum size"
                )

        content = response.read(
            RAG_MAX_WEB_SIZE + 1
        )

        if len(content) > RAG_MAX_WEB_SIZE:
            raise ValueError(
                "Website response exceeds maximum size"
            )

        if not content:
            raise ValueError("Website returned empty content")

        return content

    except (
        OSError,
        http.client.HTTPException
    ) as error:

        raise ValueError(
            "Unable to fetch website content"
        ) from error

    finally:
        connection.close()


# ---------------- EXTRACT WEBSITE CONTENT ----------------

def extract_website_content(html: bytes) -> dict:

    soup = BeautifulSoup(html, "html.parser")

    title = (
        soup.title.get_text(" ", strip=True)
        if soup.title
        else ""
    )

    unwanted_tags = [
        "script",
        "style",
        "noscript",
        "iframe",
        "svg",
        "nav",
        "footer",
        "header",
        "form",
        "button"
    ]

    for tag in soup.find_all(unwanted_tags):
        tag.decompose()

    main_content = (
        soup.find("main")
        or soup.find("article")
        or soup.body
        or soup
    )

    text = main_content.get_text(
        separator="\n",
        strip=True
    )

    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]

    text = "\n".join(lines)

    if not text:
        raise ValueError(
            "Website contains no readable text"
        )

    if len(text) > RAG_MAX_WEB_TEXT_LENGTH:
        raise ValueError(
            "Website extracted text exceeds maximum length"
        )

    return {
        "title": title,
        "text": text,
        "character_count": len(text)
    }


# ---------------- LOAD UNIVERSITY WEBSITE ----------------

def load_university_website(
    url: str,
    source_id: str,
    title: str | None = None
) -> dict:

    normalized_url = validate_url(url)

    html = fetch_website(normalized_url)

    website_data = extract_website_content(html)

    document_title = (
        title if title is not None
        else website_data["title"] or urlsplit(normalized_url).hostname
    )

    text = website_data["text"]

    content_hash = compute_text_hash(text)

    metadata = build_campus_metadata(
        source_id=source_id,
        source_type="university_website",
        title=document_title,
        content_hash=content_hash
    )

    metadata.update({
        "url": normalized_url,
        "hostname": urlsplit(normalized_url).hostname
    })

    document = Document(
        page_content=text,
        metadata=metadata
    )

    return {
        "source_id": metadata["source_id"],
        "source_type": "university_website",
        "title": metadata["title"],
        "url": normalized_url,
        "content_hash": content_hash,
        "response_size": len(html),
        "character_count": len(text),
        "documents": [document]
    }