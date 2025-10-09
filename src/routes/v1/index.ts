import { Router } from 'express';
import userRouter from './user';
import workspaceRouter from './workspace';
import projectsRouter from './projects';
import fileRouter from './file';
import auditLogsRouter from './auditLogs';
import metricsRouter from './metrics';

const router = Router();

router.use('/user', userRouter);
router.use('/workspaces', workspaceRouter);
router.use('/projects', projectsRouter);
router.use('/files', fileRouter);
router.use('/audit-logs', auditLogsRouter);
router.use('/metrics', metricsRouter);

export default router;
