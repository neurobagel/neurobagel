from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2

from .. import crud
from .. import utility as util
from ..env_settings import settings
from ..logger import get_logger
from ..models import SubjectsQueryModel, SubjectsQueryResponse
from ..security import verify_token

router = APIRouter(prefix="/subjects", tags=["subjects"])

logger = get_logger(__name__)

oauth2_scheme = OAuth2(
    flows={
        "implicit": {
            "authorizationUrl": "https://neurobagel.ca.auth0.com/authorize",
        }
    },
    # Don't automatically error out when request is not authenticated, to support optional authentication
    auto_error=False,
)


@router.post("", response_model=List[SubjectsQueryResponse])
async def post_subjects_query(
    query: SubjectsQueryModel,
    token: str | None = Depends(oauth2_scheme),
):
    """When a POST request is sent, return list of dicts corresponding to (meta)data of subject-sessions matching the query, grouped by dataset."""
    if settings.auth_enabled:
        if token is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authenticated",
            )
        verify_token(token)

    if settings.catalog_mode:
        # Catalog mode does not support subject-level queries,
        # so we explicitly return an empty list to avoid contradicting behaviour
        # if JSONLDs somehow end up in the graph
        return []

    if query.dataset_uuids:
        recognized_dataset_uuids, unrecognized_dataset_uuids = (
            util.partition_dataset_uuids_by_node_membership(
                query.dataset_uuids
            )
        )
        if unrecognized_dataset_uuids:
            logger.info(
                f"Query contains dataset UUID(s) not found in the datasets metadata: {unrecognized_dataset_uuids}"
            )
        if not recognized_dataset_uuids:
            return []
        query = query.model_copy(
            update={"dataset_uuids": recognized_dataset_uuids}
        )

    return await crud.post_subjects(query)
