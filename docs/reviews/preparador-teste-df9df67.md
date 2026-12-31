# Preparador do site de teste — df9df67

Aplicação auditada: `df9df6747c39411e6c168625e28583fc2470b207`, árvore `60782f25bd1842781381d91e1449feb055c22037`. Fonte única inclui 738430b e f755272. Estado: pacote pronto localmente; **nenhum envio/deploy**, aguardando autorização de Lorenzo.

Alvo único: site `4052d628-fe08-429b-a457-a69eeb3dc24d`, madeiras-ensaio-auth-20261227.netlify.app, Firebase `sistema-de-madeiras-teste`. Título do login e da aplicação: `Prévia TESTE — blocos 1–9 — df9df67`. O commit do preparador é separado do SHA da aplicação.

Os scripts anteriores foram atualizados para fixar df9df67 e aceitar apenas o manifesto f755272 anterior ou a própria fonte nova, recusando d4dd353 e a ponta intermediária 738430b. O verificador exige também os marcadores de teclas, prazos separados de leitura e contenção da planilha móvel, além dos blocos anteriores. O script histórico update-auth-test-preview.sh não é usado.

Pacote `/workspace/test-deploy-df9df67` materializado do índice Git cuja árvore foi conferida byte a byte contra `60782f25bd1842781381d91e1449feb055c22037`, com os três arquivos deste preparador sobrepostos. Configuração pública Firebase extraída do HTML f755272 previamente publicado e verificado, sem acessar token ou credencial de serviço. Antes de enviar, conferir novamente que o destino ainda é o mesmo. O Netlify ainda reportou o deploy `6b359e4e989215a218e93137` como atual/ready durante esta preparação.

A cópia descartável recebeu o isolamento do projeto de teste no login, iframe, módulos públicos e guarda do backend; a lógica da aplicação e regras da fonte auditada permanecem intactas no checkout do preparador. Pipeline normal compilado como deploy-preview, com namespace financeiro de prévia. O netlify.toml do pacote só verifica o HTML pré-compilado e seu hash; não recompila a aplicação no contexto do endereço principal.

Verificação local:

- Isolamento/preparador: **9/9**, zero pulados.
- Pacote compilado: **117/117**, zero pulados. Cobre teclado de peças e toras, leitura JSON, sessão, fila/estoque, preço e renderização de estoque.
- SHA-256 HTML: `576f6f6609afd16be5db71784c0947f95401f3e61663c47cc03bf10db0a13b3c`.
- Guarda de hash aceita o original e recusa alteração simulada. Bytes originais restaurados.
- Arquivo temporário de configuração e symlink node_modules retirados do pacote antes do upload.
- Nenhuma declaração de teste com teclado físico/celular real ou aprovação visual: esses retestes permanecem pendentes.

Após autorização, enviar apenas esse pacote ao site fixo, aguardar ready e comparar HTML/manifesto servidos com os locais (generatedAt do manifesto pode ser regenerado pelo verificador remoto). Só depois passar o link para o reteste: tabela rolando dentro do painel nos dois estoques, madeira verde e nomes/avisos longos; teclas nos aparelhos reais; baixa válida de 0,0075 m³ e Atualizar limites. Preservar todas as pendências atuais e não repetir baixa com resultado em dúvida.

Sem merge main/PR 12, sem produção e sem login/escrita nos dados da empresa nesta preparação.
