// Entrelinhas: a side story that uses the existing calendar, cast and save system.
const entrelinhasScenes = [
    {
        id: 'photograph', who: 'ezra', loc: 'library', mood: 'neutral',
        title: 'A fotografia sem legenda',
        text: 'Encontrei isto dentro de um anuário. A turma está reunida no festival, mas alguém arrancou a legenda. Não sei se foi por acaso.',
        choices: [
            ['Vamos procurar a legenda antes de tirar conclusões.', 'investigate', 1, 'Então começamos pelo arquivo. Prefiro perguntas a certezas inventadas.'],
            ['Talvez alguém tenha motivos para não aparecer.', 'privacy', 1, 'É verdade. Uma fotografia não dá a ninguém o direito de invadir uma vida.'],
            ['Mostre a foto ao conselho. Eles podem reconhecer alguém.', 'share', 0, 'Vou perguntar sem entregar o original. Ainda não sei em quem confiar.']
        ],
        clue: 'Fotografia do antigo festival sem identificação.'
    },
    {
        id: 'schedule', who: 'soren', loc: 'hall', mood: 'neutral',
        title: 'Uma data riscada',
        text: 'O registro oficial diz que o festival terminou normalmente. Mas esta cópia do cronograma tem uma apresentação cancelada e nenhuma justificativa.',
        choices: [
            ['Compare as duas versões comigo.', 'investigate', 1, 'Podemos conferir o que mudou sem acusar ninguém.'],
            ['Não quero transformar isso em exposição pública.', 'privacy', 1, 'Concordo. As pessoas envolvidas merecem ser ouvidas primeiro.'],
            ['O jornal deveria saber que existe uma divergência.', 'share', 0, 'Desde que fique claro que uma divergência não é prova de culpa.']
        ],
        clue: 'Cronograma com uma apresentação cancelada.'
    },
    {
        id: 'rehearsal', who: 'dante', loc: 'music', mood: 'neutral',
        title: 'A música que ficou',
        text: 'Achei uma partitura antiga. Tem uma frase escrita na margem: depois do sinal. O estranho é que conheço essa melodia. Alguém ainda toca isso.',
        choices: [
            ['Vamos descobrir de onde veio a música.', 'investigate', 1, 'Posso tocar um trecho. Talvez alguém reconheça.'],
            ['Guarde a partitura até sabermos de quem é.', 'privacy', 1, 'Tudo bem. Não quero que vire atração de festival.'],
            ['Convide os outros para ouvir.', 'share', 0, 'Posso fazer isso. Mas sem transformar uma suspeita em boato.']
        ],
        clue: 'Partitura com a mesma frase do bilhete.'
    },
    {
        id: 'archive', who: 'raven', loc: 'library', mood: 'neutral',
        title: 'Aquilo que não dizemos',
        text: 'As três pistas apontam para a mesma apresentação. O arquivo não explica por que ela foi cancelada. Quero investigar, mas não quero repetir os erros de quem apagou essa história.',
        choices: [
            ['Vamos procurar os antigos estudantes e ouvir o que têm a dizer.', 'investigate', 1, 'Uma história contada por quem viveu nela. Faz sentido.'],
            ['Prometo preservar a identidade de quem não quiser falar.', 'privacy', 2, 'Obrigada. Era isso que eu precisava ouvir antes de continuar.'],
            ['Vamos reunir o grupo e decidir juntos.', 'share', 1, 'Certo. Mas precisamos combinar o que não será divulgado.']
        ],
        clue: 'O cancelamento permanece sem explicação. Uma nova investigação começa.'
    }
];

function getEntrelinhas(save) {
    if (!save.entrelinhas || typeof save.entrelinhas !== 'object' || Array.isArray(save.entrelinhas)) {
        save.entrelinhas = {};
    }
    const journal = save.entrelinhas;
    if (!journal.answers || typeof journal.answers !== 'object' || Array.isArray(journal.answers)) journal.answers = {};
    for (const scene of entrelinhasScenes) {
        const answer = journal.answers[scene.id];
        if (!answer || !Number.isInteger(answer.choice) || !scene.choices[answer.choice] || !Number.isInteger(answer.day) || answer.day < 1) {
            delete journal.answers[scene.id];
        }
    }
    return journal;
}

