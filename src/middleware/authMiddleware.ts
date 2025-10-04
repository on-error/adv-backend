import { NextFunction, Request, Response } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { setAuditContext } from './auditLog';

const issuer = 'adv-backend';
const audience = 'adv-backend';

declare global {
  namespace Express {
    interface Request {
      userId: string;
      name: string;
    }
  }
}

const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string, {
      issuer,
      audience,
    }) as JwtPayload;

    if (!decoded) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (decoded.exp && decoded.exp < Date.now() / 1000) {
      return res.status(401).json({ error: 'Token expired' });
    }

    setAuditContext(
      { id: decoded.id, name: decoded.name },
      { ipAddress: req.ip ?? '', userAgent: req.get('User-Agent') ?? '' }
    );

    req.userId = decoded.id;
    req.name = decoded.name;
    next();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export default authMiddleware;
