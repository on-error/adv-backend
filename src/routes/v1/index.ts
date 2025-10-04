import { Router } from 'express';
import userRouter from './user';
import workspaceRouter from './workspace';
import projectsRouter from './projects';
import fileRouter from './file';

const router = Router();

router.use('/user', userRouter);
router.use('/workspaces', workspaceRouter);
router.use('/projects', projectsRouter);
router.use('/files', fileRouter);

export default router;
