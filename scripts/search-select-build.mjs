import {readFileSync} from 'node:fs';
export function applySearchSelectV1016(app){
 if(app.includes('// SEARCH_SELECT_V1016'))return app;
 const marker='function calcPreview(){';if(!app.includes(marker))throw Error('Seletor de busca: ponto de montagem ausente.');
 const helper=readFileSync(new URL('../public/search-select.mjs',import.meta.url),'utf8').replace(/^export /gm,''),setup=readFileSync(new URL('../ui/search-select.js',import.meta.url),'utf8');
 app=app.replace("[c.nome,c.telefone,c.documento,c.cidade,c.id.slice(0,8)].filter(Boolean).join(' · ')",'c.nome');
 return app.replace(marker,()=> '// SEARCH_SELECT_V1016\n'+helper+'\n'+setup+'\n'+marker);
}
