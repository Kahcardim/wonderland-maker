# Wonderland Maker no Node.js

Com Node.js 22 ou superior, execute `npm start` e abra `http://127.0.0.1:3000`. Para verificar o projeto, execute `npm run check` e `npm test`. Os modelos, codecs e reconhecimento de fala acompanham a pasta dist. O editor processa as mídias no navegador.

O workflow .github/workflows/maker.yml testa pushes e pull requests. Na main, publica dist após os testes quando Pages está habilitado com GitHub Actions. Para migrar projetos locais entre endereços, exporte os projetos e mídias pelo editor.

## Área de trabalho

No desktop, arraste o divisor horizontal para redistribuir a altura entre a prévia e a linha do tempo. Os divisores verticais ajustam a biblioteca e, quando o painel estiver acoplado, as propriedades. Com um divisor em foco, use as setas para ajustar, Shift para passos maiores, Home/End para os limites e Enter para alternar entre o mínimo e a última posição. Clique duas vezes no divisor para restaurar seu tamanho padrão.

No menu de disposição, escolha **Equilibrado**, **Prévia maior** ou **Linha do tempo maior**. O menu também funciona em telas compactas, onde os painéis ficam empilhados. O navegador guarda a disposição e os ajustes de largura para os próximos projetos.

## Revisão e navegação da edição

Use **Ampliar prévia** para revisar o vídeo ocupando a janela. **Buscar clipes** localiza cenas, textos e legendas por conteúdo ou por faixa e leva o cursor ao item escolhido. **Ver tudo** enquadra a edição inteira, incluindo projetos longos. Ao aumentar ou reduzir o zoom, o editor mantém o cursor visível. Com a linha do tempo em foco, as setas para cima e para baixo pulam entre cortes. Ctrl+B (Cmd+B no Mac) e S dividem o clipe selecionado no cursor.

## Uso no celular

As ferramentas abrem no painel lateral, dentro do editor. Ao inserir mídia, título ou legenda, aplicar um estilo ou escolher um layout, o painel recolhe. Arraste a barra entre a prévia e a linha do tempo para redistribuir a altura. A disposição fica salva neste navegador. A linha do tempo vem logo abaixo da prévia, com as faixas de vídeo e legendas e o zoom inicialmente ajustado à duração da edição. Na linha do tempo, deslize para navegar e toque para selecionar. Em **Ajustes**, informe início e duração sem arrastar. Ative **Arrastar clipes** para mover ou aparar diretamente pelo toque. O controle **Posição da prévia** também aceita as setas do teclado.

O editor usa o navegador para processar os vídeos. A disponibilidade de importação, exportação e legendas depende dos codecs, APIs e memória do dispositivo. Para experimentar em outro dispositivo, abra a instalação HTTPS.

Para rodar o teste de interface, execute `npm ci`, `npx playwright install chromium webkit` e `npm run test:mobile`. Use `MAKER_BROWSER=webkit` para rodar a mesma bateria no WebKit.

# Alice Studio

Editor pessoal de vídeo de Haze. Primeira versão funcional, com interface em português, processamento local e nenhuma API paga.

## Implementado

- Biblioteca de vídeos, imagens e áudio, importação múltipla e arrastar/soltar.
- Cinco faixas: legendas, títulos, sobreposição visual, vídeo principal e áudio.
- Seis estilos de legenda, importação/exportação SRT e ajuste manual dos tempos por palavra. Os tempos estimados não analisam a fala.
- Seis transições com sobreposição real: dissolução, preto, slides lateral/vertical, revelação e zoom; duração configurável e remoção.
- Tipografia e animações de títulos; painel de propriedades em gaveta nas janelas estreitas.
- Mover, aparar, dividir, duplicar e excluir clipes; encaixe magnético; zoom.
- Texto, posição, escala, rotação, opacidade, brilho, contraste, saturação, volume e fades.
- Formatos 16:9, 9:16 e 1:1. Prévia 480p ou 720p.
- Histórico de desfazer/refazer em memória, até 60 estados.
- Edição e mídia no IndexedDB, com indicação de falha de armazenamento.
- Download e abertura de projetos `.alice`. O arquivo de projeto contém a edição e referências; não incorpora as mídias. A reconexão usa nome e tamanho do arquivo original.
- Exportação por quadros para WebM/VP9/Opus e MP4/H.264/AAC conforme os codificadores disponíveis. WebM é o padrão. MP4 com áudio requer AAC disponível; o fallback AAC local está desativado após falha bloqueante no teste real (BUG-003).
- Exemplo original de 12 segundos com imagem, vídeo e trilha ambiente.

