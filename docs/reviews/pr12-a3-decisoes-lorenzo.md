# A3 — decisões de Lorenzo

Estas decisões foram fornecidas por Lorenzo na conversa de auditoria do A3. Não são autorização de merge, publicação, piloto ou ativação. Main e PR 12 permanecem separadas.

## SDK direto fora da fila oficial — risco aceito temporariamente

**Decisão:** aceitar o risco por enquanto e revisitar um gateway depois do piloto.

Alcance: usuários que já têm acesso permitido pelas regras podem escrever pelo SDK sem passar pela admissão/contagem da fila oficial. O aceite se refere ao volume/frequência de operações por usuários autorizados; não concede novas permissões, não abre outras empresas e não autoriza relaxar validações ou regras. As quotas e a reconciliação oficial continuam como implementadas.

O teste local que explicita a fronteira é `tests/offline-dispatch-rules-emulator.test.mjs`, caso “clients cannot edit counters; an authorized direct SDK write still exists outside official admission”, já auditado nas etapas anteriores. Não foi removido, enfraquecido nem reexecutado como se fosse prova nova nesta etapa.

O entendimento informado por Lorenzo é que as permissões estão fechadas e a exposição tolerada é o volume de quem já tem acesso. A prova técnica disponível nesta revisão é do código e das regras locais. A comparação das regras efetivamente publicadas continua pendente; aceitar o risco de volume não substitui essa prova.

**Estado:** implementação do gateway adiada por decisão expressa, não bloqueio de código aberto sem decisão. Revisão após o piloto; nenhum piloto foi autorizado por esta decisão e nenhum lembrete/ação externa foi criado automaticamente.

## Recuperação de link de comprovante já assinado — manter comportamento atual

**Escolha expressa de Lorenzo:** “Manter a recuperação atual de comprovantes já assinados”.

Quem tem leitura de Pedidos, com vínculo/plano que permitam consulta, continua podendo recuperar o link de um comprovante já assinado. Reutilizar um token existente não grava nada. Se o token faltar ou não puder ser reaproveitado, o servidor pode criar um novo token **só de consulta**, vinculado ao mesmo comprovante assinado, e armazenar sua referência cifrada.

Essas gravações auxiliares de token são permitidas nesse caminho de leitura; não alteram o pedido, a assinatura, o conteúdo preservado do recibo, estoque ou financeiro. Os testes distinguem uma operação permitida desse tipo das requisições negadas, que devem ter zero tentativas de escrita.

Não se exige agora permissão de escrita apenas para recuperar o token de consulta. A recuperação continua negada a quem não pode consultar Pedidos, está inativo, está fora da fase de consulta do plano ou tenta comprovante de outra empresa. Marcar entrega continua exigindo escrita em Pedidos. As ações avulsas create/sign continuam retornando 410; nada foi reintroduzido.

**Estado:** comportamento existente documentado e testado, sem alteração de runtime. A escolha não comprova Auth/IAM reais, regras publicadas, validade operacional dos links antigos ou implantação hospedada.
