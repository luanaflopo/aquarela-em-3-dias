# Aquarela em 3 dias

Curso de aquarela com 1 hora por dia. É um site estático: não usa IA, servidor nem banco de dados, e não gasta créditos.

## Mudar os textos

1. Abra `site/conteudo.js` aqui no GitHub.
2. Toque no lápis (Edit this file) e altere o texto entre aspas.
3. Toque em **Commit changes**.

Com o Render e a Cloudflare ligados a este repositório, os sites se atualizam sozinhos após cada commit.
Se algo quebrar, abra **History** no arquivo e copie de volta a versão anterior.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `site/conteudo.js` | Aulas, exercícios, quiz e glossário |
| `site/index.html` | Visual e funcionamento. As cores ficam no começo, em `:root` |
| `site/icone-*.png` | Ícone do app |
| `site/sw.js` | Faz o app abrir sem internet |
| `wrangler.jsonc` | Configuração da Cloudflare |

## Hospedagem

- **Render:** Static Site, build `echo ok`, pasta `site`.
- **Cloudflare:** Workers, comando de deploy `npx wrangler deploy`.

O progresso fica salvo em cada aparelho e em cada endereço. Para levar de um para outro, use **Levar para outro aparelho**, na Visão geral.
