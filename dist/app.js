const initial = [
    {
        id: 1,
        name: 'Praia de Itaúna',
        category: 'Praias',
        district: 'Itaúna',
        description: 'Uma experiência de mar, areia e paisagem para explorar na região de Itaúna.',
        address: 'Itaúna, Saquarema — RJ',
        status: 'published'
    },
    {
        id: 2,
        name: 'Igreja de Nossa Senhora de Nazareth',
        category: 'Atrativos',
        district: 'Centro',
        description: 'Um ponto de interesse para conhecer a paisagem e a identidade cultural da cidade.',
        address: 'Centro, Saquarema — RJ',
        status: 'published'
    },
    {
        id: 3,
        name: 'Sabores da Vila',
        category: 'Gastronomia',
        district: 'Centro',
        description: 'Estabelecimento fictício para demonstrar a descoberta de gastronomia local.',
        address: 'Endereço demonstrativo — Centro',
        status: 'published'
    },
    {
        id: 4,
        name: 'Praia de Jaconé',
        category: 'Praias',
        district: 'Jaconé',
        description: 'Explore outra paisagem do litoral de Saquarema e descubra novos caminhos.',
        address: 'Jaconé, Saquarema — RJ',
        status: 'published'
    },
    {
        id: 5,
        name: 'Refúgio do Sol',
        category: 'Hospedagem',
        district: 'Itaúna',
        description: 'Hospedagem fictícia para visualizar como as opções de estadia serão apresentadas.',
        address: 'Endereço demonstrativo — Itaúna',
        status: 'published'
    },
    {
        id: 6,
        name: 'Encontro de cultura & sabores',
        category: 'Eventos',
        district: 'Bacaxá',
        description: 'Evento fictício de cultura e gastronomia. Data e programação ainda não definidas.',
        address: 'Local demonstrativo — Bacaxá',
        status: 'published'
    }
];

const $ = s => document.querySelector(s);
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

let items = initial.map(x => ({ ...x }));
let category = 'Todos';
let api = false;

const classes = {
    Praias: 'beach',
    Atrativos: 'attraction',
    Gastronomia: 'food',
    Hospedagem: 'stay',
    Eventos: 'event'
};

const MERCHANT_CATEGORY_MAP = {
    restaurant: 'Gastronomia',
    lodging: 'Hospedagem',
    attraction: 'Atrativos',
    service: 'Atrativos'
};

function toast(t) {
    $('#toast').textContent = t;
    $('#toast').style.display = 'block';
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => {
        $('#toast').style.display = 'none';
    }, 3500);
}

function artwork(x) {
    if (x.id === 5) {
        return `<div class="art stay-cover"><img src="assets/stays/castelhana.webp" alt="Castelhana Praia em Saquarema"><span class="pill">Hospedagem</span><span class="art-label">CASTELHANA PRAIA · ITAÚNA</span></div>`;
    }
    if (x.id === 3) {
        return `<div class="art food-cover"><img src="assets/food/garota.webp" alt="Restaurante Garota de Itaúna e vista para o mar"><span class="pill">Gastronomia</span><span class="art-label">GAROTA DE ITAÚNA · SAQUAREMA</span></div>`;
    }
    if (x.id === 2) {
        return `<div class="art religious-cover"><img src="assets/religious/nazareth.webp" alt="Fachada da Igreja de Nossa Senhora de Nazareth"><span class="pill">Turismo Religioso</span><span class="art-label">FÉ · HISTÓRIA · SAQUAREMA</span></div>`;
    }
    if (x.id === 6) {
        return `<div class="art city-events-cover"><img src="assets/events/event-0.webp" alt="Mundial de Surfe WSL em Saquarema"><span class="pill">Eventos</span><span class="art-label">WSL · SAQUAREMA</span></div>`;
    }
    if (x.id === 4) {
        return `<div class="art surf-cover"><img src="assets/surf/surf-cover.webp" alt="Surfista em manobra aérea em Itaúna"><span class="pill">Surfe</span><span class="art-label">ÁREA DO SURFISTA</span></div>`;
    }
    if (x.id === 1) {
        return `<div class="art beaches-cover"><img src="assets/beaches/itauna.webp" alt="Praia de Itaúna, Saquarema"><span class="pill">Praias</span><span class="art-label">ITAÚNA · SAQUAREMA</span></div>`;
    }
    return `<div class="art ${classes[x.category] || 'beach'}"><span class="pill">${escapeHTML(x.category)}</span><span class="art-label">ILUSTRAÇÃO · ${escapeHTML(x.district.toUpperCase())}</span></div>`;
}

