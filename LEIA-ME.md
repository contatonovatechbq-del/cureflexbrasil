# CureFlex: página de venda + checkout PIX (Velani)

## O que tem aqui

- `public/`: o site (página de venda `index.html`, `checkout.html`, `offer.js` e `images/`)
- `api/`: o servidor (gera o PIX, confere pagamento, ups, notificações, Meta)
- `netlify/functions/`: liga o `api/` nas funções da Netlify
- `netlify.toml`: configuração da Netlify (já pronta)

## Como publicar na Netlify

Arrastar a pasta pro "Deploy manually" **não serve**: desse jeito a Netlify só publica os arquivos do site e o servidor do PIX não funciona. Use um destes dois caminhos.

### Opção 1: pelo GitHub (mais fácil)
1. Crie um repositório no GitHub e suba todo o conteúdo desta pasta.
2. Na Netlify: **Add new site › Import an existing project › GitHub** e escolha o repositório.
3. Não mude nada nas configurações de build (o `netlify.toml` já resolve) e clique em **Deploy**.

### Opção 2: pelo terminal (Netlify CLI)
1. Instale o Node.js, depois rode `npm install -g netlify-cli`.
2. Dentro desta pasta: `netlify login` e depois `netlify deploy --prod`.

## Variáveis de ambiente

Na Netlify: **Site configuration › Environment variables › Add a variable**. Depois de adicionar, faça um novo deploy (**Deploys › Trigger deploy**) pra elas valerem.

| Variável | O que colocar |
|---|---|
| `VELANI_SECRET_KEY` | Chave secreta **nova** da Velani (`sk_live_...`). Desative a antiga. |
| `WEBHOOK_URL` | `https://SEU-SITE.netlify.app/api/webhook` (ou o teu domínio + `/api/webhook`) |
| `META_PIXEL_ID` | `1483345716522716` |
| `META_CAPI_TOKEN` | Token **novo** da API de Conversões (Gerenciador de Eventos › pixel › Configurações › Gerar token) |
| `TELEGRAM_BOT_TOKEN` | Token do bot do Telegram (do @BotFather) |
| `TELEGRAM_CHAT_ID` | ID do teu chat com o bot |
| `DISCORD_WEBHOOK_URL` | Opcional, no lugar do Telegram: URL do webhook de um canal do Discord |

### Telegram em 2 minutos
1. No Telegram, fale com **@BotFather**, mande `/newbot` e siga os passos. Ele te dá o **token**.
2. Mande qualquer mensagem pro teu bot novo.
3. Abra no navegador `https://api.telegram.org/botSEU_TOKEN/getUpdates` e procure `"chat":{"id":` . Esse número é o **TELEGRAM_CHAT_ID**.

## Testar depois de publicar
1. Abra o site, escolha uma oferta e gere um PIX. Deve chegar a mensagem "🟡 NOVO PEDIDO" no Telegram.
2. Pague um PIX de valor baixo (ex.: 1 joelheira). Deve chegar "✅ FRONT PAGO", a tela deve ir pros ups e a compra deve aparecer no Gerenciador de Eventos do Meta.
3. No painel da Velani a transação aparece como **FRONT**, e os ups como **UP1…UP8**.

## Onde mudar as coisas
- **Preços das ofertas:** `api/_velani.js` (KITS) **e** `public/offer.js` (o que aparece na tela). Mude nos dois.
- **Order bumps e ups:** `api/_velani.js` (valor cobrado) e `public/checkout.html` (texto e preço na tela).
- **Frete por estado:** `api/_velani.js` (FRETE_PADRAO e FRETE_POR_UF). Hoje está grátis pra todos.
- **Fotos dos ups:** coloque em `public/images/` com o nome `up-prioritario.webp`, `up-bolsa.webp`, `up-compressa.webp`, `up-massageador.webp`, `up-palmilha.webp`, `up-meia.webp`, `up-tornozeleira.webp`, `up-kinesio.webp`.
