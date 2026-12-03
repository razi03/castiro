"""
Tests for `ProductionMemoryManager._enrich_context`.

`_enrich_context` builds a prompt envelope around the user's query, injecting
(a) protocol metadata and (b) memories retrieved via the shared user memory
store. We mock `_get_user_memory` so no Postgres / Agno round-trips happen.
"""
from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock

import pytest

from api.services.memory_manager import ProductionMemoryManager


def _stub_user_memory(memories: list[dict] | None = None) -> MagicMock:
    """Build an EnhancedPostgresMemory stand-in that returns the given memories."""
    stub = MagicMock(name="EnhancedPostgresMemoryStub")
    stub.retrieve_memories = AsyncMock(return_value=memories or [])
    stub.get_user_memories = AsyncMock(return_value=memories or [])
    return stub


@pytest.fixture
def manager() -> ProductionMemoryManager:
    return ProductionMemoryManager()


async def test_returns_query_unchanged_when_no_memories_no_protocol(
    manager: ProductionMemoryManager,
) -> None:
    manager._get_user_memory = MagicMock(return_value=_stub_user_memory(memories=[]))
    agent = MagicMock(name="AgentStub")

    result = await manager._enrich_context(
        agent=agent,
        user_id="user-1",
        query="What is the weather today?",
        protocol_metadata=None,
    )

    assert result == "What is the weather today?"


async def test_returns_enriched_envelope_when_protocol_metadata_supplied(
    manager: ProductionMemoryManager,
) -> None:
    manager._get_user_memory = MagicMock(return_value=_stub_user_memory(memories=[]))
    agent = MagicMock(name="AgentStub")

    protocol_metadata = {
        "protocol_name": "ResearchBoost",
        "protocol_level": 2,
        "protocol_description": "Deep research over the query.",
        "protocol_prompt_template": "Investigate {{query}} thoroughly.",
        "original_content": "Tell me about Mars.",
    }

    result = await manager._enrich_context(
        agent=agent,
        user_id="user-1",
        query="Tell me about Mars.",
        protocol_metadata=protocol_metadata,
    )

    assert "PROTOCOL EXECUTION: ResearchBoost" in result
    assert "Deep research over the query." in result
    assert "Investigate {{query}} thoroughly." in result
    assert "CURRENT QUERY: Tell me about Mars." in result


async def test_returns_enriched_envelope_when_memories_supplied(
    manager: ProductionMemoryManager,
) -> None:
    memories = [
        {"content": "User's name is Razi"},
        {"content": "User prefers dark mode"},
    ]
    manager._get_user_memory = MagicMock(return_value=_stub_user_memory(memories=memories))
    agent = MagicMock(name="AgentStub")

    result = await manager._enrich_context(
        agent=agent,
        user_id="user-1",
        query="What's my name?",
        protocol_metadata=None,
    )

    assert "SHARED USER INFORMATION" in result
    assert "User's name is Razi" in result
    assert "User prefers dark mode" in result
    assert "CURRENT QUERY: What's my name?" in result


async def test_deduplicates_overlapping_memories(
    manager: ProductionMemoryManager,
) -> None:
    """The helper merges retrieve_memories + get_user_memories and de-duplicates."""
    duplicate_memory = {"content": "User lives in Karachi"}
    stub = MagicMock(name="EnhancedPostgresMemoryStub")
    stub.retrieve_memories = AsyncMock(return_value=[duplicate_memory])
    stub.get_user_memories = AsyncMock(
        return_value=[duplicate_memory, {"content": "User works at Castiro"}]
    )
    manager._get_user_memory = MagicMock(return_value=stub)
    agent = MagicMock(name="AgentStub")

    result = await manager._enrich_context(
        agent=agent, user_id="user-1", query="who am i", protocol_metadata=None
    )

    # The deduped block should contain each unique fact exactly once.
    assert result.count("User lives in Karachi") == 1
    assert result.count("User works at Castiro") == 1
