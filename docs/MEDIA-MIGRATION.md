# Migração de mídias — v0.18

Execute `npm run media:extract`. O comando lê assets.js sem modificá-lo e gera arquivos numerados e um manifesto de integridade em exports/media-v018. A CI executa a extração e os testes. Os índices são estáveis, inclusive para entradas duplicadas. Não publicar os arquivos extraídos até revisar os consumidores de ASSETS14, exportação de fotos, URLs de áudio e execução offline. O próximo passo é migrar consumidores para URLs externas e validar o jogo em navegador. A extração por si só não reduz o peso inicial do jogo.
