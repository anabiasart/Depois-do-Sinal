// Preferência de leitura independente do progresso e dos slots.
const bellmontReading = (() => {
    const storageKey = 'bellmont_reading_large';
    const dialogSelector = '.main .bloom-stage > .dialog';
    let large = false;
    try { large = localStorage.getItem(storageKey) === '1'; } catch { /* sessão sem armazenamento */ }

    function applySize(app) {
        app.classList.toggle('bloom-large-text', large);
        app.querySelector('.bloom-text-size')?.setAttribute('aria-pressed', String(large));
    }

    function focusContent(app = document) {
        const target = app.querySelector(dialogSelector) || app.querySelector('.bloom-shell .main');
        target?.focus({preventScroll: true});
    }

    function setup(app) {
        const main = app.querySelector('.main');
        if (!main) return;
        main.tabIndex = -1;
        const skip = document.createElement('button');
        skip.className = 'bloom-skip-content';
        skip.type = 'button';
        skip.textContent = 'Pular para o conteúdo';
        skip.onclick = () => focusContent();
        app.prepend(skip);

        const settings = document.createElement('button');
        settings.className = 'bloom-text-size';
        settings.type = 'button';
        settings.textContent = 'Texto maior';
        settings.onclick = () => {
            large = !large;
            applySize(app);
            try { localStorage.setItem(storageKey, large ? '1' : '0'); } catch { /* mantém nesta sessão */ }
        };
        app.querySelector('.topStatus12 > [data-act="fullscreen12"]')?.before(settings);
        applySize(app);

        const dialog = app.querySelector(dialogSelector);
        if (!dialog) return;
        dialog.tabIndex = -1;
        dialog.setAttribute('role', 'region');
        dialog.setAttribute('aria-label', 'Diálogo');
        const text = dialog.querySelector('p');
        if (text) {
            text.id = 'bellmont-dialogue-text';
            dialog.setAttribute('aria-describedby', text.id);
        }

        const choiceButtons = [...dialog.querySelectorAll('[data-act="choose"]')];
        choiceButtons.slice(0, 9).forEach((button, i) => {
            button.setAttribute('aria-keyshortcuts', String(i + 1));
            const key = document.createElement('kbd');
            key.setAttribute('aria-hidden', 'true');
            key.textContent = i + 1;
            button.prepend(key);
        });
        const next = dialog.querySelector('[data-act="next"]');
        if (next) next.setAttribute('aria-keyshortcuts', 'Enter Space');
        if (next || choiceButtons.length) {
            const hint = document.createElement('span');
            hint.className = 'bloom-key-hint';
            hint.textContent = next ? 'Enter ou Espaço para avançar' : 'Use os números com o diálogo em foco';
            dialog.querySelector('.bloom-controls')?.prepend(hint);
        }
    }

    document.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
            event.shiftKey || modalType || screen !== 'game' || !state) return;
        if (event.target.closest?.('input,textarea,select,a,summary,[contenteditable]')) return;
        const dialog = document.querySelector(dialogSelector);
        if (!dialog) return;
        if (/^[1-9]$/.test(event.key) && dialog.contains(event.target)) {
            const i = Number(event.key);
            const choice = dialog.querySelector(`[data-act="choose"][aria-keyshortcuts="${i}"]:not(:disabled)`);
            if (!choice) return;
            event.preventDefault();
            choice.click();
        }
        if (![' ', 'Enter'].includes(event.key) || event.target.closest?.('button')) return;
        const next = dialog.querySelector('[data-act="next"]:not(:disabled)');
        if (!next) return;
        event.preventDefault();
        if (typing11) finishTyping11();
        else next.click();
    });

    document.addEventListener('click', event => {
        const action = event.target.closest?.('.bloom-stage .dialog :is([data-act="next"],[data-act="choose"])');
        if (event.detail !== 0 || !action || action.disabled || modalType) return;
        queueMicrotask(() => {
            if (!action.isConnected && screen === 'game' && !modalType) focusContent();
        });
    }, true);

    return { setup };
})();
