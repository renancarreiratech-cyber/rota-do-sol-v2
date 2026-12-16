from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
import uuid

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .auth_security import permissions_for
from .operational_models import Establishment, RegisteredUser

ALLOWED_CATEGORIES = {"restaurant", "lodging", "attraction", "service"}
ALLOWED_EDIT_STATUSES = {"draft", "pending"}


def _clean_text(value: Any, *, field: str, max_len: int, required: bool = False) -> str | None:
    if value is None:
        if required:
            raise HTTPException(status_code=422, detail=f"Campo obrigatorio: {field}.")
        return None
    text = str(value).strip()
    if not text:
        if required:
            raise HTTPException(status_code=422, detail=f"Campo obrigatorio: {field}.")
        return None
    if len(text) > max_len:
        raise HTTPException(status_code=422, detail=f"Campo '{field}' excede {max_len} caracteres.")
    return text


def serialize_establishment(item: Establishment) -> dict[str, Any]:
    return {
        "id": item.id,
        "owner_user_id": item.owner_user_id,
        "name": item.name,
        "category": item.category,
        "description": item.description,
        "address": item.address,
        "phone": item.phone,
        "opening_hours": item.opening_hours,
        "status": item.status,
        "rejection_reason": item.rejection_reason,
        "reviewed_at": item.reviewed_at.isoformat() if item.reviewed_at else None,
        "created_at": item.created_at.isoformat() if item.created_at else None,
        "updated_at": item.updated_at.isoformat() if item.updated_at else None,
    }


def _require_approved_merchant(user: RegisteredUser) -> None:
    perms = permissions_for(user)
    if not perms.get("commercial_access"):
        raise HTTPException(
            status_code=403,
            detail="Acesso comercial nao aprovado para esta conta.",
        )


def get_merchant_establishment(db: Session, user: RegisteredUser) -> dict[str, Any]:
    _require_approved_merchant(user)
    establishment = db.scalar(
        select(Establishment)
        .where(Establishment.owner_user_id == user.id)
        .order_by(Establishment.created_at.asc())
    )
    return {
        "establishment": serialize_establishment(establishment) if establishment else None,
    }


def upsert_merchant_establishment(
    db: Session,
    user: RegisteredUser,
    payload: dict[str, Any],
) -> dict[str, Any]:
    _require_approved_merchant(user)

    name = _clean_text(payload.get("name"), field="name", max_len=140, required=True)
    category = _clean_text(payload.get("category"), field="category", max_len=60, required=True)
    if category not in ALLOWED_CATEGORIES:
        raise HTTPException(
            status_code=422,
            detail="Categoria invalida. Use: restaurant, lodging, attraction ou service.",
        )

    description = _clean_text(payload.get("description"), field="description", max_len=2000)
    address = _clean_text(payload.get("address"), field="address", max_len=240)
    phone = _clean_text(payload.get("phone"), field="phone", max_len=40)
    opening_hours = _clean_text(payload.get("opening_hours"), field="opening_hours", max_len=180)

    requested_status = _clean_text(payload.get("status"), field="status", max_len=20) or "pending"
    if requested_status not in ALLOWED_EDIT_STATUSES:
        raise HTTPException(
            status_code=422,
            detail="Status invalido. Envie como 'draft' (rascunho) ou 'pending' (analise).",
        )

    now = datetime.now(timezone.utc)
    establishment = db.scalar(
        select(Establishment)
        .where(Establishment.owner_user_id == user.id)
        .order_by(Establishment.created_at.asc())
    )

    if establishment is None:
        establishment = Establishment(
            id=str(uuid.uuid4()),
            owner_user_id=user.id,
            name=name,
            category=category,
            description=description,
            address=address,
            phone=phone,
            opening_hours=opening_hours,
            status=requested_status,
            created_at=now,
            updated_at=now,
        )
        db.add(establishment)
    else:
        establishment.name = name
        establishment.category = category
        establishment.description = description
        establishment.address = address
        establishment.phone = phone
        establishment.opening_hours = opening_hours
        establishment.status = requested_status
        establishment.rejection_reason = None
        establishment.updated_at = now

    db.commit()
    db.refresh(establishment)
    return {
        "ok": True,
        "establishment": serialize_establishment(establishment),
    }


def list_public_establishments(
    db: Session,
    *,
    category: str | None = None,
) -> list[dict[str, Any]]:
    stmt = (
        select(Establishment)
        .where(Establishment.status == "approved")
        .order_by(Establishment.name.asc())
    )
    if category and category in ALLOWED_CATEGORIES:
        stmt = stmt.where(Establishment.category == category)

    items = db.scalars(stmt).all()
    return [serialize_establishment(item) for item in items]