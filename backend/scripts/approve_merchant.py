from __future__ import annotations

import argparse
from datetime import datetime, timezone
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from sqlalchemy import select  # noqa: E402
from app.db import SessionLocal  # noqa: E402
from app.operational_models import Establishment, RegisteredUser  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Aprova solicitacao comercial e/ou estabelecimento no banco operacional."
    )
    parser.add_argument("--email", required=True, help="E-mail da conta do comerciante.")
    parser.add_argument(
        "--approve-store",
        action="store_true",
        help="Tambem marca o estabelecimento do comerciante como 'approved' para aparecer no catalogo.",
    )
    args = parser.parse_args()

    email_norm = args.email.strip().lower()
    now = datetime.now(timezone.utc)

    with SessionLocal() as db:
        user = db.scalar(select(RegisteredUser).where(RegisteredUser.email == email_norm))
        if user is None:
            print(f"[ERRO] Usuario nao encontrado: {email_norm}")
            return 1

        user.merchant_request_status = "approved"
        user.merchant_reviewed_at = now
        user.merchant_rejection_reason = None
        if not user.merchant_requested_at:
            user.merchant_requested_at = now

        print(f"[OK] Acesso comercial aprovado para {user.full_name} ({user.email}).")

        if args.approve_store:
            est = db.scalar(
                select(Establishment)
                .where(Establishment.owner_user_id == user.id)
                .order_by(Establishment.created_at.asc())
            )
            if est is None:
                print("[AVISO] Nenhum estabelecimento cadastrado ainda para este usuario.")
            else:
                est.status = "approved"
                est.reviewed_at = now
                est.rejection_reason = None
                est.updated_at = now
                print(f"[OK] Estabelecimento '{est.name}' aprovado para exibicao publica.")

        db.commit()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())