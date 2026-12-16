import {
    registrationConfig,
    registerAccount,
    getSession,
    login,
    logout,
    getPersonalProfile,
    updatePersonalProfile,
    getCommercialRequest,
    createCommercialRequest
} from './auth-client.js';

const $ = selector => document.querySelector(selector);

const loginForm = $('#loginForm');
const registerForm = $('#registerForm');
const profileForm = $('#profileForm');

const message = $('#accountMessage');
const profileMessage = $('#profileMessage');
const commercialMessage = $('#commercialMessage');

let config = null;
let authEnabled = false;
let busy = false;
let redirecting = false;

let currentUser = null;
let personalProfile = null;
let commercialRequest = null;
let commercialLoaded = false;


/* MENSAGENS DO SISTEMA */

function notify(text, error = false, target = message) {

    target.textContent = text;

    target.setAttribute(
        'role',
        error ? 'alert' : 'status'
    );
}

function errorMessage(error) {

    const fields = Object.values(error.fields || {});

    return fields.length
        ? fields.join(' ')
        : error.message || 'Falha na comunicação.';
}


/* NAVEGACAO */

function returnToPortal() {

    redirecting = true;

    window.location.replace('/');
}


/* CONTROLE DOS FORMULARIOS */

function updateControls() {

    const locked = busy || redirecting;

    for (const field of loginForm.elements) {

        field.disabled =
            locked ||
            !authEnabled ||
            field.id === 'googleLogin';
    }

    for (const field of registerForm.elements) {

        field.disabled =
            locked ||
            !config?.enabled;
    }

    for (const field of profileForm.elements) {

        field.disabled =
            locked ||
            !currentUser ||
            !personalProfile;
    }

    $('#googleLogin').disabled = true;

    $('#showRegister').disabled =
        locked || !config?.enabled;

    $('#showLogin').disabled = locked;

    $('#logoutAccount').disabled = locked;

    $('#commercialRequestButton').disabled =
        locked ||
        !currentUser ||
        !commercialLoaded ||
        commercialRequest !== null;

    for (const form of [
        loginForm,
        registerForm,
        profileForm
    ]) {

        form.setAttribute(
            'aria-busy',
            String(locked)
        );
    }
}


/* LIMPEZA DOS DADOS PESSOAIS */

function clearProfile() {

    currentUser = null;
    personalProfile = null;
    commercialRequest = null;
    commercialLoaded = false;

    $('#profileName').textContent = '';
    $('#profileEmail').textContent = '';
    $('#profileRole').textContent = '';

    profileForm.reset();

    $('#personalProfileSection').hidden = true;
    $('#commercialSection').hidden = true;

    $('#commercialRequestButton').hidden = true;

    $('#commercialStatus').textContent = '';
    $('#commercialDetails').textContent = '';

    notify('', false, profileMessage);
    notify('', false, commercialMessage);
}


/* TELA DE LOGIN */

function showLogin() {

    clearProfile();

    loginForm.hidden = false;
    registerForm.hidden = true;

    $('#profileSection').hidden = true;
    $('#showRegister').hidden = false;
    $('#showLogin').hidden = true;

    updateControls();
}


/* TELA DE CADASTRO */

function showRegister() {

    if (busy || redirecting || !config?.enabled) {
        return;
    }

    clearProfile();

    loginForm.reset();

    loginForm.hidden = true;
    registerForm.hidden = false;

    $('#profileSection').hidden = true;
    $('#showRegister').hidden = true;
    $('#showLogin').hidden = false;

    notify('');

    updateControls();
}


/* IDENTIFICACAO DO USUARIO */

function renderIdentity(user) {

    const roles = {
        tourist: 'Turista cadastrado',
        moderator: 'Moderador',
        admin: 'Administrador'
    };

    $('#profileName').textContent =
        user.full_name || user.username || '';

    $('#profileEmail').textContent =
        user.username ? `@${user.username}` : '';

    $('#profileRole').textContent =
        roles[user.role] || 'Perfil não reconhecido';
}


