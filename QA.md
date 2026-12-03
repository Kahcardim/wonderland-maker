# Verificação do Wonderland Maker

## Regressão orientada a risco

Cada caso Playwright usa um contexto isolado. O conjunto aplica particionamento de equivalência, valores de limite, transição de estados e priorização por consequência. [BSTQB CTFL 4.0](https://bstqb.online/files/syllabus_ctfl_4.0br.pdf) · [Playwright](https://playwright.dev/docs/best-practices)

| Caso | Risco | Técnica | Verificação |
| --- | --- | --- | --- |
| WM-01 | Perda de edição após recarregar | Transição de estados | Mídia, nome e vínculo persistem após salvar e recarregar |
| WM-02 | Projeto transferido abre sem mídia | Transição de estados | .alice em contexto novo sinaliza o arquivo ausente e o reconecta preservando o take |
| WM-03 | Falha de armazenamento sem aviso | Transição de estados | Falha simulada no IndexedDB mostra aviso e permite baixar a edição em memória |
| WM-04 | Arquivo de projeto inválido apaga a sessão | Equivalência | JSON truncado e estrutura inválida preservam a edição |
| WM-05 | Arquivo corrompido trava as próximas importações | Equivalência | Foto corrompida é recusada e foto válida entra em seguida |
| WM-06 | Legendas alteradas por um SRT sobreposto | Valores de limite | Segmentos adjacentes entram. Sobreposição de 1 ms é recusada |
| WM-07 | Exportação acima dos limites de duração ou tamanho | Valores de limite | Imediatamente abaixo, no limite e acima de 5 minutos e 180 MB |
| WM-08 | Exportação travada, arquivo mudo ou incompatível | Transição de estados e teste do arquivo | Cancelar, tentar novamente, baixar e decodificar MP4. Verificar dimensões, quadros, codecs, sinal estéreo e início/duração das trilhas |

Relatos de perda de rascunhos no CapCut e de atraso de áudio no Premiere, junto à documentação do CapCut sobre exportação parada em 99%, orientaram os cenários. Os relatos mostram situações de uso específicas. [CapCut Community](https://www.reddit.com/r/CapCut/comments/1xircur/lost_all_my_projects/) · [Suporte CapCut](https://www.capcut.com/pt-br/help/export-stuck) · [Comunidade Adobe](https://community.adobe.com/questions-729/sound-offset-after-export-1414759)

Use `npm run test:reliability` com FFmpeg e FFprobe no PATH. `MAKER_BROWSER=webkit` executa os casos 01 a 06. A verificação de alinhamento no MP4 compara os timestamps e a duração das trilhas em uma amostra de 2 segundos. Permanecem para outra rodada a deriva em vídeos longos, fontes VFR, desempenho, dispositivos físicos e homologação.

## Rodada v0.2 — 01/12/2026

Quinze testes automatizados passaram, incluindo SRT Unicode/milissegundos, rejeição de entradas inválidas, palavras manuais, divisão de legendas, seis transições, remoção e ganho cruzado. Sintaxe dos sete módulos verificada.

No navegador: seleção dos seis estilos e das seis transições; importação SRT de quatro textos comerciais; rejeição de sobreposição de palavras e salvamento de correção; fonte/cor/posição; recuperação de oito clipes e duas mídias; download .alice e SRT. Edição feita pela interface com MP4 e logo oficiais da Casa Góes, três trechos e duas dissoluções de 0,6 s. Sem postagem.

Bugs identificados: BUG-001 exibição decimal de horários (corrigido, teste e reteste UI); BUG-002 valores numéricos das legendas no fluxo testado (corrigido, UI e JSON confirmados); BUG-003 exportação MP4 com fallback AAC parava, inicialmente sem cancelamento recuperável. Espera/cancelamento foram corrigidos; fallback AAC permanece desativado e sem homologação. MP4 com áudio exige codec AAC disponível e está pendente de verificação em outro ambiente.

WebM real exportado pelo editor: VP9, 1080×1920, 30 fps, 534 quadros, Opus estéreo 48 kHz, duração 17,82 s, 14.975.231 bytes. FFmpeg decodificou integralmente sem erro. Quadros amostrados confirmaram texto comercial e encerramento com logo/CTA. O material de origem já era um reel editado; esta rodada é uma reedição para teste de uso, não captação bruta.

Ainda pendentes: desempenho no Dell, sincronismo perceptivo com fala, exportação dos seis estilos em todos os codecs, casos de fronteira de memória, acessibilidade e homologação do Haze. O dashboard mantém casos futuros como NÃO EXECUTADO.

## Histórico v0.1

Data: 01/12/2026. Navegador de teste: Chrome no ambiente de desenvolvimento. Sem teste no Dell do usuário.

## Testado

| Fluxo | Evidência observada |
| --- | --- |
| Interface desktop | Inspeção visual do monitor, biblioteca, propriedades e quatro faixas. |
| Importação múltipla | MP4, JPG e WAV selecionados pelo seletor. Biblioteca passou de três a seis mídias, com tipos e tamanhos corretos. |
| Inserção de mídia | Vídeo recém-importado adicionado pelo botão +. Linha do tempo passou de cinco a seis clipes. Desfazer retornou a cinco. |
| Corte | Vídeo de seis segundos dividido no cursor de três segundos. Dois clipes de três segundos, com entradas de mídia 0 e 3. |
| Desfazer/refazer | O corte foi desfeito, refeito e desfeito; contagem de clipes e durações correspondentes verificadas. |
| Edição de texto | Título modificado para `ALICE\nSTUDIO.`. Novo conteúdo apareceu na linha do tempo. |
| Recuperação | Após recarregar, o texto modificado e cinco clipes permaneceram; mídias continuaram conectadas. |
| MP4 com áudio | Exportação finalizada com link de download. FFprobe: H.264, 1280×720, 360 quadros, duração de vídeo 12 s; AAC estéreo, 48 kHz, 12,010667 s; arquivo de 1.755.010 bytes. FFmpeg decodificou vídeo e áudio sem erro. |
| WebM com áudio | Exportação de 12 s em 480p/24 fps finalizada, com download. Arquivo analisado com FFprobe e decodificado integralmente com FFmpeg. |
| Modelo | Seis testes automatizados passaram: offsets após corte, limites temporais e faixas, dimensões, duração máxima de mídia, sanitização e fades. |
| Sintaxe | Verificação Node dos três módulos concluída sem erros. |

## Limites de verificação

Não foram medidos: fontes 4K, projetos próximos de cinco minutos, arquivos de 2 GB, estabilidade prolongada, dispositivos móveis, navegadores adicionais ou sincronização perceptiva com fala humana. O teste de áudio usou uma trilha sintetizada. A linha de tempo de áudio e vídeo foi conferida nos arquivos; isso não substitui testes com falas e cortes reais.

Arrastar entre faixas, aparar pelas bordas, cancelamento de renderização, reconexão de mídia e abertura de `.alice` estão implementados, mas não tiveram verificação completa de UI nesta rodada. A validação de arquivos de projeto foi coberta pelos testes de modelo.

## Governança

IMPLEMENTADO: funções descritas no README.

TESTADO: somente os fluxos com evidência acima.

APROVADO / HOMOLOGADO pelo usuário: pendente.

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