function render() {
    const q = $('#search').value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let rows = items
        .map(x => (
            x.id === 4
                ? { ...x, name: 'Área do Surfista', category: 'Surfe', district: 'Litoral', description: 'Fotos e previsões de ondas, vento, maré e tempo para planejar sua sessão.' }
                : x.id === 6
                    ? { ...x, name: 'Eventos em Saquarema', category: 'Eventos', district: 'Toda a cidade', description: 'Esporte, música, cultura e celebrações: descubra os principais eventos de Saquarema.' }
                    : x.id === 2
                        ? { ...x, name: 'Turismo Religioso', category: 'Atrativos', district: 'Toda a cidade', description: 'Conheça igrejas, capelas e a gruta que fazem parte da história e da devoção de Saquarema.' }
                        : x.id === 3
                            ? { ...x, name: 'Gastronomia em Saquarema', category: 'Gastronomia', district: 'Toda a cidade', description: 'Sabores da praia ao interior: conheça oito restaurantes e explore a gastronomia de Saquarema.' }
                            : x.id === 5
                                ? { ...x, name: 'Onde ficar em Saquarema', category: 'Hospedagem', district: 'Toda a cidade', description: 'Oito hospedagens para descobrir seu próximo descanso, da Vila a novos cantos do litoral.' }
                                : x
        ))
        .filter(x => (
            x.status === 'published' &&
            (category === 'Todos' || x.category === category) &&
            (!$('#district').value || x.district === $('#district').value) &&
            [
                x.name,
                x.description,
                x.category,
                window.rotaPreferences?.language === 'en'
                    ? window.rotaPreferences.translate([x.name, x.description, x.category].join(' '))
                    : ''
            ]
                .join(' ')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .includes(q)
        ));

    if ($('#sort').value === 'name') {
        rows.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    }
    rows.sort((a, b) => Number(a.id === 4) - Number(b.id === 4));

    $('#filters').innerHTML = ['Todos', 'Praias', 'Atrativos', 'Gastronomia', 'Hospedagem', 'Eventos', 'Surfe']
        .map(c => `<button class="filter ${category === c ? 'active' : ''}" data-cat="${c}" aria-pressed="${category === c}">${c}</button>`)
        .join('');

    $('#count').textContent = `${rows.length} descobertas para explorar`;
    $('#empty').hidden = !rows.length;
    $('#cards').innerHTML = rows
        .map(x => `<article class="card" tabindex="0" role="button" aria-label="Conhecer ${escapeHTML(x.id === 1 ? 'Praias de Saquarema' : x.name)}" data-id="${escapeHTML(x.id)}">${artwork(x)}<div class="card-body"><div class="meta">${escapeHTML(x.district)} · Saquarema</div><h3>${escapeHTML(x.id === 1 ? 'Praias de Saquarema' : x.name)}</h3><p>${escapeHTML(x.id === 1 ? 'De Itaúna a novos horizontes: conheça as praias de Saquarema e escolha sua próxima parada.' : x.description)}</p><div class="card-bottom"><span>${x.id === 1 ? 'Explorar praias' : x.id === 4 ? 'Consultar condições' : x.id === 6 ? 'Explorar eventos' : x.id === 2 ? 'Explorar locais' : x.id === 3 ? 'Explorar sabores' : x.id === 5 ? 'Explorar hospedagens' : 'Conhecer este lugar'}</span><span>↗</span></div></div></article>`)
        .join('');
}

