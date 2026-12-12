import json

from dataclasses import dataclass, asdict

from config.rag_config import RAG_MAX_HISTORY_MESSAGES


SUPPORTED_ROLES = ("user", "assistant")

MAX_HISTORY_CHARACTERS = 8000
MAX_MESSAGE_CHARACTERS = 4000
MAX_INPUT_MESSAGES = 100


# ---------------- CHAT MESSAGE ----------------

@dataclass
class ChatMessage:
    role: str
    content: str

    def to_dict(self) -> dict:
        return asdict(self)


# ---------------- VALIDATE MESSAGE ----------------

def validate_message(message: dict) -> ChatMessage:

    if not isinstance(message, dict):
        raise ValueError("Invalid conversation message")

    role = message.get("role")
    content = message.get("content")

    if role not in SUPPORTED_ROLES:
        raise ValueError("Unsupported message role")

    if not isinstance(content, str):
        raise ValueError("Message content must be a string")

    content = content.strip()

    if not content:
        raise ValueError("Message content cannot be empty")

    return ChatMessage(
        role=role,
        content=content
    )


# ---------------- NORMALIZE HISTORY ----------------

def normalize_history(
    history: list[dict] | None
) -> list[ChatMessage]:

    if history is None:
        return []

    if not isinstance(history, list):
        raise ValueError("Conversation history must be a list")

    if len(history) > MAX_INPUT_MESSAGES:
        raise ValueError("Too many conversation messages")

    return [
        validate_message(message)
        for message in history
    ]


# ---------------- LIMIT CONVERSATION HISTORY ----------------

def trim_history(
    messages: list[ChatMessage],
    max_messages: int = RAG_MAX_HISTORY_MESSAGES,
    max_characters: int = MAX_HISTORY_CHARACTERS
) -> list[ChatMessage]:

    if max_messages <= 0:
        raise ValueError("Maximum messages must be positive")

    if max_characters <= 0:
        raise ValueError("Maximum characters must be positive")

    selected = []
    total_characters = 0

    for message in reversed(messages[-max_messages:]):

        content = message.content[:MAX_MESSAGE_CHARACTERS]

        if total_characters + len(content) > max_characters:
            break

        selected.append(
            ChatMessage(
                role=message.role,
                content=content
            )
        )

        total_characters += len(content)

    selected.reverse()

    # Avoid beginning history with an orphan assistant response.
    while selected and selected[0].role == "assistant":
        selected.pop(0)

    return selected


# ---------------- FORMAT HISTORY ----------------

def format_history(messages: list[ChatMessage]) -> str:

    return json.dumps(
        [
            message.to_dict()
            for message in messages
        ],
        ensure_ascii=False
    )


# ---------------- CONVERSATION MEMORY ----------------

class ConversationMemory:

    def __init__(
        self,
        history: list[dict] | None = None
    ):

        self.messages = trim_history(
            normalize_history(history)
        )

    def add_message(
        self,
        role: str,
        content: str
    ) -> None:

        message = validate_message({
            "role": role,
            "content": content
        })

        self.messages.append(message)

        self.messages = trim_history(
            self.messages
        )

    def add_exchange(
        self,
        question: str,
        answer: str
    ) -> None:

        self.add_message("user", question)
        self.add_message("assistant", answer)

    def get_messages(self) -> list[dict]:

        return [
            message.to_dict()
            for message in self.messages
        ]

    def get_formatted_history(self) -> str:

        return format_history(self.messages)

    def get_last_user_message(self) -> str | None:

        for message in reversed(self.messages):

            if message.role == "user":
                return message.content

        return None

    def get_last_assistant_message(self) -> str | None:

        for message in reversed(self.messages):

            if message.role == "assistant":
                return message.content

        return None

    def has_history(self) -> bool:

        return bool(self.messages)

    def clear(self) -> None:

        self.messages.clear()