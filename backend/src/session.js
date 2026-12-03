import jwt from 'jsonwebtoken';

export const COOKIE_NAME = 'academey_token';

function readToken(req) {
  // Um Authorization explícito inválido nunca cai silenciosamente no cookie.
  if (req.headers.authorization !== undefined) {
    return /^Bearer ([^\s]+)$/i.exec(req.headers.authorization)?.[1];
  }
  const cookie = (req.headers.cookie ?? '').split(';')
    .map(value => value.trim()).find(value => value.startsWith(COOKIE_NAME + '='));
  if (!cookie) return undefined;
  return decodeURIComponent(cookie.slice(COOKIE_NAME.length + 1));
}

export function requireSession(db, secret) {
  return async (req, res, next) => {
    let id;
    try {
      const token = readToken(req);
      const claims = jwt.verify(token, secret, { algorithms: ['HS256'] });
      id = claims.sub;
      if (typeof id !== 'string' || !/^[1-9]\d{0,18}$/.test(id)
          || BigInt(id) > 9223372036854775807n) throw new Error('Invalid subject');
    } catch {
      return res.status(401).json({ erro: 'Sessão inválida ou expirada. Entre novamente.' });
    }
    try {
      const { rows } = await db.query(`
        SELECT u.id, u.nome, u.matricula, c.nome AS curso
        FROM usuarios u LEFT JOIN cursos c ON c.id = u.curso_id
        WHERE u.id = $1 AND u.ativo = TRUE`, [id]);
      if (!rows[0]) return res.status(401).json({ erro: 'Sessão inválida ou expirada. Entre novamente.' });
      req.usuario = rows[0];
      next();
    } catch (error) { next(error); }
  };
}
