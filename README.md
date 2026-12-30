# Aquarela em 3 dias

Curso de aquarela com 1 hora por dia. Não usa IA nem gasta créditos. A entrada com o Google guarda o progresso no Drive de cada pessoa.

## Mudar os textos

1. Abra `site/conteudo.js` aqui no GitHub.
2. Toque no lápis (Edit this file) e altere o texto entre aspas.
3. Toque em **Commit changes**.

O Render atualiza o site sozinho após cada commit, e o endereço da Cloudflare mostra a mesma versão.
Se algo quebrar, abra **History** no arquivo e copie de volta a versão anterior.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `site/conteudo.js` | Aulas, exercícios, quiz e glossário |
| `site/index.html` | Visual e funcionamento. As cores ficam no começo, em `:root` |
| `site/icone-*.png` | Ícone do app |
| `site/sw.js` | Faz o app abrir sem internet |
| `worker/index.js` | Entrada com o Google e backup no Drive. Não se atualiza pelo GitHub: use `npx wrangler deploy` |
| `wrangler.jsonc` | Configuração da Cloudflare |

## Hospedagem

- **Endereço do curso:** https://professor-particular.luanaflopo.workers.dev
- **Render:** Static Site, build `echo ok`, pasta `site`. Quem abre o endereço do Render é levado ao da Cloudflare.
- **Cloudflare:** Worker `professor-particular`. Variável `FRONT` = endereço do Render, sem barra no fim. Segredos: `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.
- **Google Cloud:** cliente OAuth do tipo aplicativo da Web, com o URI de redirecionamento `https://professor-particular.luanaflopo.workers.dev/api/volta`.

Trocar o `GOOGLE_CLIENT_SECRET` desconecta todos os aparelhos; basta entrar de novo.
