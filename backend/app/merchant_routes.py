from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from . import auth_security as sec, database
from .auth_routes import require_session
from .merchant_service import (
    get_merchant_establishment,
    list_public_establishments,
    upsert_merchant_establishment,
)

router = APIRouter(tags=["merchant"])


def _db_dependency():
    return database.session


def _session_factory():
    return database.session


@router.get("/api/establishments")
def public_establishments(
    category: str | None = Query(default=None),
    db: Session = Depends(_db_dependency),
) -> list[dict[str, Any]]:
    return list_public_establishments(db, category=category)


@router.get("/api/me/establishment")
def my_establishment(
    request: Request,
    db: Session = Depends(_db_dependency),
) -> dict[str, Any]:
    who = require_session(request, _session_factory(), write=False)
    return get_merchant_establishment(db, who["account"])


@router.put("/api/me/establishment")
async def save_my_establishment(
    request: Request,
    db: Session = Depends(_db_dependency),
) -> dict[str, Any]:
    who = require_session(request, _session_factory(), write=True)
    if not sec.safe_origin(request):
        raise HTTPException(status_code=403, detail="Solicitação não permitida.")

    try:
        payload = await request.json()
    except Exception as exc:
        raise HTTPException(status_code=422, detail="JSON inválido.") from exc

    if not isinstance(payload, dict):
        raise HTTPException(status_code=422, detail="Payload deve ser um objeto JSON.")

    return upsert_merchant_establishment(db, who["account"], payload)