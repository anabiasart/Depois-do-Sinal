// Lossless extraction. The legacy bundle stays authoritative until all consumers migrate.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function unpack(source) {
    const match = source.match(/\bconst\s+ASSETS14\s*=\s*([\s\S]*);\s*$/);
    if (!match) throw Error('Formato de assets.js inesperado');
    const entries = JSON.parse(match[1]);
    if (!Array.isArray(entries) || !entries.length) throw Error('Lista de mídias vazia ou inválida');
    return entries.map((data, index) => {
        if (typeof data !== 'string' || !data.length) throw Error('Mídia inválida: ' + index);
        const bytes = Buffer.from(data, 'base64');
        if (!bytes.length || bytes.toString('base64') !== data) throw Error('Base64 inválido: ' + index);
        const ext = bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP' ? 'webp'
            : bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png'
            : bytes[0]===255 && bytes[1]===216 ? 'jpg'
            : bytes.toString('ascii',0,3)==='ID3' || (bytes[0]===255 && (bytes[1]&224)===224) ? 'mp3' : 'bin';
        return {index, bytes, file: String(index).padStart(3,'0')+'.'+ext, sha256:digest(bytes)};
    });
}
function extract(source, out) {
    const entries = unpack(source);
    fs.mkdirSync(out, {recursive:true});
    for (const entry of entries) {
        const file = path.join(out,entry.file);
        fs.writeFileSync(file,entry.bytes);
        if (digest(fs.readFileSync(file))!==entry.sha256) throw Error('Falha de integridade: '+entry.index);
    }
    const manifest = {schema:1,sourceSha256:digest(source),count:entries.length,embeddedBytes:Buffer.byteLength(source),decodedBytes:entries.reduce((n,e)=>n+e.bytes.length,0),assets:entries.map(({index,file,sha256,bytes})=>({index,file,sha256,size:bytes.length}))};
    fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    return manifest;
}
module.exports={unpack,extract};
if (require.main===module) {
    const source=fs.readFileSync(path.join(root,'assets.js'),'utf8');
    const manifest=extract(source,path.join(root,'exports','media-v018'));
    console.log(JSON.stringify({count:manifest.count,embeddedBytes:manifest.embeddedBytes,decodedBytes:manifest.decodedBytes}));
}
