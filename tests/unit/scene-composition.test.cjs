const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../../src/js/visual/44-composicao-de-cena.js'), 'utf8');
const {lighting, portraitPlan} = vm.runInNewContext(source + '\nbellmontScene;');

test('a direção de luz usa o lugar da cena e entende a fase do jogo', () => {
    assert.equal(lighting('music','Tarde'), 'warm');
    assert.equal(lighting('garden','Manhã'), 'day');
    assert.equal(lighting('hall','Tarde'), 'neutral');
    assert.equal(lighting('music','Noite'), 'night');
});

test('enquadra retrato e corpo inteiro no mesmo formato sem deformar a arte', () => {
    const hero = portraitPlan({x:0,y:0,width:435,height:724}, {duet:true});
    const dante = portraitPlan({x:0,y:0,width:460,height:1060}, {duet:true,fullBody:true,character:'dante'});
    assert.ok(Math.abs(hero.width/hero.height - dante.width/dante.height) < .003);
    assert.equal(dante.height, 413);
    assert.equal(dante.x + dante.width / 2, 230);
    assert.equal(dante.y, 12);
    assert.equal(portraitPlan({x:0,y:0,width:0,height:724}), null);
});
