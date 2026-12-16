"""Fase 3: estrutura e restrições reais, não implementa serviços dos Blocos 1–4."""
import json,os,uuid
from datetime import datetime,timedelta,timezone
from pathlib import Path
import pytest
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError
from sqlalchemy.dialects import postgresql
from alembic import command
from alembic.config import Config
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from backend.app.models import Base
from backend.app import operational_models as models
from backend.app.config import database_url
ROOT=Path(__file__).resolve().parents[2]
TABLES={k:t for k,t in Base.metadata.tables.items() if k.startswith('rota_')}
NOW=datetime(2026,11,18,tzinfo=timezone.utc)
def user(id='fixture-user',**extra):
    return dict(id=id,full_name='Conta de teste isolado',username=id.replace('-','_'),email=id+'@example.invalid',password_hash='$argon2id$fixture_not_a_credential',created_at=NOW,updated_at=NOW,terms_version='fixture-v1',terms_accepted_at=NOW,**extra)
def establishment(**extra):
    return dict(id='fixture-est',owner_id='fixture-user',name='Estabelecimento de teste',category='restaurant',description='',address='',phone='',opening_hours='',created_at=NOW,updated_at=NOW,**extra)
def image(**extra):
    values=dict(id='fixture-image',establishment_id='fixture-est',object_key='test/private/key',content_type='image/png',size=100,width=10,height=10,created_at=NOW)
    values.update(extra);return values
def audit(**extra):
    values=dict(id='fixture-audit',actor_id='fixture-user',target_user_id='fixture-user',action='test_transaction',reason='Somente teste de integridade',created_at=NOW)
    values.update(extra);return values
@pytest.fixture(scope='module')
def pg():
    if not os.getenv('TEST_DATABASE_URL'):pytest.skip('PostgreSQL real não configurado; estrutura não simulada.')
    url=database_url('TEST_DATABASE_URL');schema='phase3_'+uuid.uuid4().hex
    engine=sa.create_engine(url,hide_parameters=True)
    with engine.begin() as c:c.exec_driver_sql(f'CREATE SCHEMA "{schema}"')
    scoped=sa.create_engine(url,connect_args={'options':'-csearch_path='+schema},hide_parameters=True)
    old=os.environ.get('DATABASE_URL');os.environ['DATABASE_URL']=url.render_as_string(hide_password=False)
    try:
        cfg=Config(str(ROOT/'alembic.ini'))
        with scoped.connect() as c:
            cfg.attributes['connection']=c;command.upgrade(cfg,'0003')
            c.execute(sa.text("INSERT INTO contents(id,name,category,district,description,address,status) VALUES (77,'Preservado','Praias','Centro','Registro histórico','Saquarema','published')"));c.commit()
            command.upgrade(cfg,'head');c.commit()
        yield scoped
    finally:
        if old is None:os.environ.pop('DATABASE_URL',None)
        else:os.environ['DATABASE_URL']=old
        scoped.dispose()
        with engine.begin() as c:c.exec_driver_sql(f'DROP SCHEMA "{schema}" CASCADE')
        engine.dispose()
@pytest.fixture
def conn(pg):
    with pg.connect() as c:
        tx=c.begin();c.execute(models.RegisteredUser.__table__.insert().values(**user()));c.execute(models.Establishment.__table__.insert().values(**establishment()))
        yield c
        tx.rollback()
def reject(c,table,values):
    with pytest.raises(IntegrityError):
        with c.begin_nested():c.execute(table.insert().values(**values))
def test_d1_operational_columns_have_exact_mapping():
    snapshot=json.loads((ROOT/'drizzle/meta/0009_snapshot.json').read_text())
    for name,t in TABLES.items():
        source=next(v for v in snapshot['tables'].values() if v['name']==name)
        assert set(t.c.keys())==set(source['columns'])
    assert len(TABLES)==8
def test_postgresql_types_and_constraints_compile():
    assert isinstance(models.Establishment.__table__.c.approved_snapshot.type,postgresql.JSONB)
    assert isinstance(models.EstablishmentImage.__table__.c.active.type,sa.Boolean)
    for t in TABLES.values():
        assert 'CREATE TABLE' in str(sa.schema.CreateTable(t).compile(dialect=postgresql.dialect()))
        for c in t.c:
            if c.name.endswith('_at'):assert isinstance(c.type,sa.DateTime) and c.type.timezone
@pytest.mark.postgresql
def test_migration_matches_models_and_preserves_old_schema(pg):
    with pg.connect() as c:
        assert c.execute(sa.text('SELECT version_num FROM alembic_version')).scalar()=='0005'
        assert c.execute(sa.text('SELECT name FROM contents WHERE id=77')).scalar()=='Preservado'
        assert not compare_metadata(MigrationContext.configure(c),Base.metadata)
        assert all(t in sa.inspect(c).get_table_names() for t in TABLES)
@pytest.mark.parametrize('change',[{'role':'administrator'},{'role':'merchant'},{'role':'unknown'},{'role_version':0},{'merchant_request_version':0},{'username':'UPPER'},{'username':'x'},{'email':'UPPER@example.invalid'},{'full_name':' '},{'merchant_request_status':'approved'},{'merchant_request_reviewed_by':'missing-user'}])
def test_user_restrictions(conn,change):
    values=user('other-fixture');values.update(change);reject(conn,models.RegisteredUser.__table__,values)
@pytest.mark.parametrize('field',['username','email','merchant_request_id'])
def test_database_uniqueness(conn,field):
    values=user('other-fixture')
    if field=='merchant_request_id':
        conn.execute(models.RegisteredUser.__table__.update().values(merchant_request_id='request-1',merchant_request_status='pending'));values.update(merchant_request_id='request-1',merchant_request_status='pending')
    else:values[field]=user()[field]
    reject(conn,models.RegisteredUser.__table__,values)
