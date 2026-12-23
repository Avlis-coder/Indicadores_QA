# Atualização local do painel

Esta pasta é destinada ao responsável pela manutenção. Não a envie ao repositório público.

## Requisitos

Node.js e Python disponíveis no terminal. A leitura utiliza arquivos `.xlsx` e a biblioteca padrão do Python.

## Gerar uma nova base

1. Mantenha as pastas `atualizacao` e `github-pages` lado a lado.
2. Copie `config.exemplo.json` para `config.json`.
3. Ajuste os caminhos dos arquivos em `config.json`. Caminhos relativos são resolvidos a partir da pasta do arquivo de configuração. Para escolher uma aba específica, acrescente `"aba": "Respostas ao formulário 1"` ao objeto da unidade.
4. No terminal, dentro da pasta `atualizacao`, execute `node gerar.cjs config.json`.
5. Confira as contagens exibidas. O arquivo gerado fica em `../github-pages/dados.js`.
6. Revise a base e substitua somente `dados.js` no repositório do site.

O gerador detecta o cabeçalho e as colunas. Para ajustes, o objeto opcional `mapeamento` aceita chaves internas de `normalizacao.cjs` e índices de coluna iniciados em zero.

## Tratamento dos dados

As regras de classificação e correção estão em `normalizacao.cjs`. A geração mantém as contagens de inspeções e NCs, preserva códigos e endereços para os rankings e substitui entidades e conferentes por rótulos. Os rótulos podem mudar quando a lista de nomes muda. O arquivo publicado omite textos livres, notas fiscais e o vínculo dos rótulos com os nomes originais.

O arquivo gerado contém registros individuais com datas, produtos e endereços internos. Revise a autorização de divulgação antes de publicar.
