// Direção de cena. Opera somente no DOM; não altera a história nem o progresso.
const bellmontScene = (() => {
    const profiles = {
        dante: { duet: .39, top: .011 },
        soren: { duet: .45 }
    };
    const indoor = new Set(['bedroom', 'hall', 'music', 'library', 'gym', 'cafe']);
    let filterSerial = 0;

    function lighting(place, phase) {
        if (['noite', 'night'].includes(String(phase).toLowerCase())) return 'night';
        if (['music', 'bedroom', 'library', 'cafe'].includes(place)) return 'warm';
        return indoor.has(place) ? 'neutral' : 'day';
    }

    function portraitPlan({x, y, width, height}, {duet = false, fullBody = false, character = ''} = {}) {
        if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return null;
        const ratio = width / height;
        const fraction = duet
            ? fullBody ? profiles[character]?.duet ?? .46 : ratio > .90 ? 1 : .9
            : fullBody ? .42 : ratio > .87 ? .94 : ratio < .58 ? .54 : .72;
        const croppedHeight = Math.round(height * fraction);
        const croppedWidth = duet ? Math.round(croppedHeight * .8) : fullBody ? Math.round(width * .86) : width;
        const top = duet && fullBody ? Math.round(height * (profiles[character]?.top ?? 0)) : 0;
        return { x: x + (width - croppedWidth) / 2, y: y + top, width: croppedWidth, height: croppedHeight };
    }

    function cleanDanteEdge(actor) {
        if (!actor.matches('svg.bloom-full-body[data-character="dante"]')) return;
        const image = actor.querySelector(':scope > image');
        if (!image || image.hasAttribute('filter')) return;
        const id = 'dante-edge-' + (++filterSerial);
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
        image.setAttribute('filter', `url(#${id})`);
    }

    function framePortrait(actor, plan) {
        actor.setAttribute('viewBox', [plan.x, plan.y, plan.width, plan.height].join(' '));
        actor.setAttribute('preserveAspectRatio', 'xMidYMin meet');
        cleanDanteEdge(actor);
    }

    function frame(scene, context) {
        if (!scene || scene.dataset.sceneComposed) return;
        const place = scene.dataset.scenePlace || context.place;
        // Para retratos de memória, a luz da cena não muda com o relógio do jogador.
        const duet = scene.classList.contains('duo5');
        scene.dataset.bloomLight = lighting(place, duet ? '' : context.phase);
        scene.dataset.sceneComposed = 'true';
        const holders = [...scene.querySelectorAll(duet ? ':scope > :is(.duohero,.duoboy)' : ':scope > .sprite')];
        if (holders.length !== (duet ? 2 : 1)) return;
        const portraits = holders.map(holder => holder.querySelector(':scope > svg.anime-sprite'));
        const plans = portraits.map(actor => {
            const view = actor?.viewBox?.baseVal;
            return view && portraitPlan(view, {
                duet,
                fullBody: actor.classList.contains('bloom-full-body'),
                character: actor.dataset.character
            });
        });
        if (plans.some(plan => !plan)) return;
        portraits.forEach((actor, i) => framePortrait(actor, plans[i]));

        if (duet) {
            scene.classList.add('bloom-memory-pair');
            const label = scene.querySelector(':scope > .duolabel');
            if (label) {
                label.className = 'bloom-memory-caption';
                scene.after(label);
            }
        } else {
            const [actor] = portraits, [plan] = plans;
            actor.style.setProperty('--scene-portrait-ratio', String(plan.width / plan.height));
            actor.style.setProperty('--scene-portrait-limit', Math.round(plan.width * 1.14) + 'px');
            scene.classList.add('bloom-camera-close');
        }
    }

    function compose(app, context) {
        const main = app.querySelector('.main');
        if (!main) return;
        frame(main.querySelector(':scope > .ending > .scene'), context);
        const scene = main.querySelector(':scope > .scene');
        const dialog = main.querySelector(':scope > .dialog');
        if (!scene || !dialog) return;

        const stage = document.createElement('section');
        stage.className = 'bloom-stage';
        scene.before(stage);
        stage.append(scene, dialog);
        frame(scene, context);

        const controls = document.createElement('div');
        controls.className = 'bloom-controls';
        const next = dialog.querySelector('.nextrow');
        if (next) controls.append(next);
        controls.insertAdjacentHTML('beforeend', '<button class="soft" data-act="history12">Histórico</button>');
        dialog.append(controls);
    }

    return { compose, lighting, portraitPlan };
})();
