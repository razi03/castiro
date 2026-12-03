"""
Tests for `ProductionMemoryManager._extract_user_information`.

The method calls `AsyncOpenAI(...).chat.completions.create(...)` to LLM-extract
personal facts from a chat message. We patch the OpenAI client so no network
traffic happens and the LLM response is fully under our control.
"""
from __future__ import annotations

import json
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from api.services.memory_manager import ProductionMemoryManager


def _build_openai_completion(content: str):
    """Build a fake AsyncOpenAI ChatCompletion response shaped like the real one."""
    choice = SimpleNamespace(message=SimpleNamespace(content=content))
    return SimpleNamespace(choices=[choice])


def _patch_async_openai(completion_content: str | None = None, raise_exc: Exception | None = None):
    """Return a patch context manager that swaps AsyncOpenAI for a fake."""
    mock_client = MagicMock(name="AsyncOpenAIClient")
    if raise_exc is not None:
        mock_client.chat.completions.create = AsyncMock(side_effect=raise_exc)
    else:
        mock_client.chat.completions.create = AsyncMock(
            return_value=_build_openai_completion(completion_content or "[]")
        )

    mock_ctor = MagicMock(name="AsyncOpenAICtor", return_value=mock_client)
    return patch("openai.AsyncOpenAI", mock_ctor), mock_client


@pytest.fixture
def manager() -> ProductionMemoryManager:
    return ProductionMemoryManager()


async def test_extracts_facts_from_personal_message(manager: ProductionMemoryManager) -> None:
    """A message containing personal facts → parsed list of strings."""
    facts = ["User's name is Razi", "User prefers dark mode"]
    patcher, _client = _patch_async_openai(completion_content=json.dumps(facts))
    with patcher:
        result = await manager._extract_user_information(
            "Hey, my name is Razi and I prefer dark mode."
        )
    assert result == facts


async def test_short_message_returns_empty_without_calling_llm(
    manager: ProductionMemoryManager,
) -> None:
    """Messages under 8 chars bypass the LLM entirely (cost optimisation)."""
    patcher, client = _patch_async_openai(completion_content="[]")
    with patcher:
        result = await manager._extract_user_information("hi")
    assert result == []
    client.chat.completions.create.assert_not_awaited()


async def test_empty_message_returns_empty(manager: ProductionMemoryManager) -> None:
    patcher, client = _patch_async_openai(completion_content="[]")
    with patcher:
        result = await manager._extract_user_information("   ")
    assert result == []
    client.chat.completions.create.assert_not_awaited()


async def test_malformed_json_returns_empty_without_exception(
    manager: ProductionMemoryManager,
) -> None:
    """LLM returns junk → graceful degradation, no exception bubbles."""
    patcher, _client = _patch_async_openai(
        completion_content="this is not valid json {{{"
    )
    with patcher:
        result = await manager._extract_user_information(
            "This is a long enough sentence for the extractor to consider."
        )
    assert result == []


async def test_openai_exception_returns_empty(manager: ProductionMemoryManager) -> None:
    """OpenAI API raises → method returns [] so chat is never blocked."""
    patcher, _client = _patch_async_openai(raise_exc=RuntimeError("boom"))
    with patcher:
        result = await manager._extract_user_information(
            "I work as a software engineer in Karachi."
        )
    assert result == []


async def test_strips_markdown_code_fences(manager: ProductionMemoryManager) -> None:
    """Some models wrap JSON in ```json fences — the helper must strip them."""
    fenced = '```json\n["User likes pizza"]\n```'
    patcher, _client = _patch_async_openai(completion_content=fenced)
    with patcher:
        result = await manager._extract_user_information(
            "By the way, I really like pizza."
        )
    assert result == ["User likes pizza"]
