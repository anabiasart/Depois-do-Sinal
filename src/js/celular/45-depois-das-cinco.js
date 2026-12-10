// Caso opcional: não altera capítulo, afinidade ou o histórico das conversas.
const afterFiveClues47 = [
    {id:'clock',label:'Relógio',x:22,y:27,text:'Marca 17h10. A foto foi tirada depois das cinco; isso não diz se a porta abriu.'},
    {id:'glass',label:'Vidro da porta',x:63,y:46,text:'A luz tem dois riscos claros, um deles mais fraco e deslocado. Parece o mesmo desenho refletido no vidro.'},
    {id:'note',label:'Aviso da porta',x:57,y:76,text:'O aviso diz que a sala fecha às 17h. No rodapé: “A luz do corredor fica acesa até a ronda.”'}
];
const afterFiveEndings47 = {
    group: {
        label:'Manda as duas fotos no grupo. Sem citar ninguém.',
        reply:'pronto. mandei lado a lado. deu pra entender sem transformar quem mandou a primeira num espetáculo'
    },
    private: {
        label:'Responde só pra quem te mandou a foto.',
        reply:'falei com ela no privado. disse que vai corrigir antes que alguém invente mais coisa. valeu por não fazer alarde'
    }
};

function afterFiveData47() {
    const phone=data90();
    let d=phone.afterFive47;
    if(!d||typeof d!=='object'||Array.isArray(d))d=phone.afterFive47={};
    if(!Array.isArray(d.clues))d.clues=[];
    d.clues=[...new Set(d.clues.filter(id=>afterFiveClues47.some(c=>c.id===id)))];
    return d;
}

function afterFiveCard47() {
    const d=afterFiveData47();
    return `<button type="button" class="after-five-card" data-act="bp90app" data-id="case">
        <span class="after-five-kicker">${d.ending?'CASO ENCERRADO':'CASO OPCIONAL'}</span>
        <b>Depois das Cinco</b><span>Uma foto. Três detalhes. Uma história que não fecha.</span>
        <span class="after-five-card-link">${d.ending?'Rever caso':d.clues.length?'Continuar caso':'Abrir caso'} <span aria-hidden="true">↗</span></span>
    </button>`;
}

function afterFivePhoto47(off) {
    return `<svg class="after-five-photo-art" viewBox="0 0 360 236" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
        <linearGradient id="af47-wall" x2="1" y2="1"><stop stop-color="#81677b"/><stop offset="1" stop-color="#392f47"/></linearGradient>
        <linearGradient id="af47-glass" x2=".85" y2="1"><stop stop-color="#283142"/><stop offset="1" stop-color="#141b2b"/></linearGradient>
        <linearGradient id="af47-door" x2=".55" y2="1"><stop stop-color="#72506a"/><stop offset="1" stop-color="#422b4a"/></linearGradient>
        <radialGradient id="af47-glow"><stop stop-color="#ffdc9b" stop-opacity=".52"/><stop offset="1" stop-color="#ffcc8b" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="360" height="236" fill="url(#af47-wall)"/>
    <path d="M0 188h360v48H0Z" fill="#2d233b"/>
    <path d="M0 202h360M30 236l40-48m43 48 15-48m115 48-11-48m96 48-45-48" fill="none" stroke="#97809e" opacity=".22"/>
    <path d="M15 0v192m7-160h100m-100 105h100" fill="none" stroke="#dac2c9" opacity=".24"/>
    <rect x="117" y="9" width="183" height="204" rx="3" fill="#281e34" stroke="#ad8396" stroke-width="2"/>
    <rect x="124" y="16" width="169" height="193" rx="2" fill="url(#af47-door)"/>
    <rect x="148" y="32" width="120" height="112" rx="5" fill="url(#af47-glass)" stroke="#ab859a" stroke-width="3"/>
    <path d="m152 122 112-69m-112 84 112-69" stroke="#b6b3d5" stroke-opacity=".13" stroke-width="2"/>
    <path d="M126 188h165" stroke="#92718c" opacity=".42"/>
    <circle cx="280" cy="153" r="6" fill="#c89479"/><rect x="270" y="152" width="14" height="4" rx="2" fill="#f5cda3"/>
    <circle cx="78" cy="65" r="27" fill="#2c2134" stroke="#a4859c" stroke-width="3"/>
    <circle cx="78" cy="65" r="22" fill="#f1dfd8"/>
    <path d="M78 49v3m0 26v3m-16-16h3m26 0h3m-16 0 11-7m-11 7 5 8" fill="none" stroke="#463147" stroke-width="2" stroke-linecap="round"/>
    <g transform="translate(161 153) rotate(-4)">
        <rect width="85" height="42" rx="2" fill="#ddd0bf"/>
        <path d="M28 0h28" stroke="#aaa18c" stroke-width="4"/>
        <text x="42" y="16" text-anchor="middle" fill="#47344a" font-family="system-ui" font-weight="700" font-size="8">SALA DE MÚSICA</text>
        <text x="42" y="32" text-anchor="middle" fill="#675265" font-family="system-ui" font-size="7">FECHA ÀS 17H</text>
    </g>
    ${off?'':`<ellipse cx="227" cy="99" rx="52" ry="36" fill="url(#af47-glow)"/><path d="M193 91l37-18m-30 26 37-18" stroke="#fbd89a" stroke-width="5" stroke-linecap="round"/><path d="M198 94l37-18m-30 26 37-18" stroke="#ffe4ad" stroke-width="2" opacity=".38" stroke-linecap="round"/>`}
    <path d="M6 22V6h16m316 0h16v16M6 214v16h16m316 0h16v-16" fill="none" stroke="#fff7df" stroke-opacity=".55" stroke-width="1.6"/>
    </svg>`;
}