function nextEntrelinhasScene(save, day, phase, knows) {
    if ((save.episode || 1) < 5 || phase !== 'Tarde' || !Number.isInteger(day)) return null;
    const journal = getEntrelinhas(save);
    const index = entrelinhasScenes.findIndex(scene => !journal.answers[scene.id]);
    if (index < 0) return null;
    const scene = entrelinhasScenes[index];
    if (!knows(scene.who)) return null;
    if (index > 0 && day <= journal.answers[entrelinhasScenes[index - 1].id].day) return null;
    return scene;
}

function recordEntrelinhasChoice(save, day, phase, sceneId, choice, knows) {
    const scene = nextEntrelinhasScene(save, day, phase, knows);
    if (!scene || scene.id !== sceneId || !Number.isInteger(choice) || !scene.choices[choice]) return false;
    const [text, approach, trust] = scene.choices[choice];
    getEntrelinhas(save).answers[scene.id] = { choice, day };
    save.trust[scene.who] = (save.trust[scene.who] || 0) + trust;
    save.log.push({ who: scene.who, choice: text, aff: 0, trust, chapter42: save.episode });
    const facts = story42(save).facts;
    (facts[scene.who] ||= {}).entrelinhas = approach;
    return true;
}

function entrelinhasRecall(save, scene) {
    const answers = getEntrelinhas(save).answers;
    const previous = entrelinhasScenes[entrelinhasScenes.indexOf(scene) - 1];
    if (!previous || !answers[previous.id]) return '';
    const approach = previous.choices[answers[previous.id].choice][1];
    return {
        investigate: 'Soube que você preferiu conferir as pistas antes de concluir qualquer coisa.',
        privacy: 'Me disseram que você está tentando preservar as pessoas envolvidas. Isso importa.',
        share: 'Ouvi que você quer envolver outras pessoas. Espero que possamos fazer isso com cuidado.'
    }[approach] || '';
}

function showEntrelinhas(sceneId = null) {
    if (!state) return;
    const journal = getEntrelinhas(state);
    const day = roomData11().day;
    const phase = world12().phase;
    const available = nextEntrelinhasScene(state, day, phase, profileKnown);
    modalType = 'entrelinhas';
    const cards = entrelinhasScenes.map((scene, index) => {
        const answer = journal.answers[scene.id];
        if (!answer) return '<article class="entre-clue"><small>FRAGMENTO ' + (index + 1) + '</small><p>Não descoberto.</p></article>';
        return '<article class="entre-clue"><small>FRAGMENTO ' + (index + 1) + '</small><h3>' + esc(scene.title) + '</h3><p>' + esc(scene.clue) + '</p><small>Dia ' + answer.day + '</small></article>';
    }).join('');
    const completed = entrelinhasScenes.every(scene => journal.answers[scene.id]);
    let content = '<p class="entre-note">Disponível a partir do episódio 05, durante a tarde. Conheça os personagens e avance os dias pela agenda.</p>';
    if (completed) content = '<p class="entre-note">Quatro fragmentos reunidos. A verdade ainda depende das pessoas que viveram aquela história.</p>';
    if (available) {
        const recall = entrelinhasRecall(state, available);
        content = '<div class="stage10 entre-stage"><div class="entre-bg">' + bg(available.loc) + '</div><div class="actor10 speaking10" style="--slot:50%"><div class="actorart10">' + sprite(available.who, available.mood) + '</div><span>' + esc(name90(available.who)) + '</span></div></div>' +
            '<div class="entre-talk"><small>ENTRELINHAS / ' + esc(available.title) + '</small>' +
            (recall ? '<p class="entre-recall">' + esc(recall) + '</p>' : '') +
            '<p>' + esc(available.text) + '</p>' +
            available.choices.map((choice, index) => '<button class="choice" data-act="entreChoice" data-id="' + available.id + '" data-i="' + index + '">' + esc(choice[0]) + '</button>').join('') + '</div>';
    } else if (sceneId && journal.answers[sceneId]) {
        const scene = entrelinhasScenes.find(item => item.id === sceneId);
        if (scene) content = '<div class="entre-talk"><small>' + esc(name90(scene.who)) + '</small><p>' + esc(scene.choices[journal.answers[sceneId].choice][3]) + '</p><p class="entre-recall">Fragmento registrado. Volte em outra tarde para continuar.</p></div>';
    }
    showPanel('Entrelinhas · Arquivo', '<div class="entre-panel"><header class="entre-header"><small>BELLMONT / ECOS DO PASSADO</small><h3>Nem toda lembrança foi preservada.</h3><p>Dia ' + day + ' · ' + esc(phase) + '</p></header>' + content + '<h3>Fragmentos da investigação</h3><div class="entre-grid">' + cards + '</div><button class="soft" data-act="calendar12">Voltar à agenda</button></div>');
    document.querySelector('#modal .panel')?.classList.add('entre-modal');
}

