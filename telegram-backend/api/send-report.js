const MAX_MESSAGE_LENGTH = 3900;
const MAX_PHOTOS = 3;

function corsHeaders(origin) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || '*';
  return {
    'Access-Control-Allow-Origin': allowedOrigin === '*' ? '*' : origin === allowedOrigin ? origin : allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };
}

function splitMessage(text) {
  const chunks = [];
  const source = String(text || '').trim();
  for(let i = 0; i < source.length; i += MAX_MESSAGE_LENGTH) {
    chunks.push(source.slice(i, i + MAX_MESSAGE_LENGTH));
  }
  return chunks.length ? chunks : ['Rapport Legacy Protocol vide.'];
}

function dataUrlToBlob(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/);
  if(!match) return null;
  const bytes = Uint8Array.from(Buffer.from(match[2], 'base64'));
  return new Blob([bytes], { type: match[1] });
}

async function telegram(method, formDataOrJson) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const url = `https://api.telegram.org/bot${token}/${method}`;
  const isForm = typeof FormData !== 'undefined' && formDataOrJson instanceof FormData;
  const response = await fetch(url, {
    method: 'POST',
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? formDataOrJson : JSON.stringify(formDataOrJson)
  });
  const data = await response.json().catch(() => ({}));
  if(!response.ok || data.ok === false) {
    throw new Error(data.description || `Telegram ${method} failed with ${response.status}`);
  }
  return data;
}

export default async function handler(req, res) {
  const headers = corsHeaders(req.headers.origin);
  Object.entries(headers).forEach(([key, value]) => res.setHeader(key, value));

  if(req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if(req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if(!token || !chatId) {
    res.status(500).json({ error: 'Telegram backend is missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID.' });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const message = String(body.message || '').trim();
    const photos = Array.isArray(body.photos) ? body.photos.slice(0, MAX_PHOTOS) : [];

    for(const chunk of splitMessage(message)) {
      await telegram('sendMessage', {
        chat_id: chatId,
        text: chunk
      });
    }

    for(const photo of photos) {
      const blob = dataUrlToBlob(photo && photo.dataUrl);
      if(!blob) continue;
      const form = new FormData();
      form.append('chat_id', chatId);
      form.append('caption', `Photo ${photo.label || ''} — S${body.week || ''}`.trim());
      form.append('photo', blob, `${photo.label || 'photo'}.jpg`);
      await telegram('sendPhoto', form);
    }

    res.status(200).json({ ok: true, sentPhotos: photos.length });
  } catch(error) {
    res.status(500).json({ error: error.message || 'Unable to send Telegram report.' });
  }
}
