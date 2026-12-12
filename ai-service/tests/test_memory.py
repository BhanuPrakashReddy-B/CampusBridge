import json

import pytest

from src.chatbot.memory import (
    ChatMessage,
    ConversationMemory,
    validate_message,
    normalize_history,
    trim_history,
    format_history
)


# ---------------- MESSAGE VALIDATION ----------------

def test_valid_message():

    message = validate_message({
        "role": "user",
        "content": " Hello "
    })

    assert message.role == "user"
    assert message.content == "Hello"


@pytest.mark.parametrize(
    "message",
    [
        None,
        "hello",
        {},
        {"role": "system", "content": "Hello"},
        {"role": "user", "content": ""},
        {"role": "user", "content": " "},
        {"role": "user", "content": 123}
    ]
)
def test_invalid_message(message):

    with pytest.raises(ValueError):
        validate_message(message)


# ---------------- HISTORY VALIDATION ----------------

def test_empty_history():

    assert normalize_history(None) == []
    assert normalize_history([]) == []


def test_invalid_history():

    with pytest.raises(ValueError):
        normalize_history("invalid history")


def test_excessive_history():

    history = [
        {"role": "user", "content": "Hello"}
        for _ in range(101)
    ]

    with pytest.raises(ValueError):
        normalize_history(history)


# ---------------- HISTORY TRIMMING ----------------

def test_message_limit():

    messages = [
        ChatMessage("user", f"Question {index}")
        for index in range(20)
    ]

    result = trim_history(
        messages,
        max_messages=5
    )

    assert len(result) == 5
    assert result[-1].content == "Question 19"


def test_character_limit():

    messages = [
        ChatMessage("user", "a" * 100),
        ChatMessage("assistant", "b" * 100),
        ChatMessage("user", "c" * 100)
    ]

    result = trim_history(
        messages,
        max_characters=150
    )

    assert len(result) == 1
    assert result[0].content == "c" * 100


def test_orphan_assistant_removed():

    messages = [
        ChatMessage("assistant", "Previous answer"),
        ChatMessage("user", "New question")
    ]

    result = trim_history(messages)

    assert len(result) == 1
    assert result[0].role == "user"


def test_individual_message_limit():

    messages = [
        ChatMessage("user", "a" * 5000)
    ]

    result = trim_history(messages)

    assert len(result[0].content) == 4000


# ---------------- CONVERSATION MEMORY ----------------

def test_add_exchange():

    memory = ConversationMemory()

    memory.add_exchange(
        "Explain Python",
        "Python is a programming language."
    )

    assert len(memory.get_messages()) == 2

    assert memory.get_last_user_message() == (
        "Explain Python"
    )

    assert memory.get_last_assistant_message() == (
        "Python is a programming language."
    )


def test_existing_history():

    memory = ConversationMemory([
        {
            "role": "user",
            "content": "Explain machine learning"
        },
        {
            "role": "assistant",
            "content": "Machine learning learns patterns from data."
        }
    ])

    assert memory.has_history() is True
    assert len(memory.get_messages()) == 2


def test_memory_isolation():

    first_memory = ConversationMemory()
    second_memory = ConversationMemory()

    first_memory.add_exchange(
        "Question",
        "Answer"
    )

    assert first_memory.has_history() is True
    assert second_memory.has_history() is False


def test_clear_memory():

    memory = ConversationMemory()

    memory.add_exchange("Hello", "Hi")

    memory.clear()

    assert memory.has_history() is False


def test_empty_last_messages():

    memory = ConversationMemory()

    assert memory.get_last_user_message() is None
    assert memory.get_last_assistant_message() is None


def test_format_history():

    messages = [
        ChatMessage("user", "Hello"),
        ChatMessage("assistant", "Hi")
    ]

    result = json.loads(
        format_history(messages)
    )

    assert len(result) == 2
    assert result[0]["role"] == "user"
    assert result[1]["content"] == "Hi"