## Arquitetura

Site estático sem etapa de compilação. `dist/app.js`: interface, edição, persistência e prévia. `dist/model.js`: modelo validado e compositor compartilhado. `dist/exporter.js`: leitura sequencial de quadros e mixagem em janelas de dois segundos. Bibliotecas locais em `dist/vendor/`, sem CDN em runtime.

As exportações usam `compositor.js` na prévia e no arquivo final. `captions.js`, `transitions.js` e `panels.js` concentram os refinamentos. O áudio é mixado em janelas de meio segundo e codificado antes do vídeo; os pacotes comprimidos ocupam cerca de 7,2 MB no limite de cinco minutos a 192 kbps. O arquivo final é acumulado em memória. Esperas de processamento têm limite de 30 segundos e cancelamento recuperável; a saída confere a contagem de quadros antes de indicar sucesso.

## Verificação

`npm test` executa testes de cortes, limites de mídia, faixas, fades, formatos e validação de projetos. `npm run check` verifica sintaxe.

Verificações de navegador e arquivos estão registradas em `QA.md`. Esses resultados não constituem homologação do usuário, nem teste de desempenho no Dell dele.

## Histórico de versões — limitações abaixo se aplicam à versão indicada

As seções v0.2 a v0.5.2 registram a evolução. Afirmações antigas sobre ausência de IA, keyframes, proxies ou MP4 não descrevem o estado atual quando uma versão posterior registra a implementação ou correção.

## Limites da v0.2

- Uso principal em desktop. A gaveta de propriedades em janela estreita foi implementada; uso móvel completo ainda não foi homologado.
- Exportação de até cinco minutos e estimativa de vídeo de até 180 MB, para conter o consumo de memória.
- Arquivos importados limitados a 2 GB; 200 mídias e 500 clipes na abertura de projeto.
- Sem proxies: a prévia usa os originais num canvas menor. Isso não reduz o custo da decodificação de uma fonte 4K.
- Sem IA, colaboração, keyframes, time remapping ou transcrição automática de fala.
- MP4 com áudio não foi validado nesta rodada: o fallback AAC local travou e foi desativado. A interface orienta exportar WebM em navegadores sem AAC. Não há promessa de compatibilidade com todas as redes sociais.
- Codecs de entrada e de saída dependem do navegador, sistema e hardware. Não há fallback de vídeo H.264 por software.
- Picos de áudio reais são calculados para mídias de áudio de até 60 segundos. Fontes maiores recebem uma linha neutra.
- Histórico não persiste após recarregar. O projeto atual e as mídias persistem quando o navegador permite; apagar os dados do site remove essa cópia.
- Um único projeto atual por navegador. Projetos adicionais são guardados baixando o `.alice` e mantendo os originais.

## Próximas etapas propostas

1. Medir importação, reprodução e exportação com arquivos reais no Dell de Haze.
2. Proxies, cache gerenciado, recuperação de erros e exportação direta para disco.
3. Mais faixas de títulos/legendas, seleção no canvas e keyframes.
4. Legendas SRT, templates, biblioteca de fontes e transições.

Não há serviços pagos configurados nesta versão. A visibilidade da hospedagem depende da configuração de publicação; executar localmente não publica o conteúdo. Não presumir hospedagem privada a partir desta descrição histórica.

## Refinamento visual v0.3 — 01/12/2026