// Limpa só a franja clara no limite do recorte original do Dante.
let danteEdgeSerial43 = 0;
function cleanDanteEdge43(actor) {
    if (!actor.matches('svg.bloom-full-body[data-character="dante"]')) return;
    const image = actor.querySelector(':scope > image');
    if (!image || image.hasAttribute('filter')) return;
    const id = 'dante-edge-' + (++danteEdgeSerial43);
    actor.insertAdjacentHTML('afterbegin', `<defs><filter id="${id}" color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="erode" radius="1.5" result="inner"/>
        <feMorphology in="SourceAlpha" operator="erode" radius="5" result="core"/>
        <feColorMatrix in="SourceGraphic" type="matrix" result="dark"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 3 -10 0 3.15"/>
        <feComposite in="inner" in2="dark" operator="in" result="darkEdge"/>
        <feComposite in="core" in2="darkEdge" operator="over" result="cleanMask"/>
        <feGaussianBlur in="cleanMask" stdDeviation=".5" result="edge"/>
        <feComposite in="SourceGraphic" in2="edge" operator="in"/>
    </filter></defs>`);
    image.setAttribute('filter', 'url(#' + id + ')');
}

// Os retratos e as artes de corpo inteiro não têm a mesma distância de câmera.
function frameDialogueActor43(scene) {
    const sprites = scene.querySelectorAll(':scope > .sprite');
    if (sprites.length !== 1) return; // Cenas de grupo mantêm a composição original.
    const actor = sprites[0].querySelector(':scope > svg.anime-sprite');
    const view = actor?.viewBox?.baseVal;
    if (!view || view.width <= 0 || view.height <= 0) return;
    const {x, y, width, height} = view;
    const fullBody = actor.classList.contains('bloom-full-body');
    const ratio = width / height;
    const fraction = fullBody ? .42 : ratio > .87 ? .94 : ratio < .58 ? .54 : .72;
    const crop = Math.round(height * fraction);
    const cropWidth = fullBody ? Math.round(width * .86) : width;
    actor.setAttribute('viewBox', [x + (width - cropWidth) / 2, y, cropWidth, crop].join(' '));
    actor.setAttribute('preserveAspectRatio', 'xMidYMin meet');
    actor.style.setProperty('--scene-portrait-ratio', String(cropWidth / crop));
    // Limite discreto em telas grandes: a arte raster original não vira um zoom embaçado.
    actor.style.setProperty('--scene-portrait-limit', Math.round(cropWidth * 1.14) + 'px');
    cleanDanteEdge43(actor);
    scene.classList.add('bloom-camera-close');
}

// Uma CG de dupla mistura retratos e sprites de corpo inteiro. Use a mesma
// proporção para que as duas figuras pareçam estar no mesmo plano.
function frameMemoryPair43(scene) {
    const pair = [...scene.querySelectorAll(':scope > :is(.duohero,.duoboy) > svg')];
    if (pair.length !== 2 || pair.some(actor => !actor.viewBox.baseVal.width || !actor.viewBox.baseVal.height)) return;
    for (const actor of pair) {
        const {x, y, width, height} = actor.viewBox.baseVal;
        const full = actor.classList.contains('bloom-full-body');
        const portraitHeight = Math.round(height * (full ? .48 : width / height > .9 ? 1 : .90));
        const portraitWidth = Math.round(portraitHeight * .8);
        actor.setAttribute('viewBox', [x + (width - portraitWidth) / 2, y, portraitWidth, portraitHeight].join(' '));
        actor.setAttribute('preserveAspectRatio', 'xMidYMin meet');
        cleanDanteEdge43(actor);
    }
    scene.classList.add('bloom-memory-pair');
}

