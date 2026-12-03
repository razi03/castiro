"""
Shared pytest fixtures for the Castiro test suite.

Tests must run fully offline — no Postgres, no OpenAI, no S3. This conftest
patches the expensive Agno constructors BEFORE importing
`api.services.memory_manager`, so the module-level
`memory_manager = ProductionMemoryManager()` instantiation never tries to
build a real database engine.

Django settings are configured by `pytest.ini` (DJANGO_SETTINGS_MODULE) so
that any module-level Django ORM imports inside the service layer resolve
correctly.
"""
from __future__ import annotations

import os
from unittest.mock import MagicMock

# Force a deterministic, demo-safe env regardless of what `.env` carries.
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "agent_api.settings")
os.environ.setdefault("OPENAI_API_KEY", "sk-test-key-not-real")
os.environ.setdefault("DB_HOST", "localhost")
os.environ.setdefault("DB_PORT", "5432")
os.environ.setdefault("DB_NAME", "castiro_test")
os.environ.setdefault("DB_USER", "postgres")
os.environ.setdefault("DB_PASSWORD", "postgres")

# Patch the agno storage / memory constructors BEFORE the production module
# imports them. These would otherwise eagerly build a SQLAlchemy engine and
# (depending on version) try to inspect the live schema, which breaks tests
# running on a machine with no Postgres.
import agno.storage.postgres as _agno_storage_pg  # noqa: E402
import agno.memory.v2.db.postgres as _agno_mem_pg  # noqa: E402
import agno.memory.v2.memory as _agno_mem  # noqa: E402


def _stub_postgres_storage(*_args, **_kwargs):
    return MagicMock(name="PostgresStorageStub")


def _stub_postgres_memory_db(*_args, **_kwargs):
    return MagicMock(name="PostgresMemoryDbStub")


def _stub_memory(*_args, **_kwargs):
    return MagicMock(name="AgnoMemoryStub")


_agno_storage_pg.PostgresStorage = _stub_postgres_storage  # type: ignore[assignment]
_agno_mem_pg.PostgresMemoryDb = _stub_postgres_memory_db  # type: ignore[assignment]
_agno_mem.Memory = _stub_memory  # type: ignore[assignment]