def test_defaults_and_commerce_independent(conn):
    r=conn.execute(sa.select(models.RegisteredUser.__table__)).mappings().one()
    assert r['role']=='tourist' and r['role_version']==1 and r['merchant_request_status'] is None
    conn.execute(models.RegisteredUser.__table__.update().values(merchant_request_id='req',merchant_request_status='approved'))
    assert conn.execute(sa.select(models.RegisteredUser.__table__.c.role)).scalar()=='tourist'
@pytest.mark.parametrize('change',[{'status':'published'},{'version':0},{'owner_id':'missing'},{'reviewed_by':'missing'},{'category':'invalid'},{'approved_snapshot':[]},{'approved_snapshot':'not-object'}])
def test_establishment_constraints(conn,change):
    values=establishment();values['id']='other-est';values.update(change);reject(conn,models.Establishment.__table__,values)
@pytest.mark.parametrize('change',[{'content_type':'image/svg+xml'},{'size':0},{'size':5242881},{'width':4097},{'height':0},{'establishment_id':'missing'}])
def test_image_constraints(conn,change):
    values=image();values.update(change);reject(conn,models.EstablishmentImage.__table__,values)
def test_image_key_uniqueness_and_inactive_public_reference(conn):
    conn.execute(models.EstablishmentImage.__table__.insert().values(**image()))
    reject(conn,models.EstablishmentImage.__table__,image(id='other-image'))
    snapshot={'name':'Versão pública','images':[{'id':'fixture-image'}],'version':1}
    conn.execute(models.Establishment.__table__.update().values(approved_snapshot=snapshot,status='pending',version=2))
    conn.execute(models.EstablishmentImage.__table__.update().values(active=False))
    assert conn.execute(sa.select(models.Establishment.__table__.c.approved_snapshot)).scalar()==snapshot
    assert conn.execute(sa.select(sa.func.count()).select_from(models.EstablishmentImage.__table__)).scalar()==1
    with pytest.raises(IntegrityError):
        with conn.begin_nested():conn.execute(models.RegisteredUser.__table__.delete())
@pytest.mark.parametrize('change',[{'actor_id':'missing'},{'target_user_id':'missing'},{'reason':' '},{'reason':'x'*1001},{'expected_version':0},{'to_role':'administrator'}])
def test_audit_constraints(conn,change):reject(conn,models.AdministrativeAudit.__table__,audit(**change))
def test_audit_failure_rolls_back_entire_transaction(pg):
    t=models.RegisteredUser.__table__
    with pytest.raises(IntegrityError):
        with pg.begin() as c:
            c.execute(t.insert().values(**user('rollback-fixture')));c.execute(models.AdministrativeAudit.__table__.insert().values(**audit(actor_id='missing',target_user_id='rollback-fixture')))
    with pg.connect() as c:assert c.execute(sa.select(t.c.id).where(t.c.id=='rollback-fixture')).scalar() is None
def test_session_foreign_key_hash_and_expiry(conn):
    t=models.Session.__table__;base={'token_hash':'a'*64,'user_id':'fixture-user','created_at':NOW,'expires_at':NOW+timedelta(days=7)}
    conn.execute(t.insert().values(**base))
    for changes in [{'token_hash':'plain-token'},{'token_hash':'b'*64,'user_id':'missing'},{'token_hash':'c'*64,'expires_at':NOW}]:reject(conn,t,{**base,**changes})
@pytest.mark.parametrize('table',[models.AuthLimit.__table__,models.RegistrationLimit.__table__])
def test_counters_nonnegative(conn,table):reject(conn,table,dict(key='test',count=-1,expires_at=NOW))
def test_events_foreign_keys_and_states(conn):
    base=dict(id='event',establishment_id='fixture-est',actor_id='fixture-user',action='fixture',from_status=None,to_status='draft',version=1,created_at=NOW)
    conn.execute(models.EstablishmentEvent.__table__.insert().values(**base))
    for changes in [{'id':'b','actor_id':'missing'},{'id':'c','version':0},{'id':'d','to_status':'public'}]:reject(conn,models.EstablishmentEvent.__table__,{**base,**changes})
def test_conditional_version_and_reopen_connection(pg):
    t=models.RegisteredUser.__table__
    with pg.begin() as c:c.execute(t.insert().values(**user('persist-fixture')))
    with pg.begin() as c:assert c.execute(t.update().where(t.c.id=='persist-fixture',t.c.role_version==1).values(role_version=2)).rowcount==1
    pg.dispose()
    with pg.begin() as c:
        assert c.execute(t.update().where(t.c.id=='persist-fixture',t.c.role_version==1).values(role_version=3)).rowcount==0
        assert c.execute(sa.select(t.c.role_version).where(t.c.id=='persist-fixture')).scalar()==2



@pytest.mark.postgresql
def test_database_security_permissions(pg):
    with pg.connect() as c:
        tables = c.execute(sa.text("""
            SELECT tablename, rowsecurity
            FROM pg_catalog.pg_tables
            WHERE schemaname = current_schema()
        """)).mappings().all()

        assert len(tables) == 15
        assert all(t["rowsecurity"] for t in tables)

        grants = c.execute(sa.text("""
            SELECT table_name, grantee, privilege_type
            FROM information_schema.table_privileges
            WHERE table_schema = current_schema()
              AND grantee IN (
                  'PUBLIC', 'anon', 'authenticated'
              )
        """)).all()

        assert not grants, grants
