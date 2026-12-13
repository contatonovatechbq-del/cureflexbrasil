// Manda os dados do pedido pra ti (Telegram e/ou Discord), já que no painel da Velani fica só FRONT / UP.
// Configure nas variáveis de ambiente da Netlify:
//   TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID   (bot do Telegram)
//   DISCORD_WEBHOOK_URL                     (webhook de um canal do Discord)
// Se nenhum estiver configurado, os dados só ficam nos logs da Netlify.
async function notify(text) {
  console.log('NOTIFICAÇÃO\n' + text);
  const jobs = [];
  const tg = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (tg && chat) {
    jobs.push(fetch(`https://api.telegram.org/bot${tg}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    }));
  }
  const dc = process.env.DISCORD_WEBHOOK_URL;
  if (dc) {
    jobs.push(fetch(dc, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text.slice(0, 1900) }),
    }));
  }
  const results = await Promise.allSettled(jobs);
  results.forEach((r) => { if (r.status === 'rejected') console.error('Falha ao notificar', r.reason); });
}

const brl = (c) => 'R$ ' + (c / 100).toFixed(2).replace('.', ',');

module.exports = { notify, brl };
