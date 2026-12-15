
"""Reforça a proteção das tabelas da aplicação em PostgreSQL."""

from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None

TABLES = (
    "alembic_version",
    "contents",
    "profiles",
    "revoked_sessions",
    "local_accounts",
    "local_sessions",
    "login_throttles",
    "rota_auth_limits",
    "rota_registered_users",
    "rota_registration_limits",
    "rota_administrative_audit",
    "rota_establishments",
    "rota_sessions",
    "rota_establishment_events",
    "rota_establishment_images",
)


def upgrade():
    if op.get_context().dialect.name != "postgresql":
        return

    connection = op.get_bind()

    roles = {
        row[0]
        for row in connection.exec_driver_sql(
            "SELECT rolname FROM pg_roles "
            "WHERE rolname IN ('anon', 'authenticated')"
        )
    }

    for table in TABLES:
        op.execute(
            f'ALTER TABLE public."{table}" '
            'ENABLE ROW LEVEL SECURITY'
        )

        op.execute(
            f'REVOKE ALL PRIVILEGES ON TABLE '
            f'public."{table}" FROM PUBLIC'
        )

        for role in sorted(roles):
            op.execute(
                f'REVOKE ALL PRIVILEGES ON TABLE '
                f'public."{table}" FROM "{role}"'
            )


def downgrade():
    raise RuntimeError(
        "A restauração de permissões exige revisão "
        "manual de segurança."
    )