Quatro composições novas de legenda (Creator, Editorial, Glass e Cinema), além das seis anteriores. Fontes Open Sans, Open Sans Condensed e Noto Serif distribuídas localmente com licenças. Controle de palavras por bloco, linhas, caixa alta, contorno e assinatura. Presets preservam texto e tempos manuais; os tempos automáticos continuam estimados, sem reconhecimento de fala.

Onze transições no total, com direção, curva e intensidade: novas passagens Whip, Defocus, Push, Iris e Flash. Movimento contínuo por cena com zoom de entrada/saída e panorâmicas nos quatro sentidos; são movimentos predefinidos, sem editor geral de keyframes. Prévia de uma passagem ou cena com parada automática. Prévia e exportação compartilham o compositor.

Validação: 22 testes automatizados e verificação de sintaxe dos 10 módulos passaram. Na UI foram aplicados os quatro novos presets, cinco novas passagens, quatro direções e movimentos em quatro clipes; parâmetros e tempos manuais persistiram após recarregar. Prévia de passagem parou no intervalo solicitado. Projeto Casa Góes reeditado e exportado pela própria UI: VP9/Opus, 1080×1920, 30 fps, 534 quadros, 17,82 s, 16.332.404 bytes; decodificação completa sem erros e inspeção de quadros em 3, 12 e 16 s.

Limites: MP4 com AAC neste ambiente continua pendente (BUG-003). Não houve medição no Dell, auditoria visual de todas as combinações, teste de carga máximo ou homologação do usuário. Implementação e testes desta rodada não equivalem a APROVADO/HOMOLOGADO.

## Aliceverso / Studio v0.4 — 01/12/2026

A raiz do site agora é a entrada do Aliceverso; o editor permanece em /editor.html. Seis modelos de edição com busca, categorias, prévia animada no compositor real e botão de uso. Projeto em branco oferece 9:16, 16:9 e 1:1. Modelos usam mídia ilustrativa local e não incluem música. O modelo Casa Góes usa um quadro do reel autorizado da Mariana; os demais usam o exemplo autoral existente. A ferramenta Trocar mídia da cena preserva composição e movimento; vídeo mais curto reduz a cena e exige revisão da sincronização.

Projetos recentes são cópias de edição locais no IndexedDB existente, com as mesmas mídias. Criar um modelo ou entrar em um projeto em branco arquiva a edição anterior antes da substituição. Não há sincronização em nuvem ou entre dispositivos. Baixar .alice e manter os originais continua necessário para backup.

Pontos-chave de posição X/Y, escala, rotação e opacidade em imagens, vídeos, textos e legendas. Até 60 pontos por camada, curvas linear, suave, cinematográfica e saída rápida. Os momentos são proporcionais à duração. Cortar clipes preserva a curva original nos dois trechos. Prévia e exportação usam a mesma interpolação. Não é editor de curvas de velocidade, máscaras, rastreamento ou interpolação óptica.

TESTADO: 28 testes automatizados passaram, além da sintaxe dos 13 módulos. UI desktop: filtro Casa Góes, busca tutorial, prévia real do modelo com pausa, abertura do modelo Casa Góes em 15s/9:16/sete clipes, ponto em 50% com escala115/Y45 preservado após recarregar, troca de imagem preservando pontos, exportação WebM do modelo em 480×854/24fps/360quadros/15s/4.754.988bytes, decodificação integral sem erro. Caminho em branco 1:1 abriu vazio; a edição original Casa Góes de oito clipes foi recuperada pelos Recentes com as duas mídias. Sem testes em mobile/Dell ou carga prolongada. MP4/AAC (BUG-003) e homologação visual continuam pendentes.

### Referências e limite da comparação CapCut

CapCut aberto no navegador; página oficial de planos observada e tentativa de entrar no editor mostrou login. Nenhum preset Pro foi aplicado ou exportado diretamente nessa conta. A documentação oficial confirma texto/estilos, efeitos/transições e armazenamento como partes do Pro; recursos variam por plano e plataforma. Recursos equivalentes do Alice são implementação própria, sem importar catálogo pago ou código do CapCut.

