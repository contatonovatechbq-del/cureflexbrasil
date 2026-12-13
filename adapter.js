// Adapta as funções de /api (estilo req/res) para o formato das Netlify Functions.
module.exports = function wrap(handler) {
  return async (event) => {
    const headers = event.headers || {};
    let body = {};
    if (event.body) {
      try {
        const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
        body = JSON.parse(raw);
      } catch (e) { body = {}; }
    }
    if (!headers['x-forwarded-for'] && headers['x-nf-client-connection-ip']) {
      headers['x-forwarded-for'] = headers['x-nf-client-connection-ip'];
    }
    const req = { method: event.httpMethod, headers, query: event.queryStringParameters || {}, body };
    let statusCode = 200, out = '';
    const outHeaders = { 'Content-Type': 'application/json; charset=utf-8' };
    const res = {
      status(c) { statusCode = c; return res; },
      json(j) { out = JSON.stringify(j); return res; },
      setHeader(k, v) { outHeaders[k] = v; return res; },
      end() { return res; },
    };
    await handler(req, res);
    return { statusCode, headers: outHeaders, body: out };
  };
};
