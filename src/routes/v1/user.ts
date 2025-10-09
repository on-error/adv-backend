import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import bcrypt from 'bcrypt';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const issuer = 'adv-backend';
const audience = 'adv-backend';

router.get('/', (req, res) => {
  res.json({ message: 'User route' });
});

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    // The original code misuses zod's .parse, which throws on error instead of returning an error object.
    // To properly handle validation errors, use .safeParse and check the result:
    const schema = z.object({
      name: z.string().min(1),
      email: z.string().email(),
      password: z.string().min(8),
    });

    const result = schema.safeParse(req.body);

    if (!result.success) {
      // result.error contains detailed validation errors
      return res.status(400).json({ error: result.error });
    }

    await prisma.user.create({
      data: {
        name,
        email,
        password: await bcrypt.hash(password, 10),
      },
    });

    return res
      .status(200)
      .json({ message: 'User signed up successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const schema = z
      .object({
        email: z.string().email(),
        password: z.string().min(8),
      })

    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, role: 'USER', name: user.name },
      process.env.JWT_SECRET as string,
      { expiresIn: '7d', issuer, audience }
    );

    const refreshToken = jwt.sign(
      { id: user.id, name: user.name },
      process.env.JWT_SECRET_REFRESH as string,
      { expiresIn: '30d', issuer, audience }
    );

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    return res.status(200).json({
      message: 'User logged in successfully',
      user,
      token,
      refreshToken,
      tokenExpiresIn: 7 * 24 * 60 * 60 * 1000,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/refresh-token', async (req, res) => {
  try {
    const { token } = req.body;

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET_REFRESH as string,
      {
        issuer,
        audience,
      }
    ) as JwtPayload;

    const user = await prisma.user.findFirst({
      where: { refreshToken: token },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid refresh token' });
    }

    if (decoded.exp && decoded.exp < Date.now() / 1000) {
      return res.status(400).json({ error: 'Invalid refresh token' });
    }

    const newToken = jwt.sign(
      { id: user.id, role: 'USER', name: user.name },
      process.env.JWT_SECRET as string,
      { expiresIn: '7d', issuer, audience }
    );

    const newRefreshToken = jwt.sign(
      { id: user.id, role: 'USER', name: user.name },
      process.env.JWT_SECRET_REFRESH as string,
      { expiresIn: '30d', issuer, audience }
    );

    return res.status(200).json({
      message: 'Token refreshed successfully',
      token: newToken,
      refreshToken: newRefreshToken,
      tokenExpiresIn: 7 * 24 * 60 * 60 * 1000,
      refreshTokenExpiresIn: 30 * 24 * 60 * 60 * 1000,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
