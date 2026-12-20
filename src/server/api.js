import { allowedHost, hostOf } from './origin.js';
import { toolCatalog } from './tools.js';

function sendJSON(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

export function createApiMiddleware(config) {
  return function api(req, res, next) {
    const path = req.url.split('?')[0];
    if (!path.startsWith('/api/')) return next();

    /**
     * The name the request was sent to is checked on every route, whatever the
     * method, so a DNS-rebinding page cannot use this API either.
     */
    if (!allowedHost(hostOf(req), config.allowedHosts)) {
      console.warn(`api: refused ${req.method} ${path} — host ${hostOf(req) ?? 'none'} is not this machine`
        + ' (add it to ALLOWED_HOSTS if it is)');
      return sendJSON(res, 403, { error: 'that host is not this machine' });
    }

    if (path === '/api/config' && req.method === 'GET') {
      return sendJSON(res, 200, {
        models: config.models,
        model: config.defaultModel,
        voices: config.voices,
        voice: config.defaultVoice,
        tools: {
          web_search: config.tools.webSearch,
          x_search: config.tools.xSearch,
          memory: config.tools.memory,
          mcp: config.tools.mcpServers.map((s) => s.server_label),
        },
        /** What the page may switch off for its own call, and what to call it. */
        switches: toolCatalog(config.tools),
        ready: Boolean(config.apiKey),
      });
    }

    sendJSON(res, 404, { error: `no route for ${req.method} ${path}` });
  };
}
