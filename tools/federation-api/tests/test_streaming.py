"""Progressive delivery of federated node responses."""

import asyncio
import json

import httpx
import pytest

from app.api import utility as util
from app.main import app


@pytest.mark.asyncio
@pytest.mark.parametrize("disconnect", [False, True])
async def test_fast_node_streamed_while_first_node_is_blocked(
    monkeypatch, set_valid_test_federation_nodes, disconnect
):
    """Exercise ASGI directly because TestClient buffers the entire body."""
    first_started = asyncio.Event()
    fast_received = asyncio.Event()
    first_cancelled = asyncio.Event()
    records = []

    async def request(method, url, **kwargs):
        if url == "https://firstpublicnode.org/diagnoses":
            first_started.set()
            try:
                if disconnect:
                    await asyncio.Event().wait()
                await fast_received.wait()
            except asyncio.CancelledError:
                first_cancelled.set()
                raise
            return {"nb:Diagnosis": []}
        await first_started.wait()
        return {"nb:Diagnosis": [{"TermURL": "snomed:123"}]}

    async def receive():
        if disconnect:
            await fast_received.wait()
            return {"type": "http.disconnect"}
        await asyncio.Event().wait()

    async def send(message):
        if message["type"] == "http.response.start":
            assert message["status"] == 200
            assert dict(message["headers"])[b"content-type"] == (
                b"application/x-ndjson"
            )
        elif message["body"]:
            assert message["body"].endswith(b"\n")
            records.append(json.loads(message["body"]))
            fast_received.set()

    monkeypatch.setattr(util, "send_request", request)
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/diagnoses",
        "query_string": b"stream=true",
        "headers": [],
    }
    # A deadlock guard only. The first node cannot finish until a chunk arrives.
    await asyncio.wait_for(app(scope, receive, send), timeout=3)
    assert records[0] == {
        "node_name": "Second Public Node",
        "responses": {"nb:Diagnosis": [{"TermURL": "snomed:123"}]},
    }
    if disconnect:
        assert len(records) == 1
        assert first_cancelled.is_set()
    else:
        assert records[1:] == [
            {
                "node_name": "First Public Node",
                "responses": {"nb:Diagnosis": []},
            }
        ]


@pytest.mark.asyncio
async def test_disconnect_during_write_cancels_pending_node(
    monkeypatch, set_valid_test_federation_nodes
):
    slow_started = asyncio.Event()
    slow_cancelled = asyncio.Event()
    writing = asyncio.Event()

    async def request(method, url, **kwargs):
        if url.startswith("https://firstpublicnode.org/"):
            slow_started.set()
            try:
                await asyncio.Event().wait()
            finally:
                slow_cancelled.set()
        await slow_started.wait()
        return {"nb:Diagnosis": []}

    async def receive():
        await writing.wait()
        return {"type": "http.disconnect"}

    async def send(message):
        if message["type"] == "http.response.body":
            writing.set()
            await asyncio.Event().wait()

    monkeypatch.setattr(util, "send_request", request)
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/diagnoses",
        "query_string": b"stream=true",
        "headers": [],
    }
    await asyncio.wait_for(app(scope, receive, send), timeout=3)
    assert slow_cancelled.is_set()


def test_stream_pipeline_versions_with_failed_node(
    test_app, monkeypatch, set_valid_test_federation_nodes
):
    async def request(self, method, url, **kwargs):
        if url.startswith("https://firstpublicnode.org/"):
            raise httpx.ReadTimeout("Timed out")
        return httpx.Response(200, json={"np:pipe": ["2", "1", "1"]})

    monkeypatch.setattr(httpx.AsyncClient, "request", request)
    response = test_app.get("/pipelines/np:pipe/versions?stream=true")
    assert response.status_code == 200
    results = {
        r["node_name"]: r for r in map(json.loads, response.iter_lines())
    }
    assert "timeout" in results["First Public Node"]["error"]
    assert results["Second Public Node"]["responses"] == {
        "np:pipe": ["1", "2"]
    }


@pytest.mark.parametrize("path", ["/datasets", "/subjects"])
def test_stream_validates_nodes_and_auth_before_sending_headers(
    test_app, set_valid_test_federation_nodes, enable_auth, monkeypatch, path
):
    monkeypatch.setattr(
        f"app.api.routers.{path[1:]}.verify_token", lambda token: token
    )
    url = f"{path}?stream=true"
    assert test_app.post(url, json={}).status_code == 403
    response = test_app.post(
        url,
        headers={"Authorization": "Bearer foo"},
        json={"nodes": [{"node_url": "https://unknown.org/"}]},
    )
    assert response.status_code == 422
    assert "Unrecognized Neurobagel node" in response.json()["detail"]


def test_stream_subjects_keeps_node_filters_and_validates_results(
    test_app,
    monkeypatch,
    set_valid_test_federation_nodes,
    enable_auth,
    mocked_subjects_query_response_for_single_dataset,
):
    calls = {}

    async def request(method, url, body, token):
        calls[url] = (body, token)
        return [
            {**mocked_subjects_query_response_for_single_dataset, "extra": 1}
        ]

    monkeypatch.setattr(
        "app.api.routers.subjects.verify_token", lambda token: "verified"
    )
    monkeypatch.setattr(util, "send_request", request)
    response = test_app.post(
        "/subjects?stream=true",
        headers={"Authorization": "Bearer foo"},
        json={
            "nodes": [
                {
                    "node_url": "https://secondpublicnode.org",
                    "dataset_uuids": ["abc"],
                }
            ],
            "min_age": 21,
        },
    )
    assert response.status_code == 200
    assert list(calls) == ["https://secondpublicnode.org/subjects"]
    body, token = calls["https://secondpublicnode.org/subjects"]
    assert token == "verified"
    assert body["dataset_uuids"] == ["abc"]
    assert body["min_age"] == 21
    assert "nodes" not in body
    assert list(map(json.loads, response.iter_lines())) == [
        {
            "node_name": "Second Public Node",
            "responses": [
                {
                    **mocked_subjects_query_response_for_single_dataset,
                    "node_name": "Second Public Node",
                }
            ],
        }
    ]


def test_invalid_dataset_response_does_not_abort_stream(
    test_app,
    monkeypatch,
    set_valid_test_federation_nodes,
    disable_auth,
    mocked_datasets_query_response_for_single_dataset,
):
    async def request(method, url, **kwargs):
        if url.startswith("https://firstpublicnode.org/"):
            return [{"invalid": "do not expose raw data"}]
        return [mocked_datasets_query_response_for_single_dataset]

    monkeypatch.setattr(util, "send_request", request)
    response = test_app.post("/datasets?stream=true", json={})
    assert response.status_code == 200
    results = {
        r["node_name"]: r for r in map(json.loads, response.iter_lines())
    }
    assert "error" in results["First Public Node"]
    assert "do not expose raw data" not in response.text
    assert (
        results["Second Public Node"]["responses"][0]["dataset_name"] == "QPN"
    )
