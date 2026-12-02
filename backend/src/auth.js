import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { COOKIE_NAME } from './session.js';
const EXPIRES_IN_SECONDS = 2 * 60 * 60; // 2 horas
const BCRYPT_COST = 12;

// Hash fictício: comparado quando o usuário não existe, para que o tempo de resposta
// seja parecido e não revele se a matrícula/e-mail está cadastrado (timing attack).
const DUMMY_HASH = bcrypt.hashSync('senha-ficticia-nao-usada', BCRYPT_COST);

// Máx. 5 tentativas FALHAS por IP a cada 15 minutos.
function createLoginLimiter() { return rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({ erro: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' }),
}); }

// bcrypt só considera os 72 primeiros bytes; limitamos para evitar surpresas.
const loginSchema = z.object({
  login: z.string().trim().min(1, 'Informe sua matrícula ou e-mail.').max(254),
  senha: z.string().min(1, 'Informe sua senha.').max(72),
  lembrar: z.boolean().optional().default(false),
});

const SQL_USUARIO = `
  SELECT u.id, u.nome, u.matricula, u.senha_hash, u.ativo, c.nome AS curso
    FROM usuarios u
    LEFT JOIN cursos c ON c.id = u.curso_id
   WHERE u.matricula = $1 OR lower(u.email) = lower($1)
   LIMIT 1`;

export function createAuthRouter(db, jwtSecret, production) {
  const router = Router();
  router.post('/login', createLoginLimiter(), async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        erro: 'Dados inválidos.',
        campos: parsed.error.flatten().fieldErrors,
      });
    }
    const { login, senha, lembrar } = parsed.data;

    try {
      // Query parametrizada ($1): o valor nunca é concatenado ao SQL.
      const { rows } = await db.query(SQL_USUARIO, [login]);
      const usuario = rows[0];

      // Sempre executa um compare, mesmo sem usuário.
      const senhaOk = await bcrypt.compare(senha, usuario?.senha_hash ?? DUMMY_HASH);

      if (!usuario || !usuario.ativo || !senhaOk) {
        // Mensagem genérica: não diz se o erro foi na matrícula ou na senha.
        return res.status(401).json({ erro: 'Matrícula, e-mail ou senha incorretos.' });
      }

      const token = jwt.sign(
        { sub: String(usuario.id), matricula: usuario.matricula },
        jwtSecret,
        { algorithm: 'HS256', expiresIn: EXPIRES_IN_SECONDS },
      );

      // Falha ao registrar o último login não deve impedir o acesso.
      db.query('UPDATE usuarios SET ultimo_login = now() WHERE id = $1', [usuario.id])
        .catch((e) => console.error('Falha ao atualizar ultimo_login:', e.message));

      // "Lembrar sessão" marcado: cookie persistente (dura o tempo do token).
      // Desmarcado: cookie de sessão, apagado quando o navegador fecha.
      res.cookie(COOKIE_NAME, token, {
        httpOnly: true,
        secure: production,
        sameSite: 'strict',
        path: '/',
        ...(lembrar ? { maxAge: EXPIRES_IN_SECONDS * 1000 } : {}),
      });

      return res.json({
        token,
        expiresIn: EXPIRES_IN_SECONDS,
        usuario: { nome: usuario.nome, matricula: usuario.matricula, curso: usuario.curso },
      });
    } catch (err) {
      console.error('Erro no login:', err.message);
      return res.status(500).json({ erro: 'Erro interno. Tente novamente em instantes.' });
    }
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    res.status(204).end();
  });

  return router;
}
