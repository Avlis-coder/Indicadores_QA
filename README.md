# Painel QA Logística

Painel de consulta com dados pré-carregados. A equipe abre a página e utiliza filtros e gráficos sem enviar planilhas.

## Arquivos do site

- `index.html` contém a interface.
- `dados.js` contém a base preparada.
- `.nojekyll` mantém a publicação estática.

O gráfico utiliza Chart.js por CDN e requer conexão à internet.

## Publicação

1. Crie ou escolha um repositório destinado ao painel.
2. Envie os arquivos desta pasta para a raiz do repositório.
3. Nas configurações do repositório, abra **Pages** e selecione a publicação a partir da branch e da pasta raiz.
4. Após a publicação, abra o endereço informado em Pages.

Para atualizar os resultados, gere novamente `dados.js` com a ferramenta local e envie o arquivo atualizado ao repositório.

## Atenção aos dados

O arquivo `dados.js` é acessível a quem puder acessar o site. A geração substitui nomes de clientes, fornecedores e conferentes por rótulos locais e omite notas fiscais e textos livres. A base ainda contém registros de inspeção, datas, códigos de produtos e endereços internos. Revise a autorização da empresa para divulgar esses dados antes de publicar. Um repositório público pode expor seu conteúdo a qualquer pessoa.
