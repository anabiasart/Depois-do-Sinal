const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {unpack,extract}=require('../../scripts/extract-media.cjs');
test('extração preserva índices e bytes, inclusive duplicados',()=>{
    const a=Buffer.from('RIFF0000WEBPtest');
    const b=Buffer.from([137,80,78,71,13,10,26,10]);
    const source='const ASSETS14='+JSON.stringify([a,b,a].map(x=>x.toString('base64')))+';';
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bellmont-media-'));
    try {
        const manifest=extract(source,dir);
        assert.equal(manifest.count,3);
        assert.deepEqual(manifest.assets.map(x=>x.index),[0,1,2]);
        assert.equal(manifest.assets[0].sha256,manifest.assets[2].sha256);
        assert.deepEqual(fs.readFileSync(path.join(dir,'000.webp')),a);
        assert.deepEqual(fs.readFileSync(path.join(dir,'001.png')),b);
    } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('rejeita mídia inválida sem deslocar índices',()=>{
    assert.throws(()=>unpack('const ASSETS14=["!!!!"];'));
    assert.throws(()=>unpack('const ASSETS14=[];'));
});
