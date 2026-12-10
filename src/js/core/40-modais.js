// Controle central de janelas. O conteúdo continua compatível com os sistemas antigos.
let modalOpener = null;

function samePanelControl40(root, previous) {
    if (!root || !previous) return null;
    if (previous.id) {
        const replacement = document.getElementById(previous.id);
        if (root.contains(replacement) && !replacement.disabled && replacement.getClientRects().length) return replacement;
    }
    if (!previous.dataset?.act) return null;
    return [...root.querySelectorAll('[data-act]')].find(el =>
        !el.disabled && el.getClientRects().length &&
        ['act','id','i','j','key'].every(key => el.dataset[key] === previous.dataset[key])) || null;
}

function showPanel(title, content) {
    const root = document.getElementById('modal');
    const previous = root.querySelector('.panel');
    const isPhone = modalType === 'phone';
    if (isPhone && previous?.classList.contains('phone-lowering40')) return;
    const raisePhone = isPhone && previous?.dataset.kind !== 'phone';
    const page = [modalType, title, modalType === 'phone' ? app90 + ':' + chat90 : ''].join('|');
    const same = previous?.dataset.page === page;
    const active = previous?.contains(document.activeElement) ? document.activeElement : null;
    const scroll = same ? previous.scrollTop : 0;
    const contentScroll = same ? previous.querySelector('.bpcontent')?.scrollTop || 0 : 0;
    const oldNav = modalType === 'phone' ? previous?.querySelector('.bpnav') : null;
    const navScroll = oldNav?.scrollLeft || 0;
    const navTop = oldNav?.scrollTop || 0;
    if (!previous) modalOpener = document.activeElement;

    root.innerHTML = `<div class="overlay${isPhone ? ' phone-overlay40' : ''}"><section class="panel" role="dialog"
        aria-modal="true" aria-labelledby="modalTitle" tabindex="-1">
        <header class="panelhead">
            <button type="button" class="modal-back" aria-label="Voltar">‹ <span>Voltar</span></button>
            <h2 id="modalTitle">${esc(title)}</h2>
            <button type="button" class="close" data-act="close" aria-label="Fechar janela">Fechar <span aria-hidden="true">×</span></button>
        </header>${content}</section></div>`;

    const panel = root.querySelector('.panel');
    panel.dataset.page = page;
    panel.dataset.kind = modalType || '';
    panel.querySelector('.modal-back').onclick = () => backModal(title);
    if (isPhone) {
        if (raisePhone) panel.classList.add('phone-raising40');
        panel.querySelector('.close').onclick = e => { e.stopPropagation(); lowerPhone40(panel); };
        panel.addEventListener('animationend', e => {
            if (e.target === panel && e.animationName === 'bellphone-raise40') panel.classList.remove('phone-raising40');
        });
    }
    (same && samePanelControl40(panel, active) || panel).focus({preventScroll: true});
    if (same || oldNav) requestAnimationFrame(() => {
        if (!panel.isConnected) return;
        if (same) {
            panel.scrollTop = scroll;
            const content = panel.querySelector('.bpcontent');
            if (content) content.scrollTop = contentScroll;
        }
        const nav = panel.querySelector('.bpnav');
        if (nav) {
            nav.scrollLeft = navScroll;
            nav.scrollTop = navTop;
        }
    });
}

function lowerPhone40(panel = document.querySelector('#modal [data-kind="phone"]')) {
    if (!panel || matchMedia('(prefers-reduced-motion: reduce)').matches) return close();
    if (panel.classList.contains('phone-lowering40')) return;
    panel.classList.remove('phone-raising40');
    panel.classList.add('phone-lowering40');
    panel.parentElement.classList.add('phone-putting-away40');
    const finish = () => {
        if (panel.isConnected && modalType === 'phone') close();
    };
    panel.addEventListener('animationend', e => {
        if (e.target === panel && e.animationName === 'bellphone-lower40') finish();
    });
    setTimeout(finish, 230);
}

document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || modalType !== 'phone' ||
        document.querySelector('#modal dialog[open]')) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    lowerPhone40();
}, true);

function backModal(title) {
    if (modalType === 'entrelinhas') return calendar12();
    if (modalType === 'profile') return modal('cast');
    if (modalType === 'phone') {
        if (title === 'Foto recebida') return phone7();
        if (app90 === 'feed' && storyOpen13) {
            storyOpen13 = null;
            return phone7();
        }
        if (app90 === 'messages' && filter90 === 'archive') {
            filter90 = 'all'; chat90 = null;
            return phone7();
        }
        if (app90 === 'messages' && chat90 !== null) {
            chat90 = null;
            return phone7();
        }
        if (app90 !== 'messages') {
            app90 = ['contacts','invites','photos','agenda','settings','case'].includes(app90) ? 'home' : 'messages';
            return phone7();
        }
        return lowerPhone40();
    }
    if (modalType === 'cg10') return title === 'Galeria · Momentos da cidade' ? cityPanel10() : gallery10();
    if (modalType === 'city10' && title !== 'Cidade de Bellmont') return cityPanel10();
    if (modalType === 'room11' && ['Decoração do quarto', 'Caixa de lembranças'].includes(title)) return roomPanel11();
    close();
}

// Foco de teclado: impede que Tab navegue para trás da janela.
document.addEventListener('keydown', e => {
    const panel = document.querySelector('#modal .panel');
    // O dialog nativo da fotografia já controla Tab e devolve o foco ao fechar.
    if (!panel || e.key !== 'Tab' || panel.querySelector('dialog[open]')) return;
    const items = [...panel.querySelectorAll('button:not([disabled]), input:not([disabled]), select, textarea, a[href], summary, [tabindex="0"]')]
        .filter(el => el.getClientRects().length && !el.closest('[hidden]'));
    if (!items.length) { e.preventDefault(); panel.focus(); return; }
    const first = items[0], last = items.at(-1), active = document.activeElement;
    if (!panel.contains(active) || active === panel || (e.shiftKey ? active === first : active === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
    }
});