Referências consultadas: https://www.capcut.com/pricing ; https://www.capcut.com/pt-br/help/capcut-pro ; https://www.capcut.com/resource/how-to-use-capcut ; https://ads.tiktok.com/business/en-US/next ; https://ads.tiktok.com/business/en/guides/best-ad-campaign-ideas

Decisões: modelos de bastidores reais, gancho/conteúdo/fechamento, tutorial e memória pessoal com texto legível. A pesquisa orienta formatos criativos; não há ranking ao vivo, promessa de viralização ou músicas em tendência licenciadas incluídas. Recursos como legendas por fala, recorte de pessoas, melhoria de voz, rastreamento e nuvem permanecem próximos trabalhos, sem implementação simulada nesta entrega.

## Correção MP4 v0.4.1 — 01/12/2026

BUG-003 corrigido e retestado no Chrome/Linux de desenvolvimento. MP4 é o formato inicial da exportação. O caminho H.264 usa baixa latência e preferência por software. Áudio e vídeo avançam em produtores independentes; cancelamento interrompe os produtores e o worker. Sem AAC nativo, a mixagem é armazenada como PCM16 estéreo num worker descartável e o FFmpeg WebAssembly 0.12.10 codifica AAC e remuxa o vídeo H.264 sem recodificá-lo, com faststart. Isso substitui o fallback AAC anterior, que também travou com áudio real isolado. A extensão antiga não é carregada.

O módulo opcional, cerca de32MB, é baixado da própria origem no primeiro uso; arquivos de usuário não são enviados. WASM single-thread, sem exigir isolamento entre origens. Mixagem segue em janelas de0,5s; PCM16 estéreo48kHz ocupa até57,6MB em5min no worker, além da memória do vídeo/módulo. O worker é destruído ao terminar ou cancelar. Não houve medição no Dell ou exportação perto dos limites de5min/180MB.

Evidência real: Casa_Goes_Editorial_FullHD.mp4 baixado pelo botão do editor; H.264 High,1080×1920,30fps,534quadros; AAC-LC,48kHz,estéreo; início das duas trilhas0s, duração das duas17,8s;17.840.746bytes. FFmpeg decodificou todo o arquivo sem erro. Áudio verificado como não silencioso. Cancelamento MP4 retornou à UI utilizável preservando a edição. Regressão WebM com áudio: VP9/Opus,480×854,24fps,428quadros,17,84s,7.518.260bytes; decodificação completa sem erro.

31 testes automatizados passaram e a sintaxe de15módulos foi verificada. Testes novos cobrem PCM estéreo, duplicação mono, limites, valores não finitos e detecção sem AudioEncoder. O caminho AAC nativo em outros navegadores, limites máximos e desempenho no Dell continuam não testados. APROVADO/HOMOLOGADO pelo usuário permanece pendente.

## v0.5.0 — ferramentas locais de edição

Botão **Gerar legendas do vídeo** no painel Legendas: Whisper tiny quantizado, PT/EN/ES, reconhecimento local com revisão de texto/tempo e áudio de conferência. O modelo só é carregado ao gerar legendas. Ferramentas abre Montagem, Áudio, Finalização, Marca e modelos e Arquivos. Inclui novas faixas, multisseleção, grupos, edição por transcrição, curvas de velocidade, tratamento de áudio, cor, guias, capas, modelos pessoais, backup portátil, versões e proxies.

Detalhes, limites e evidências atuais neste README, em `QA.md` e nos módulos `dist/studio-pro.js` e `dist/edit-tools.js`. O histórico abaixo pertence às releases anteriores; a v0.5.0 ainda depende de QA visual integrado e benchmark no Dell, pois a política deste ambiente bloqueou a prévia. Rastreamento de objeto é experimental, por template, até 20 s e 60 pontos. Nenhum serviço pago está configurado.

