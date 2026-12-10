# Revisão de Depois do Sinal na branch de teste

## O que mudou

- O jogo mostra uma mensagem enquanto carrega. Se a inicialização falhar, informa como recuperar em vez de deixar a tela em branco.
- Carregar um slot usa o mesmo caminho de restauração do JSON. Ele encerra o áudio anterior, limpa os indicadores pendentes de digitação e retoma a cena salva.
- Nas janelas atualizadas sem fechar, o foco permanece no controle acionado quando ele continua disponível. O visualizador de fotos do BellFeed trata Tab e Esc dentro da foto; fechar a foto não fecha o telefone.
- O último episódio informa que chegou ao fim do conteúdo disponível, sem exibir um número de versão antigo.

## Cobertura

- Jogar os cinco episódios a partir de um jogo novo, seguindo uma rota com par no desktop e uma sem romance no celular. Reabrir o final pelo progresso salvo.
- Criar, exportar, importar e restaurar um slot; importar um JSON legado.
- Usar o Ateliê, o atlas, o BellPhone, o BellFeed e o caso Depois das Cinco. Abrir e fechar as principais telas no celular sem perder a cena.
- Conferir a distribuição do Vite hospedada em subpasta, o servidor de desenvolvimento e a abertura local de `index.html`.

Os testes automatizados usam dados fictícios. Para repetir, rode `npm test` e, com Playwright instalado e o servidor em execução, `npm run test:e2e` (use `GAME_URL` se o endereço for diferente de `http://127.0.0.1:8000/index.html`).

## Limites desta rodada

A cobertura de navegador foi executada no Chromium. O Firefox não iniciou no ambiente de teste. O teste de campanha não cobre cada combinação de escolhas e romance. A mídia incorporada ainda é o maior custo de carregamento: `assets.js` continua com aproximadamente 25,7 MB antes da compressão de rede. A mensagem de abertura não reduz esse tamanho.
