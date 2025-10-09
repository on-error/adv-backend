import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import authMiddleware from '../../middleware/authMiddleware';
import { sendEmail } from '../../lib/emailer';
import { inviteEmailHtml } from '../../constants/emails';
import { WorkspaceManager } from '../../websocket/WorkspaceManager';
import { emailQueue } from '../../services/bullmq';
import { redis } from '../../services/redis';

const router = Router();

router.post('', authMiddleware, async (req, res) => {
  const { name } = req.body;
  const { userId } = req;

  try {
    const cachedWorkspacesKey = `user:${userId}:workspaces`;

    const workspace = await prisma.workspace.create({
      data: { name, userId },
    });

    await prisma.membership.create({
      data: { userId, workspaceId: workspace.id, role: 'ADMIN' },
    });

    WorkspaceManager.getInstance().addWorkspace({
      id: workspace.id,
      name: workspace.name,
      members: new Map(),
      projects: new Map(),
    });
    await redis.del(cachedWorkspacesKey);

    return res.status(200).json({
      message: 'Workspace created successfully',
      workspace,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('', authMiddleware, async (req, res) => {
  const { userId } = req;

  const cachedWorkspacesKey = `user:${userId}:workspaces`;

  try {
    const cachedWorkspaces = await redis.get(cachedWorkspacesKey);
    if (cachedWorkspaces) {
      return res.status(200).json({
        message: 'Workspaces fetched successfully - cached',
        workspaces: JSON.parse(cachedWorkspaces),
      });
    }

    const workspaces = await prisma.workspace.findMany({
      where: { userId, status: 'ACTIVE' },
    });

    await redis.set(
      cachedWorkspacesKey,
      JSON.stringify(workspaces),
      'EX',
      3600
    );

    return res
      .status(200)
      .json({ message: 'Workspaces fetched successfully', workspaces });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/invite', authMiddleware, async (req, res) => {
  const { email } = req.body;
  const { id: workspaceId } = req.params;
  const { userId: currentUserId, name: currentUserName } = req;

  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
    });

    if (!workspace) {
      return res.status(400).json({ error: 'Workspace not found' });
    }

    const membership = await prisma.membership.findFirst({
      where: { workspaceId, userId: currentUserId },
    });

    if (!membership) {
      return res
        .status(400)
        .json({ error: 'You are not a member of this workspace' });
    }

    if (membership.role !== 'ADMIN') {
      return res
        .status(400)
        .json({ error: 'You are not an admin of this workspace' });
    }

    // await sendEmail(
    //   email,
    //   'Invitation to join workspace',
    //   `You are invited to join ${workspace.name} workspace`,
    //   inviteEmailHtml(workspace.name, currentUserName, workspace.id)
    // );

    await emailQueue.add(
      'email',
      {
        to: email,
        subject: 'Invitation to join workspace',
        text: `You are invited to join ${workspace.name} workspace`,
        html: inviteEmailHtml(workspace.name, currentUserName, workspace.id),
      },
      { attempts: 3 }
    );

    return res.status(200).json({ message: 'Invitation sent successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete(
  '/:workspaceId/members/:memberId',
  authMiddleware,
  async (req, res) => {
    const { workspaceId, memberId } = req.params;
    const { userId: currentUserId } = req;

    const cachedWorkspacesKey = `user:${currentUserId}:workspaces`;

    try {
      const membership = await prisma.membership.findUnique({
        where: { id: memberId, workspaceId },
        select: { id: true, userId: true },
      });

      if (!membership) {
        return res.status(400).json({ error: 'Membership not found' });
      }

      await prisma.membership.update({
        where: { id: membership.id },
        data: { status: 'INACTIVE' },
      });

      await redis.del(cachedWorkspacesKey);

      return res
        .status(200)
        .json({ message: 'Member removed successfully from the workspace' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.patch(
  '/:workspaceId/members/:memberId',
  authMiddleware,
  async (req, res) => {
    const { workspaceId, memberId } = req.params;
    const { role } = req.body;
    const { userId: currentUserId } = req;

    const cachedWorkspacesKey = `user:${currentUserId}:workspaces`;

    const error = z
      .object({
        role: z.enum(['ADMIN', 'MEMBER']),
      })
      .parse(req.body);

    if (error) {
      return res.status(400).json({ error: error });
    }

    try {
      const membership = await prisma.membership.findUnique({
        where: { id: memberId, workspaceId },
        select: { id: true, userId: true },
      });

      if (!membership) {
        return res.status(400).json({ error: 'Membership not found' });
      }

      await prisma.membership.update({
        where: { id: membership.id },
        data: { role },
      });

      await redis.del(cachedWorkspacesKey);

      return res
        .status(200)
        .json({ message: 'Member role updated successfully' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
