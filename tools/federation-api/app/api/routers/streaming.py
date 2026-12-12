"""Opt-in per-node responses for federated queries."""

import asyncio
from collections.abc import AsyncGenerator, Awaitable, Callable
from contextlib import aclosing
from typing import Annotated

from fastapi import Query
from fastapi.responses import StreamingResponse
from starlette.types import Receive, Scope, Send

from .. import utility as util
from ..logger import get_logger
from ..models import NodeError, NodeResult

logger = get_logger(__name__)

Stream = Annotated[
    bool,
    Query(
        description=(
            "Stream one JSON line per node as it finishes (application/x-ndjson). "
            "Each line contains node_name and either responses or error."
        )
    ),
]


class NodeStreamingResponse(StreamingResponse):
    """Close the iterator even if writing a response chunk is interrupted."""

    def __init__(self, records: AsyncGenerator[str, None]):
        self.records = records
        super().__init__(
            records,
            media_type="application/x-ndjson",
            headers={"X-Accel-Buffering": "no"},
        )

    async def __call__(
        self, scope: Scope, receive: Receive, send: Send
    ) -> None:
        async with aclosing(self.records):
            await super().__call__(scope, receive, send)


def stream_nodes(
    query_node: Callable[[dict], Awaitable[dict]],
    nodes: list[dict] | None = None,
) -> StreamingResponse:
    """Run the normal query for each node independently and stream its result."""
    # Stream headers cannot be changed once sent. Reject invalid selections now.
    selected = util.validate_and_format_queried_nodes(nodes)

    async def query_one(node: dict) -> str:
        name = util.FEDERATION_NODES[node["node_url"]]
        try:
            result = await query_node(node)
            record: NodeError | NodeResult
            if result["errors"]:
                record = NodeError.model_validate(result["errors"][0])
            else:
                record = NodeResult(
                    node_name=name, responses=result["responses"]
                )
            return record.model_dump_json() + "\n"
        except (KeyError, TypeError, ValueError):
            # Validation errors may contain the original subject data.
            logger.warning("Invalid response from node %s", name)
            error = NodeError(
                node_name=name, error="Invalid response from node"
            )
            return error.model_dump_json() + "\n"

    async def records() -> AsyncGenerator[str, None]:
        pending = {asyncio.create_task(query_one(node)) for node in selected}
        # Release large completed results while slower nodes are still running.
        for task in pending:
            task.add_done_callback(pending.discard)
        try:
            for completed in asyncio.as_completed(pending):
                yield await completed
        finally:
            # Stop outstanding requests when the client disconnects.
            for task in pending:
                task.cancel()
            await asyncio.gather(*pending, return_exceptions=True)

    return NodeStreamingResponse(records())