function detail(id) {
    if (id === 5) { openStays(); return; }
    if (id === 3) { openFood(); return; }
    if (id === 2) { openReligious(); return; }
    if (id === 6) { openCityEvents(); return; }
    if (id === 4) { openSurf(); return; }
    if (id === 1) { openBeaches(); return; }

    const x = items.find(item => String(item.id) === String(id));
    if (!x) return;

    const isMerchant = x.source === 'merchant';
    const fictional = !isMerchant && (['Gastronomia', 'Hospedagem', 'Eventos'].includes(x.category) || Number(x.id) > 6);
    const extraInfo = [
        x.address ? `<p>${escapeHTML(x.address)}</p>` : '',
        x.phone ? `<p><strong>Telefone / WhatsApp:</strong> ${escapeHTML(x.phone)}</p>` : '',
        x.opening_hours ? `<p><strong>Horário de funcionamento:</strong> ${escapeHTML(x.opening_hours)}</p>` : ''
    ].join('');

    $('#detailContent').innerHTML = `${artwork(x)}<p class="meta">${escapeHTML(x.category)} · ${escapeHTML(x.district)}</p><h2>${escapeHTML(x.name)}</h2><p>${escapeHTML(x.description)}</p><h3>Localização e informações</h3>${extraInfo || '<p>Saquarema — RJ</p>'}${fictional ? '<div class="notice">Conteúdo demonstrativo. Não há reservas, programação confirmada ou estabelecimento real associado a este registro.</div>' : '<div class="notice">Confirme condições e informações locais antes de uma visita.</div>'}<div class="actions"><a class="primary" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((x.address || x.name) + ' Saquarema RJ')}" target="_blank" rel="noopener">Abrir no Google Maps ↗</a><button class="outline" id="detailBack">Voltar a explorar</button></div>`;
    $('#detail').showModal();
    $('#detailBack').onclick = () => $('#detail').close();
}

function adminRender() {
    $('#adminList').innerHTML = items
        .map(x => `<div class="admin-row"><div><b>${escapeHTML(x.name)}</b><br>${escapeHTML(x.category)} · ${x.status === 'published' ? 'Publicado' : 'Pendente'}</div><div><button class="outline" data-edit="${escapeHTML(x.id)}">Editar</button><button class="outline" data-toggle="${escapeHTML(x.id)}">${x.status === 'published' ? 'Despublicar' : 'Publicar'}</button><button class="outline" data-delete="${escapeHTML(x.id)}">Excluir</button></div></div>`)
        .join('');
}

function normalizeMerchantEstablishment(est, index) {
    const mappedCategory = MERCHANT_CATEGORY_MAP[est.category] || est.category || 'Atrativos';
    const baseId = est.id ?? `merchant-${index + 1}`;
    const normalizedId = typeof baseId === 'number' ? baseId : `est-${baseId}`;

    return {
        id: normalizedId,
        name: est.name || '',
        category: mappedCategory,
        district: est.district || est.neighborhood || 'Saquarema',
        description: est.description || '',
        address: est.address || 'Saquarema — RJ',
        phone: est.phone || '',
        opening_hours: est.opening_hours || '',
        status: est.status || 'published',
        source: 'merchant'
    };
}

async function fetchApprovedEstablishments() {
    try {
        const res = await fetch('/api/establishments', {
            headers: { Accept: 'application/json' }
        });
        if (!res.ok) return [];

        const data = await res.json();
        const list = Array.isArray(data)
            ? data
            : (data.establishments || data.items || []);

        return list
            .filter(est => !est.status || est.status === 'approved' || est.status === 'published')
            .map((est, idx) => normalizeMerchantEstablishment(est, idx));
    } catch {
        return [];
    }
}

async function mergeApprovedEstablishments() {
    const approvedStores = await fetchApprovedEstablishments();
    if (!approvedStores.length) return;

    const existingKeys = new Set(
        items.map(item => `${item.source || 'guide'}:${String(item.id)}`)
    );

    const newStores = approvedStores.filter(
        store => !existingKeys.has(`merchant:${String(store.id)}`)
    );

    if (newStores.length) {
        items = [...items, ...newStores];
    }
}

async function persist() {
    if (!api) {
        try {
            localStorage.setItem('rota-demo-v1', JSON.stringify(items));
        } catch {
            toast('Não foi possível salvar neste navegador.');
        }
    }
    await mergeApprovedEstablishments();
    render();
    adminRender();
}

