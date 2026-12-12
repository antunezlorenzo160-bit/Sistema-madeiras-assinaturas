import {createHash} from 'node:crypto';
export function appReleaseArtifactsV924(html,worker,client,asset=''){
 const clean=html.replace(/<script id="sm-app-update-v924">[\s\S]*?<\/script>/g,'');
 const normalized=worker.replace(/const RELEASE = '[^']*';/,"const RELEASE = '__BUILD_RELEASE_V924__';");
 if(normalized===worker&&!worker.includes('__BUILD_RELEASE_V924__'))throw Error('Identificação da versão offline ausente.');
 const release=createHash('sha256').update(clean+'\n'+normalized+'\n'+client+'\n'+asset).digest('hex').slice(0,20);
 const marker='</body>';if(!clean.includes(marker))throw Error('Página principal ausente.');
 // The final body belongs to the outer shell; the iframe lives inside the TEMPLATE JSON.
 const index=clean.lastIndexOf(marker),script='<script id="sm-app-update-v924">'+client.replaceAll('__SM_RELEASE_V924__',release)+'\n</script>';
 return {release,html:clean.slice(0,index)+script+clean.slice(index),worker:normalized.replace('__BUILD_RELEASE_V924__',release)};
}