Verificação: `npm run check` e `npm test` (43 casos). Integração de áudio independente do navegador: instalar `node-web-audio-api@2.3.0` em ambiente de QA e executar `scripts/verify-audio.mjs`; `ALICE_AUDIO_QA_MODULE` pode apontar para o `index.js` instalado. Três cenários reais de renderização verificam 1×, 2× e rampa contra uma referência analítica. Esse teste não substitui exportação completa no navegador.

Dependências adicionais auto-hospedadas: Transformers.js 2.17.2 (Apache-2.0), ONNX Runtime Web 1.14.0 (MIT), Xenova/whisper-tiny fixado no manifest e fflate 0.8.2 (MIT). Licenças e proveniência em `dist/vendor/`. Projetos e originais permanecem no dispositivo; modelos e WASM são arquivos estáticos do próprio site.

## v0.5.1 — modelos e layouts no editor

Painéis **Modelos** e **Layouts** com seis modelos completos e seis composições aplicáveis. Galeria inicial com HTML e links funcionais antes do JavaScript. Camadas em composição dividida têm recortes persistentes compartilhados pela prévia e exportação. Seleção de faixa disponível no inspetor. Falhas de carregamento/operação agora exibem aviso com diagnóstico baixável. 46 testes unitários passaram. O relato de botões sem resposta ainda requer reprodução visual e identificação dos controles afetados; não foi homologado.

## v0.5.2 — WonderlandMaker

Nome visível do editor atualizado para WonderlandMaker. Assinatura: “Aonde as coisas mais incríveis e inacreditáveis acontecem.” Alice substitui a letra da marca e tartaruga substitui o avatar H na home e no editor. Artes existentes do usuário, com enquadramento CSS: “Alice, fones, gato e borboleta.png” e detalhe “Foco” de “Pacote de Tartarugas Neon: Sempre Avança.png”. IndexedDB, arquivos .alice e projetos preservados.

## Competências, ferramentas e uso de IA

Revisão documental: **05/12/2026**. Base técnica inspecionada: `f70c2f9159df5b6dd4ad82bb58d6493bc2f6aae6`.

| Dimensão | Participação / evidência |
| --- | --- |
| Ferramentas e conhecimentos aplicados | JavaScript modular, Canvas, IndexedDB, Web Workers, WebCodecs, composição audiovisual, FFmpeg/WASM, Whisper/Transformers.js, Playwright e GitHub Actions. |
| Kauan Cardim (Haze) | Concepção e direção do editor, casos reais Casa Góes/Projeto Vida, identificação de defeitos de takes e mobile, exigência de MP4, priorização de UX, critérios de aceite e solicitação de regressão orientada a risco. |
| IA como assistente de desenvolvimento | Usada no desenvolvimento para pesquisa, implementação, diagnóstico, testes e documentação. No produto, Whisper realiza transcrição local; isso é distinto da IA usada para programar o editor. |

### Rastreabilidade técnica

- [`dist/model.js`](dist/model.js)
- [`dist/compositor.js`](dist/compositor.js)
- [`dist/exporter.js`](dist/exporter.js)
- [`dist/speech.js`](dist/speech.js)
- [`tests/mobile.browser.mjs`](tests/mobile.browser.mjs)
- [`tests/reliability.browser.mjs`](tests/reliability.browser.mjs)
- [`QA.md`](QA.md)

### Evidência e limites da avaliação

Execução consultada: [GitHub Actions](https://github.com/Kahcardim/wonderland-maker/actions/runs/47081043799), resultado `success` na revisão `f70c2f9159df`. Isso vale para os jobs dessa execução; não representa homologação humana ou todos os cenários possíveis.

Esta revisão conferiu documentação, estrutura e configurações; não reexecutou o produto nem atribui percentual humano/IA, horas de trabalho ou domínio autônomo de todas as bibliotecas. Autoria por arquivo, prompts, modelos e versões usados em cada sessão histórica não estão integralmente registrados. Uso de uma ferramenta com assistência não equivale a certificação nela.

**IMPLEMENTADO** requer código identificável; **TESTADO** requer execução identificada; **APROVADO** e **HOMOLOGADO** exigem aceite humano explícito para o escopo correspondente. CI verde não substitui esses aceites.