async function mutate(id, method, data) {
    if (!api) {
        throw Error('Gestão indisponível: conecte o FastAPI e entre com uma conta autorizada.');
    }
    const r = await window.rotaAuth.apiFetch('/api/contents' + (id ? '/' + id : ''), {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'DELETE' ? undefined : JSON.stringify(data)
    });
    if (!r.ok) {
        throw Error(r.status === 401 ? 'Chave de gestão inválida.' : 'Não foi possível salvar o conteúdo.');
    }
    items = await (await window.rotaAuth.apiFetch('/api/contents?include_pending=true')).json();
    await mergeApprovedEstablishments();
}

$('#filters').onclick = e => {
    if (e.target.dataset.cat) {
        category = e.target.dataset.cat;
        render();
    }
};

['search', 'district', 'sort'].forEach(id => {
    $('#' + id).addEventListener(id === 'search' ? 'input' : 'change', render);
});

$('#searchButton').onclick = render;

$('#reset').onclick = () => {
    category = 'Todos';
    $('#search').value = '';
    $('#district').value = '';
    render();
};

$('#cards').onclick = e => {
    const c = e.target.closest('[data-id]');
    if (c) detail(c.dataset.id);
};

$('#cards').onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
        const c = e.target.closest('[data-id]');
        if (c) {
            e.preventDefault();
            detail(c.dataset.id);
        }
    }
};

document.querySelectorAll('.close').forEach(b => {
    b.onclick = () => b.closest('dialog').close();
});

$('#manage').onclick = async () => {
    try {
        if (!window.rotaAuth) {
            throw Error('Autenticação indisponível.');
        }
        const response = await window.rotaAuth.apiFetch('/api/contents?include_pending=true');
        items = await response.json();
        api = true;
        await mergeApprovedEstablishments();
        adminRender();
        $('#admin').showModal();
    } catch (error) {
        toast(error.message);
    }
};

$('#cancelEdit').onclick = () => {
    $('#contentForm').reset();
    $('#contentForm').elements.id.value = '';
    $('#formTitle').textContent = 'Adicionar conteúdo';
};

$('#adminList').onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    try {
        if (b.dataset.edit) {
            const x = items.find(item => String(item.id) === String(b.dataset.edit));
            if (!x) return;
            for (const k of ['id', 'name', 'category', 'district', 'description', 'address', 'status']) {
                $('#contentForm').elements[k].value = x[k] ?? '';
            }
            $('#formTitle').textContent = 'Editar conteúdo';
            $('#contentForm').scrollIntoView({ behavior: 'smooth' });
        }
        if (b.dataset.toggle) {
            const x = items.find(item => String(item.id) === String(b.dataset.toggle));
            if (!x) return;
            await mutate(x.id, 'PUT', {
                ...x,
                status: x.status === 'published' ? 'pending' : 'published'
            });
            toast('Status atualizado.');
        }
        if (b.dataset.delete && confirm('Excluir este conteúdo?')) {
            await mutate(b.dataset.delete, 'DELETE');
            toast('Conteúdo excluído.');
        }
    } catch (err) {
        toast(err.message);
    }
};

$('#contentForm').onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const id = Number(data.id);
    delete data.id;
    try {
        await mutate(id, id ? 'PUT' : 'POST', data);
        e.target.reset();
        e.target.elements.id.value = '';
        $('#formTitle').textContent = 'Adicionar conteúdo';
        toast('Conteúdo salvo.');
    } catch (err) {
        toast(err.message);
    }
};

async function init() {
    try {
        const r = await fetch('/api/contents');
        if (r.ok) {
            items = await r.json();
            api = true;
            $('#admin .notice').textContent = 'Backend FastAPI conectado. Gestão exige conta autorizada; dados persistem no banco configurado.';
        }
    } catch {}

    if (!api) {
        try {
            const saved = JSON.parse(localStorage.getItem('rota-demo-v1'));
            if (Array.isArray(saved) && saved.every(x => typeof x.name === 'string' && typeof x.description === 'string')) {
                items = saved;
            }
        } catch {}
    }

    await mergeApprovedEstablishments();
    render();
}

init();