/* PERFIL AUTENTICADO */

function showProfile(user) {

    currentUser = user;

    loginForm.reset();
    registerForm.reset();

    loginForm.hidden = true;
    registerForm.hidden = true;

    $('#showRegister').hidden = true;
    $('#showLogin').hidden = true;

    $('#profileSection').hidden = false;

    renderIdentity(user);

    notify('Você está conectado ao Rota do Sol.');
}


/* DADOS PESSOAIS */

function renderPersonalProfile(profile) {

    personalProfile = profile;

    profileForm.elements.full_name.value =
        profile.full_name || '';

    profileForm.elements.username.value =
        profile.username || '';

    profileForm.elements.email.value =
        profile.email || '';

    currentUser = {
        id: profile.id,
        full_name: profile.full_name,
        username: profile.username,
        role: profile.role
    };

    renderIdentity(currentUser);

    $('#personalProfileSection').hidden = false;

    updateControls();
}


/* SITUACAO COMERCIAL */

function renderCommercialRequest(request) {

    commercialRequest = request;
    commercialLoaded = true;

    const status = $('#commercialStatus');
    const details = $('#commercialDetails');
    const button = $('#commercialRequestButton');

    $('#commercialSection').hidden = false;

    button.hidden = true;

    if (request === null) {

        status.textContent =
            'Nenhuma solicitação enviada';

        details.textContent =
            'Solicite acesso para participar da área comercial.';

        button.hidden = false;

    } else {

        switch (request.status) {

            case 'pending':

                status.textContent =
                    'Solicitação pendente';

                details.textContent =
                    'Sua solicitação está aguardando análise da equipe responsável.';

                break;

            case 'approved':

                status.textContent =
                    'Acesso comercial aprovado';

                details.textContent =
                    'Sua solicitação foi aprovada pela equipe responsável.';

                break;

            case 'rejected':

                status.textContent =
                    'Solicitação rejeitada';

                details.textContent =
                    'Sua solicitação não foi aprovada pela equipe responsável.';

                break;

            default:

                status.textContent =
                    'Situação indisponível';

                details.textContent =
                    'Não foi possível identificar o status da solicitação.';
        }
    }

    updateControls();
}


/* CARREGAMENTO DOS DADOS AUTENTICADOS */

async function loadAccountData() {

    $('#personalProfileSection').hidden = false;
    $('#commercialSection').hidden = false;

    notify(
        'Carregando dados pessoais...',
        false,
        profileMessage
    );

    $('#commercialStatus').textContent =
        'Consultando situação...';

    const results = await Promise.allSettled([
        getPersonalProfile(),
        getCommercialRequest()
    ]);

    const [profileResult, commercialResult] = results;

    if (
        results.some(
            result =>
                result.status === 'rejected' &&
                result.reason?.status === 401
        )
    ) {

        showLogin();

        notify(
            'Sua sessão expirou. Entre novamente.',
            true
        );

        return;
    }

    if (profileResult.status === 'fulfilled') {

        renderPersonalProfile(profileResult.value);

        notify('', false, profileMessage);

    } else {

        personalProfile = null;

        notify(
            errorMessage(profileResult.reason),
            true,
            profileMessage
        );
    }

    if (commercialResult.status === 'fulfilled') {

        renderCommercialRequest(
            commercialResult.value
        );

    } else {

        commercialLoaded = false;

        $('#commercialStatus').textContent =
            'Situação comercial indisponível';

        $('#commercialRequestButton').hidden = true;

        notify(
            errorMessage(commercialResult.reason),
            true,
            commercialMessage
        );
    }

    updateControls();
}


/* EXECUCAO SEGURA DAS OPERACOES */

async function run(action, target = message) {

    if (busy || redirecting) return;

    busy = true;

    updateControls();

    try {

        await action();

    } catch (error) {

        if (error.status === 401 && currentUser) {

            showLogin();

            notify(
                'Sua sessão expirou. Entre novamente.',
                true
            );

        } else {

            notify(
                errorMessage(error),
                true,
                target
            );
        }

    } finally {

        busy = false;

        updateControls();
    }
}


