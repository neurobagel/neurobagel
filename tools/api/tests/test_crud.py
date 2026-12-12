"""Tests for CRUD functions."""

import logging

import httpx
import pytest
from fastapi import HTTPException

from app.api import crud


@pytest.mark.asyncio
async def test_post_query_to_graph_sanitizes_graph_error(monkeypatch, caplog):
    """Hide raw graph diagnostics from API responses while logging them for admins."""
    graph_error = "MALFORMED QUERY: QName 'hello:123' uses an undefined prefix"

    async def mock_graph_response(request):
        return httpx.Response(status_code=400, text=graph_error)

    original_async_client = httpx.AsyncClient
    monkeypatch.setattr(
        crud.httpx,
        "AsyncClient",
        lambda: original_async_client(
            transport=httpx.MockTransport(mock_graph_response)
        ),
    )

    with caplog.at_level(logging.ERROR, logger="app.api.crud"):
        with pytest.raises(HTTPException) as exc_info:
            await crud.post_query_to_graph("SELECT * WHERE {}")

    assert exc_info.value.status_code == 400
    assert graph_error not in exc_info.value.detail
    assert "querying the database" in exc_info.value.detail
    assert graph_error in caplog.text