function afterFivePanel47() {
    const d=afterFiveData47(), examined=d.clues.length, clue=afterFiveClues47.find(c=>c.id===d.selected);
    const finished=Object.hasOwn(afterFiveEndings47,d.ending)?afterFiveEndings47[d.ending]:null;
    const lightsOff=!!d.tested&&d.lampOff!==false;
    let content=`<div class="after-five-chat">
        <strong>Mabel</strong>
        <p>olha o que mandaram no grupo. tão jurando que alguém entrou na sala de música depois das cinco.</p>
        <p>eu só tô vendo uma luz no vidro. dá um zoom aí antes que eu passe vergonha kkk</p>
    </div>
    <section class="after-five-evidence" aria-labelledby="after-five-photo-title">
        <div class="after-five-sectionhead"><h4 id="after-five-photo-title" tabindex="-1">Foto do corredor</h4><span>${examined}/3 detalhes</span></div>
        ${d.tested?`        <div class="after-five-actions">
            <button type="button" class="bpbutton" data-act="af47photo" data-id="original" aria-pressed="${!lightsOff}">Foto original</button>
            <button type="button" class="bpbutton" data-act="af47photo" data-id="apagada" aria-pressed="${lightsOff}">Corredor apagado</button>
        </div>
`:''}
        <div class="after-five-photo">
            ${afterFivePhoto47(lightsOff)}
            ${afterFiveClues47.map((c,i)=>`<button type="button" class="after-five-pin" data-act="af47clue" data-id="${c.id}" aria-label="Examinar ${c.label.toLocaleLowerCase('pt-BR')}" aria-pressed="${d.selected===c.id}" data-found="${d.clues.includes(c.id)}" style="--pin-x:${c.x}%;--pin-y:${c.y}%">${i+1}</button>`).join('')}
        </div>
        <div class="after-five-note" role="status">${clue?`<strong>${esc(clue.label)}</strong><p>${esc(clue.text)}</p>`:'Toque nos três pontos da foto para examinar os detalhes.'}</div>
    </section>`;
    if(d.tested)content+=`<section class="after-five-result" aria-labelledby="after-five-test-title">
        <h4 id="after-five-test-title" tabindex="-1">Compare as duas fotos</h4>
        <p><b>Mabel:</b> fiz igualzinho, no mesmo lugar. pedi pro porteiro apagar a luz do corredor rapidinho.</p>
        <p class="after-five-observation" role="status">${lightsOff?'O brilho sumiu do vidro. Não foi preciso abrir a sala para mudar a foto.':'O brilho da luminária está no vidro, com a luz do corredor acesa.'}</p>
        ${finished?`<div class="after-five-chat"><strong>Você</strong><p>${esc(finished.label)}</p><strong>Mabel</strong><p>${esc(finished.reply)}</p></div>`:`<h4>O que você manda pra Mabel?</h4><div class="after-five-choices">
            ${Object.entries(afterFiveEndings47).map(([k,v])=>button90('af47end',esc(v.label),`data-id="${k}"`)).join('')}
        </div>`}
    </section>`;
    else if(examined===afterFiveClues47.length)content+=`<section class="after-five-result">
        <h4>O que dá pra afirmar?</h4>
        <div class="after-five-choices">
            ${button90('af47theory','O relógio prova que entraram na sala.', 'data-id="clock"')}
            ${button90('af47theory','Pode ser reflexo. Pede outra foto com a luz do corredor apagada.', 'data-id="glass"')}
            ${button90('af47theory','Quem mandou a foto inventou tudo.', 'data-id="rumor"')}
        </div>
        <div class="after-five-observation" role="status">${d.hint==='clock'?'Mabel: prova o horário da foto, vai. mas daí a dizer que alguém entrou…':d.hint==='rumor'?'Mabel: ou a pessoa viu a mesma luz que a gente e entendeu errado. bora testar antes?':''}</div>
    </section>`;
    return `<article class="after-five">
        <header class="after-five-title">
            <span class="after-five-kicker">${finished?'CASO ENCERRADO':'ARQUIVO DE BELLMONT / CASO 01'}</span>
            <h3 tabindex="-1">Depois das Cinco</h3>
            <p>Um boato no grupo. Uma foto tirada depois do horário.</p>
        </header>${content}
    </article>`;
}

document.addEventListener('click', e=>{
    const button=e.target.closest('button[data-act^="af47"]');
    if(!button||!state||modalType!=='phone'||app90!=='case')return;
    const {act,id}=button.dataset, d=afterFiveData47();
    let nextFocus;
    if(act==='af47clue'&&afterFiveClues47.some(c=>c.id===id)){
        if(!d.clues.includes(id))d.clues.push(id);
        d.selected=id;
    }else if(act==='af47theory'&&!d.tested&&d.clues.length===afterFiveClues47.length){
        if(id==='glass'){
            d.tested=true;
            d.lampOff=true;
            nextFocus='#after-five-photo-title';
        }else if(id==='clock'||id==='rumor')d.hint=id;
    }else if(act==='af47photo'&&d.tested&&(id==='original'||id==='apagada')){
        d.lampOff=id==='apagada';
    }else if(act==='af47end'&&d.tested&&!d.ending&&Object.hasOwn(afterFiveEndings47,id)){
        d.ending=id;
        nextFocus='.after-five-title h3';
    }else return;
    phone7();
    requestAnimationFrame(()=>{
        if(app90!=='case'||modalType!=='phone')return;
        const target=document.querySelector(nextFocus||`#modal [data-act="${act}"][data-id="${id}"]`);
        if(!target)return;
        if(nextFocus)target.scrollIntoView({block:'nearest'});
        target.focus({preventScroll:true});
    });
});
