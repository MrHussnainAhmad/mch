const mutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function normalizeOrigin(value) {
  if (!value) return '';
  return String(value).replace(/\/+$/, '').toLowerCase();
}

function requireSameOriginForCookieAuth(clientUrl) {
  const allowedOrigin = normalizeOrigin(clientUrl);

  return function csrfGuard(req, res, next) {
    if (!mutatingMethods.has(req.method)) return next();
    if (req.path === '/api/lemon-webhook') return next();

    const hasCookieAuth = Boolean(req.cookies?.authToken);
    const hasBearerAuth = typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ');
    if (!hasCookieAuth || hasBearerAuth) return next();

    const origin = normalizeOrigin(req.headers.origin);
    const referer = normalizeOrigin(req.headers.referer);

    if (origin && origin === allowedOrigin) return next();
    if (!origin && referer && referer.startsWith(`${allowedOrigin}/`)) return next();

    return res.status(403).json({ message: 'CSRF protection: invalid request origin' });
  };
}

module.exports = { requireSameOriginForCookieAuth };