function renderEntrelinhasIdentity(app) {
    if (!app || !state) return;
    app.classList.add('bloom-shell', 'entrelinhas-edition');
    app.dataset.entrePhase = world12().phase;
    const rail = app.querySelector('.rail12');
    const nav = rail?.querySelector('.nav');
    const main = app.querySelector('.main');
    if (!nav || !main) return;

    const group = nav.querySelector('.bell-nav-group');
    if (group) group.insertAdjacentHTML('beforeend', '<button data-act="entreArchive"><svg class="bell-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 6h16v4H4z M5 10h14v11H5z M9 14h6"/></svg><span>Arquivo</span></button>');
    nav.querySelector('[data-act="sound"]')?.remove();
    const more = nav.querySelector('.bell-nav-more');
    if (more) more.open = bellMore43;

    const quick = document.createElement('nav');
    quick.className = 'bloom-mobile-nav';
    quick.setAttribute('aria-label', 'Navegação rápida');
    for (const act of ['calendar12', 'wardrobe', 'journal']) {
        const original = nav.querySelector('[data-act="' + act + '"]');
        if (!original) continue;
        const button = original.cloneNode(true);
        button.title = bellNav43[act][0];
        quick.append(button);
    }
    const menu = document.createElement('button');
    menu.type = 'button';
    menu.dataset.act = 'bloomMenu';
    menu.setAttribute('aria-expanded', 'false');
    menu.innerHTML = '<svg class="bell-nav-icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Menu</span>';
    quick.append(menu);
    const phone = nav.querySelector('[data-act="phone"]');
    if (phone) {
        const shortcut = phone.cloneNode(true);
        shortcut.title = 'BellPhone';
        quick.append(shortcut);
    }
    app.querySelector(':scope > .layout')?.before(quick);

    const endingArt = main.querySelector(':scope > .ending > .scene');
    if (endingArt?.classList.contains('duo5')) frameMemoryPair43(endingArt);
    else if (endingArt) frameDialogueActor43(endingArt);
    const scene = main.querySelector(':scope > .scene');
    const dialog = main.querySelector(':scope > .dialog');
    if (!scene || !dialog) return;
    const frame = document.createElement('section');
    frame.className = 'bloom-stage';
    scene.before(frame);
    frame.append(scene, dialog);
    // Keep background composition independent from the dialogue camera.
    scene.dataset.bloomLocation = state.loc || '';
    scene.dataset.bloomLight = world12().phase || 'day';
    frameDialogueActor43(scene);
    const controls = document.createElement('div');
    controls.className = 'bloom-controls';
    const next = dialog.querySelector('.nextrow');
    if (next) controls.append(next);
    controls.insertAdjacentHTML('beforeend', '<button class="soft" data-act="history12">Histórico</button>');
    dialog.append(controls);
}

document.addEventListener('click', event => {
    const button = event.target.closest('[data-act]');
    if (!button || button.disabled || !state) return;
    if (button.dataset.act === 'bloomMenu') {
        const app = document.querySelector('.bloom-shell');
        const open = app?.classList.toggle('bloom-menu-open');
        button.setAttribute('aria-expanded', String(Boolean(open)));
        return;
    }
    const app = document.querySelector('.bloom-shell.bloom-menu-open');
    if (app && button.closest('.rail12')) {
        app.classList.remove('bloom-menu-open');
        app.querySelector('[data-act="bloomMenu"]')?.setAttribute('aria-expanded', 'false');
    }
    if (button.dataset.act === 'entreArchive') showEntrelinhas();
    if (button.dataset.act === 'entreChoice') {
        const day = roomData11().day;
        const sceneId = button.dataset.id;
        if (!recordEntrelinhasChoice(state, day, world12().phase, sceneId, Number(button.dataset.i), profileKnown)) return;
        persist();
        render();
        showEntrelinhas(sceneId);
    }
});
