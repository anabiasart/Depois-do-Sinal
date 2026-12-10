// interface-base | v0.14
function avatar(look,mood='neutral'){const outfitClass={uniforme:'',cardigan:' outfit-cardigan',jaqueta:' outfit-jaqueta'}[look.outfit]||'';const hairClass={castanho:'',preto:' hair-preto',rosa:' hair-rosa',loiro:' hair-loiro'}[look.hair]||'';const eyeClass={mel:'',azul:' eyes-azul',verde:' eyes-verde',castanho:' eyes-castanho'}[look.eyes]||'';const skinClass={clara:'',media:' skin-media',escura:' skin-escura'}[look.skin]||'';if(expressionArt.heroine){return sheetSprite(expressionArt.heroine,mood,'Protagonista',`anime-sprite protagonist-sprite${outfitClass}${hairClass}${eyeClass}${skinClass}`);}const [data,w,h]=protagonistArt;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="anime-sprite protagonist-sprite${outfitClass}${hairClass}${eyeClass}${skinClass}" role="img" aria-label="Protagonista"><image href="${mediaURL14(data,'image/webp')}" width="${w}" height="${h}"/></svg>`}
function side(){return `<aside class="side"><h3>♡ Relacionamentos</h3>${routes.map(id=>`<button class="person" data-act="profile" data-id="${id}"><div class="portrait">${sprite(id)}</div><div class="info"><div class="pname"><span>${chars[id].name}</span><span>${state.aff[id]>0?'+':''}${state.aff[id]}</span></div><div class="bar"><span style="width:${Math.max(0,Math.min(100,50+state.aff[id]*2))}%"></span></div><div class="tiny">Confiança: ${state.trust[id]}</div></div></button>`).join('')}<hr><h3>Objetivo atual</h3><div class="objective">${state.node==='map'?`Conheça os alunos de Bellmont. Encontros: ${state.visited.length}/5. Depois de 3 encontros, você pode encerrar o dia.`:state.node==='ending'?'Episódio concluído.':'Acompanhe a história e escolha como reagir.'}</div><hr><div class="tiny">${storageOK?'● Progresso salvo neste navegador':'⚠ Salvamento indisponível neste navegador'}</div></aside>`}
function cover(){return `<div class="cover"><div class="covercopy"><div class="tag">Bellmont • Temporada 01</div><h1>Depois do <i>Sinal</i></h1><p>Algumas histórias começam quando a aula termina. Cinco episódios, seis opções de romance e nenhuma garantia de que o seu coração vai se comportar.</p><div class="coverbuttons"><button class="primary" data-act="new">Novo jogo ♡</button><button class="soft" data-act="continue" ${saved?'':'disabled'}>Continuar</button><button class="soft" data-act="cast">Conheça o elenco ♡</button><button class="soft" data-act="about">Sobre o jogo</button></div><p class="tiny">Episódio 01 • A garota nova • Edição 0.7 • Expressões em Cena</p></div><div class="coverart">${['dante','soren','theo','ezra','valentim'].map(x=>`<div class="hero">${sprite(x,({dante:'neutral',soren:'neutral',theo:'smile',ezra:'shy',valentim:'smile'})[x]).replace('<svg ','<svg style="height:100%;width:auto" ')}</div>`).join('')}</div></div>`}
function dialogue(who, text, choices = null, mood = 'neutral', place = state.loc) {
    const loc = Object.hasOwn(locs, place) ? place : 'gate';
    const [locationName, locationTime] = locs[loc];
    const player = who === 'me';
    const character = chars[who];
    const speaker = character?.name ?? (player ? state.name : 'Narradora');
    const color = visualProfiles[who]?.color ?? '#a8416f';
    const art = player ? avatar(state.look, mood) : character ? sprite(who, mood) : '';
    const outdoor = ['gate', 'garden', 'roof'].includes(loc);
    const petals = outdoor ? Array.from({length: 9}, (_, i) =>
        `<i style="--x:${(i * 31 + 7) % 100}%;--t:${7 + i % 4}s;--d:${-i * 1.4}s"></i>`
    ).join('') : '';
    const controls = choices
        ? `<div class="choices">${choices.map((choice, i) =>
            `<button class="choice" data-act="choose" data-i="${i}">${esc(Array.isArray(choice) ? choice[0] : choice)}</button>`
        ).join('')}</div>`
        : '<div class="nextrow"><button class="primary" data-act="next">Continuar ›</button></div>';

    return `<div class="scene" data-scene-place="${esc(loc)}">
        ${bg(loc)}
        <span class="loc">✦ ${esc(locationName)}</span>
        <span class="timechip">${esc(locationTime)}</span>
        ${petals ? `<div class="petals" aria-hidden="true">${petals}</div>` : ''}
        ${art ? `<div class="sprite${player ? ' protagonist' : ''}">${art.replace('<svg ', '<svg style="height:100%;width:auto" ')}</div>` : ''}
    </div><div class="dialog" style="--speaker:${color}">
        <span class="speaker">${esc(speaker)}</span>
        <p>${esc(text)}</p>
        ${controls}
    </div>`;
}
function mapView(){return `<div class="map"><div class="tag">Intervalo • Explore Bellmont</div><h2>Onde você vai?</h2><p class="hint">Os alunos estão espalhados pelo colégio. Cada encontro oferece novas escolhas.</p><div class="places">${Object.entries(encounters).map(([id,e])=>`<button class="place ${state.visited.includes(id)?'done':''}" data-act="visit" data-id="${id}" ${state.visited.includes(id)?'disabled':''}>${bg(id)}<span>${locs[id][0]}<small>${state.visited.includes(id)?'✓ Encontro concluído':chars[e.who].name+' está por aqui'}</small></span></button>`).join('')}<button class="place" data-act="finish" ${state.visited.length<3?'disabled':''}>${bg('cafe')}<span>Último sinal<small>${state.visited.length<3?'Conheça pelo menos 3 alunos':'Encerrar o dia e escolher um encontro'}</small></span></button></div></div>`}
