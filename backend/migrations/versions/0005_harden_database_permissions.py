

"""Reforça as permissões das tabelas da aplicação."""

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

    for table in TABLES:
        op.execute(
            f'ALTER TABLE "{table}" '
            'ENABLE ROW LEVEL SECURITY'
        )

        op.execute(
            f'REVOKE ALL PRIVILEGES ON TABLE '
            f'"{table}" FROM PUBLIC'
        )

        op.execute(
            f"""
            DO $security$
            DECLARE
                role_name text;
            BEGIN
                FOR role_name IN
                    SELECT rolname
                    FROM pg_catalog.pg_roles
                    WHERE rolname IN (
                        'anon',
                        'authenticated'
                    )
                LOOP
                    EXECUTE format(
                        'REVOKE ALL PRIVILEGES '
                        'ON TABLE %I FROM %I',
                        '{table}',
                        role_name
                    );
                END LOOP;
            END;
            $security$;
            """
        )


def downgrade():
    raise RuntimeError(
        "A restauração de permissões exige revisão "
        "manual de segurança."
    )
