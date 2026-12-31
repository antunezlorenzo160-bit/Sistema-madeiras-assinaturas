# Preparador do site de teste — f755272

Lorenzo autorizou esta atualização após auditoria do Muse. Alvo único: site `4052d628-fe08-429b-a457-a69eeb3dc24d`, madeiras-ensaio-auth-20261227.netlify.app, Firebase `sistema-de-madeiras-teste`.

Aplicação: `f7552723341748f9b74619c48d40c6bd1b93aeda`. Título externo e interno: `Prévia TESTE — blocos 1–9 — f755272`. O preparador possui commit próprio; esse commit não substitui o identificador da aplicação no título.

O preparador aceita o manifesto da fonte anterior d4dd353 ou da própria fonte f755272, recusando as demais e qualquer outro site/projeto. Exige os marcadores do diálogo de conferência, recusa de saldo fechado, diagnóstico de limites e automação de toras, além das verificações anteriores. Nenhuma lógica de aplicação ou função do servidor é alterada neste checkout.

Pacote `/workspace/test-deploy-f755272` extraído de git archive f755272, com os scripts novos sobrepostos. Configuração pública Firebase extraída e validada no site de teste antes da preparação. Pipeline completo compilado como deploy-preview na cópia descartável, incluindo isolamento do backend no projeto de teste e namespace financeiro de prévia. Regra de produção da fonte original fica intacta.

- Isolamento do preparador: 9/9 testes locais.
- Pacote de teste: 83/83 testes locais, zero pulados, cobrindo fila, recusa, saldo, confirmação, diagnóstico e os fluxos de toras.
- HTML SHA-256: `a1d70b7566c4d6e4fa4a7e9b39e488a39a2b04f82ea6fb3b0eebff31cde475b2`.
- Verificador do pacote aceita o original e recusa alteração simulada; bytes originais restaurados.
- netlify.toml no pacote apenas verifica a versão pré-compilada; não recompila o aplicativo no contexto do endereço principal.
- Arquivo temporário de configuração e symlink node_modules removidos antes do upload. O script histórico update-auth-test-preview.sh não é usado.

O deploy altera somente o código do site de teste. Não há login na empresa, criação/remoção de registros ou limpeza de pendências por esta preparação. As 23 pendências reais devem ser preservadas durante o reteste na sessão original. Não houve merge main/PR 12 nem deploy do sistema de produção.

Após o envio: aguardar ready e comparar HTML e manifesto servidos com o pacote antes de declarar sucesso. As falhas reais de envio e consulta ainda dependem do reteste autenticado; os testes locais não as encerram.
