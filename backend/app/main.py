"""API do Rota do Sol."""

from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import text

from .database import ROOT, get_db
from .schemas import ContentInput
from . import repository

from .auth_routes import (
    router as auth_router,
    PATHS as AUTH_PATHS,
)

from .profile_routes import (
    router as profile_router,
    PATHS as PROFILE_PATHS,
)

from .merchant_routes import router as merchant_router

app = FastAPI(
    title='Rota do Sol',
    version='0.2.0'
)


# Registro das rotas operacionais.

app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(merchant_router)

# Endpoints autorizados pelo middleware.

OPERATIONAL_PATHS = frozenset(
    AUTH_PATHS + PROFILE_PATHS
)


# Segurança das respostas e bloqueio das rotas legadas.

@app.middleware('http')
async def response_security(request, call_next):

    path = request.url.path

    public_api = (
        request.method == 'GET'
        and (
            path in (
                '/api/health',
                '/api/health/ready',
                '/api/contents'
            )
            or (
                path.startswith('/api/contents/')
                and path.rsplit('/', 1)[-1].isdigit()
            )
        )
        and request.query_params.get('include_pending') != 'true'
    )

    legacy_paths = (
        '/register',
        '/register.html',
        '/tourist',
        '/merchant',
        '/moderator',
        '/admin'
    )

    blocked = (
        (
            path.startswith('/api/')
            and not public_api
            and path not in OPERATIONAL_PATHS
        )
        or path in legacy_paths
        or path.lower().endswith('.bak')
    )

    if blocked:
        response = JSONResponse(
            status_code=410,
            content={
                'detail': 'Recurso desativado ou indisponível.'
            }
        )
    else:
        response = await call_next(request)

    if (
        blocked
        or path.startswith('/api/')
        or path in (
            '/account.html',
            '/account',
            '/auth-client.js',
            '/account.js'
        )
    ):
        response.headers['Cache-Control'] = 'no-store'

    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['X-Content-Type-Options'] = 'nosniff'

    return response


# Operações administrativas legadas permanecem bloqueadas.

def require_admin():
    raise HTTPException(
        410,
        'Sistema anterior de autenticação desativado.'
    )


# Tratamento de erros.

@app.exception_handler(SQLAlchemyError)
async def database_error(request, exc):
    return JSONResponse(
        status_code=503,
        content={
            'detail': 'Banco de dados indisponível. Tente novamente.'
        }
    )


@app.exception_handler(RuntimeError)
async def configuration_error(request, exc):
    return JSONResponse(
        status_code=503,
        content={
            'detail': 'Serviço não configurado.'
        }
    )


# Verificação da API.

@app.get('/api/health')
def health():
    return {
        'status': 'ok',
        'project': 'Rota do Sol'
    }


# Verificação da conexão com PostgreSQL.

@app.get('/api/health/ready')
def readiness(db=Depends(get_db)):
    db.execute(text('SELECT 1'))

    return {
        'database': 'ok'
    }


# Catálogo público de turismo.

@app.get('/api/contents')
def list_contents(
    request: Request,
    include_pending: bool = False,
    q: str = '',
    category: str = '',
    district: str = ''
):

    if include_pending:
        raise HTTPException(
            410,
            'Sistema anterior de autenticação desativado.'
        )

    return [
        x for x in repository.list_contents(include_pending)
        if (
            not q
            or q.casefold() in (
                x['name'] + ' ' + x['description']
            ).casefold()
        )
        and (
            not category
            or x['category'] == category
        )
        and (
            not district
            or x['district'] == district
        )
    ]


@app.get('/api/contents/{content_id}')
def get_content(content_id: int):

    item = repository.get_content(content_id)

    if not item or item['status'] != 'published':
        raise HTTPException(
            404,
            'Conteúdo não encontrado.'
        )

    return item


# Operações de escrita preservadas, porém bloqueadas.

@app.post(
    '/api/contents',
    status_code=201,
    dependencies=[Depends(require_admin)]
)
def create_content(data: ContentInput):
    return repository.save_content(data.model_dump())


@app.put(
    '/api/contents/{content_id}',
    dependencies=[Depends(require_admin)]
)
def update_content(
    content_id: int,
    data: ContentInput
):

    if not repository.get_content(content_id):
        raise HTTPException(
            404,
            'Conteúdo não encontrado.'
        )

    return repository.save_content(
        data.model_dump(),
        content_id
    )


@app.delete(
    '/api/contents/{content_id}',
    status_code=204,
    dependencies=[Depends(require_admin)]
)
def delete_content(content_id: int):
    repository.delete_content(content_id)


# Endereço alternativo para a tela de autenticação.

@app.get('/account', include_in_schema=False)
def account_page():
    from fastapi.responses import FileResponse

    return FileResponse(
        ROOT / 'dist' / 'account.html'
    )


# Disponibilização do frontend.

app.mount(
    '/',
    StaticFiles(
        directory=ROOT / 'dist',
        html=True
    ),
    name='frontend'
)