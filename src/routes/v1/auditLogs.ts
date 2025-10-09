import { Router } from 'express';
import authMiddleware from '../../middleware/authMiddleware';
import { prisma } from '../../lib/prisma';

const router = Router();

router.get('/', authMiddleware, async (req, res) => {
  const { page, limit } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const auditLogs = await prisma.auditLog.findMany({
    skip,
    take: Number(limit),
    orderBy: {
      createdAt: 'desc',
    },
  });
  res.json({ auditLogs, logs: 'Audit logs fetched successfully' });
});

export default router;