/* LOGIN */

loginForm.addEventListener('submit', event => {

    event.preventDefault();

    if (busy || redirecting || !authEnabled) return;

    const identifier =
        loginForm.elements.identifier.value.trim();

    const password =
        loginForm.elements.password.value;

    run(async () => {

        try {

            await login(identifier, password);

            loginForm.reset();

            notify(
                'Login realizado com sucesso. Redirecionando...'
            );

            returnToPortal();

        } finally {

            loginForm.elements.password.value = '';
        }
    });
});


/* CADASTRO */

registerForm.addEventListener('submit', event => {

    event.preventDefault();

    if (busy || redirecting || !config?.enabled) return;

    const fields = registerForm.elements;

    if (
        fields.password.value !==
        fields.confirm_password.value
    ) {

        notify(
            'As senhas informadas não são iguais.',
            true
        );

        fields.confirm_password.value = '';

        return;
    }

    const data = {
        full_name: fields.full_name.value.trim(),
        username: fields.username.value.trim(),
        email: fields.email.value.trim(),
        password: fields.password.value,
        confirm_password: fields.confirm_password.value,
        accept_terms: fields.accept_terms.checked,
        terms_version: config.terms_version
    };

    run(async () => {

        try {

            const result = await registerAccount(data);

            registerForm.reset();

            showLogin();

            notify(
                result.message ||
                'Conta criada com sucesso. Entre para continuar.'
            );

        } finally {

            fields.password.value = '';
            fields.confirm_password.value = '';
        }
    });
});


/* EDICAO DO PERFIL */

profileForm.addEventListener('submit', event => {

    event.preventDefault();

    if (
        busy ||
        redirecting ||
        !currentUser ||
        !personalProfile
    ) {
        return;
    }

    const fields = profileForm.elements;

    const data = {
        full_name: fields.full_name.value.trim(),
        username: fields.username.value.trim(),
        email: fields.email.value.trim()
    };

    run(async () => {

        notify(
            'Salvando alterações...',
            false,
            profileMessage
        );

        const result =
            await updatePersonalProfile(data);

        renderPersonalProfile(result.profile);

        notify(
            result.message ||
            'Perfil atualizado com sucesso.',
            false,
            profileMessage
        );

    }, profileMessage);
});


/* SOLICITACAO DE ACESSO COMERCIAL */

$('#commercialRequestButton').addEventListener(
    'click',
    () => {

        if (
            busy ||
            redirecting ||
            !currentUser ||
            !commercialLoaded ||
            commercialRequest !== null
        ) {
            return;
        }

        const confirmed = window.confirm(
            'Deseja enviar uma solicitação de acesso comercial para análise?'
        );

        if (!confirmed) return;

        run(async () => {

            notify(
                'Enviando solicitação...',
                false,
                commercialMessage
            );

            try {

                const result =
                    await createCommercialRequest();

                renderCommercialRequest(result.request);

                notify(
                    result.message ||
                    'Solicitação enviada para análise.',
                    false,
                    commercialMessage
                );

            } catch (error) {

                if (error.status === 409) {

                    const existing =
                        await getCommercialRequest();

                    renderCommercialRequest(existing);
                }

                throw error;
            }

        }, commercialMessage);
    }
);

// --- Gestão do Estabelecimento (Comerciante Aprovado) ---
const STORE_STATUS_LABELS = {
  draft: 'Rascunho',
  pending: 'Em revisão',
  approved: 'Publicado',
  rejected: 'Ajustes necessários',
};
a
function setStoreFeedback(message, isError = false) {
  const el = document.getElementById('store-feedback');
  if (!el) return;
  el.textContent = message || '';
  el.classList.toggle('is-error', Boolean(isError));
  el.classList.toggle('is-success', Boolean(message && !isError));
}

