import { Router } from 'express';
import authMiddleware from '../../middleware/authMiddleware';
import { prisma } from '../../lib/prisma';

const router = Router();

router.get('/dashboard', authMiddleware, async (req, res) => {
  const activeProjectsCount = await prisma.project.count({
    where: {
      status: 'ACTIVE',
    },
  });
  const pendingTasksCount = await prisma.task.count({
    where: {
      taskStatus: 'TODO',
      status: 'ACTIVE',
    },
  });

  const activeWorkspacesCount = await prisma.workspace.count({
    where: {
      status: 'ACTIVE',
    },
  });

  const tasksCompletedTodayCount = await prisma.task.count({
    where: {
      taskStatus: 'COMPLETED',
      status: 'ACTIVE',
      updatedAt: {
        gte: new Date(new Date().setHours(0, 0, 0, 0)),

        lte: new Date(new Date().setHours(23, 59, 59, 999)),
      },
    },
  });

  res.status(200).json({
    stats: {
      activeProjects: activeProjectsCount,
      pendingTasks: pendingTasksCount,
      totalWorkspaces: activeWorkspacesCount,
      completedToday: tasksCompletedTodayCount,
    },
    message: 'Dashboard fetched successfully',
  });
});

export default router;
