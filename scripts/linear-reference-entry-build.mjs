// A distinct navigation URL opens the current preview without replacing saved company data.
// Keep it at the origin root so all existing relative assets and scoped storage retain their paths.
export function linearReferencePreviewEntryV920(html,enabled){
 if(!enabled)return null;
 if(typeof html!=='string'||!html.includes('// LINEAR_REFERENCE_V919')||!html.includes('linearReferenceFormV919(row,dados)')||!html.includes('Largura de referência (cm)'))throw Error('Prévia linear: formulário atualizado não está no arquivo final.');
 return html;
}
