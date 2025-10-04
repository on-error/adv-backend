import { Router } from 'express';
import v1Router from './v1';
import { createClient } from 'redis';

const router = Router();

// Basic health check route
router.get('/', (req, res) => {
  res.json({ message: 'Server is running!' });
});

router.use('/v1', v1Router);

export default router;
