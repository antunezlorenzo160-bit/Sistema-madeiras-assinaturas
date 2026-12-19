# Atualização da interface instalada

O endereço confirmado pelo usuário é o canônico da PR12: https://deploy-preview-12--famous-marigold-4e370d.netlify.app/. Não é necessário instalar outra PR. A causa específica no aparelho não foi medida, mas o cache antigo usava um nome fixo entre publicações e podia devolver a interface anterior em conexão lenta.

O build passa a gerar uma identificação determinística da aplicação, worker e módulo local. Cada mudança produz um novo cache de arquivos públicos e altera o worker servido, permitindo ao navegador reconhecer a atualização. Builds idênticos preservam a identificação. A entrada direta e a página principal recebem a mesma identificação.

O novo worker prepara a versão atual antes de assumir o controle e remover caches antigos da interface. Reutiliza apenas os SDKs públicos com URL versionada; não migra HTML antigo para o cache novo. IndexedDB, localStorage, filas de alterações, registros e autenticação não são apagados. APIs e URLs privadas continuam fora do cache.

A interface verifica o worker na abertura e ao retornar à página ou recuperar internet, com intervalo mínimo de cinco minutos nas verificações de retorno. Se uma versão diferente estiver pronta, mostra Atualização disponível com Atualizar agora e Depois. Não recarrega automaticamente. A mensagem orienta guardar o trabalho em edição; o botão aguarda a gravação local durável e impede recarga se houver falha de armazenamento, lote pendente ou baixa em curso. O aviso não aparece na página pública de assinatura de recebimento.

Para o aplicativo antigo receber este mecanismo pela primeira vez, abrir a entrada direta atualizada no mesmo domínio e aguardar o carregamento permite instalar o worker novo. Depois pode continuar usando o aplicativo instalado no endereço original. Uma tela antiga já aberta não é fechada remotamente.

## Validação

- Build completo: 40 scripts com sintaxe validada.
- Seis arquivos de testes aprovados: identificação/idempotência de release, aviso sem recarga automática, guarda antes de atualizar, falha de disco/operação em curso, exclusão da assinatura pública, preparo offline, transição de caches, cache privado excluído, autenticação offline, entrada direta e latência/sincronização de lançamentos.
- Chromium real com viewport móvel e servidor local: versão A aberta, publicação simulada B, aviso sem recarregar A, clique do usuário abre B, reabertura offline mantém B e um valor local de teste permanece intacto.
- SDKs de rede e páginas do teste usam fixtures locais; não houve acesso a dados Firebase reais. O teste não comprova o estado específico do aparelho do usuário nem altera configurações dele.

Produção não publicada. Entrega apenas na prévia da PR12.