function populateStoreForm(est) {
  const badge = document.getElementById('store-status-badge');
  if (!est) {
    if (badge) badge.textContent = 'Não cadastrado';
    return;
  }
  if (badge) {
    badge.textContent = STORE_STATUS_LABELS[est.status] || est.status;
  }
  document.getElementById('store-name').value = est.name || '';
  document.getElementById('store-category').value = est.category || '';
  document.getElementById('store-phone').value = est.phone || '';
  document.getElementById('store-hours').value = est.opening_hours || '';
  document.getElementById('store-address').value = est.address || '';
  document.getElementById('store-description').value = est.description || '';
}

async function initMerchantStoreSection(mePayload) {
  const card = document.getElementById('merchant-store-card');
  if (!card) return;

  const hasAccess = Boolean(
    mePayload?.permissions?.commercial_access ??
    mePayload?.user?.merchant_request_status === 'approved' ??
    mePayload?.merchant_request_status === 'approved'
  );
  card.classList.toggle('hidden', !hasAccess);
  if (!hasAccess) return;

  try {
    const res = await fetch('/api/me/establishment', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      populateStoreForm(data.establishment);
    }
  } catch (err) {
    setStoreFeedback('Não foi possível carregar os dados do estabelecimento.', true);
  }

  const form = document.getElementById('merchant-store-form');
  const draftBtn = document.getElementById('btn-save-store-draft');

  async function submitStore(targetStatus) {
    setStoreFeedback('');
    const payload = {
      name: document.getElementById('store-name').value.trim(),
      category: document.getElementById('store-category').value,
      phone: document.getElementById('store-phone').value.trim(),
      opening_hours: document.getElementById('store-hours').value.trim(),
      address: document.getElementById('store-address').value.trim(),
      description: document.getElementById('store-description').value.trim(),
      status: targetStatus,
    };

    if (!payload.name || !payload.category) {
      setStoreFeedback('Preencha o nome e a categoria do estabelecimento.', true);
      return;
    }

    try {
      const csrfToken = window.RotaAuth?.getCsrfToken ? await window.RotaAuth.getCsrfToken() : '';
      const res = await fetch('/api/me/establishment', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStoreFeedback(data.detail || 'Erro ao salvar o estabelecimento.', true);
        return;
      }
      populateStoreForm(data.establishment);
      setStoreFeedback(
        targetStatus === 'draft'
          ? 'Rascunho salvo com sucesso.'
          : 'Dados enviados para revisão com sucesso!'
      );
    } catch (err) {
      setStoreFeedback('Falha de comunicação ao salvar o estabelecimento.', true);
    }
  }

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    submitStore('pending');
  });

  draftBtn?.addEventListener('click', () => {
    submitStore('draft');
  });
}

/* NAVEGACAO ENTRE LOGIN E CADASTRO */

$('#showRegister').addEventListener(
    'click',
    showRegister
);

$('#showLogin').addEventListener('click', () => {

    if (busy || redirecting) return;

    registerForm.reset();

    showLogin();

    notify('');
});


/* ENCERRAMENTO DA SESSAO */

$('#logoutAccount').addEventListener('click', () => {

    run(async () => {

        await logout();

        loginForm.reset();
        registerForm.reset();

        clearProfile();

        notify('Sessão encerrada com sucesso.');

        returnToPortal();
    });
});


/* VERIFICACAO DA SESSAO EXISTENTE */

async function initialize() {

    busy = true;

    updateControls();

    try {

        config = await registrationConfig();

        const session = await getSession();

        authEnabled = session.enabled === true;

        if (session.user) {

            showProfile(session.user);

            await loadAccountData();

            await initMerchantStoreSection(session);

        } else {

            showLogin();

            notify(
                authEnabled
                    ? 'Entre para acessar sua conta.'
                    : 'Acesso de contas temporariamente indisponível.'
            );
        }

    } catch {

        config = null;
        authEnabled = false;

        showLogin();

        notify(
            'Serviço de autenticação indisponível.',
            true
        );

    } finally {

        busy = false;

        updateControls();
    }
}

initialize();