import { Router } from 'express';
import authMiddleware from '../../middleware/authMiddleware';
import { prisma } from '../../lib/prisma';
import z from 'zod';
import { WorkspaceManager } from '../../websocket/WorkspaceManager';
import { redis } from '../../services/redis';

const router = Router();

const getCachedProjectKey = (projectId: string) => `project:${projectId}`;
const getCachedProjectTasksKey = (projectId: string) => `project:${projectId}:tasks`;
const getWorkspaceProjectsKey = (workspaceId: string) => `workspace:${workspaceId}:projects`;

router.post('', authMiddleware, async (req, res) => {
  const { name, description, workspaceId } = req.body;
  const cachedProjectsKey = getWorkspaceProjectsKey(workspaceId);

  const schema = z
    .object({
      name: z.string().min(1),
      description: z.string().optional(),
      workspaceId: z.string().min(1),
    })

  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  try {
    const project = await prisma.project.create({
      data: { name, description, workspaceId },
    });

    WorkspaceManager.getInstance().addProjectToWorkspace(workspaceId, {
      id: project.id,
      name: project.name,
      members: new Map(),
      tasks: new Map(),
    });

    await redis.del(cachedProjectsKey);

    return res
      .status(200)
      .json({ message: 'Project created successfully', project });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/workspace/:workspaceId', authMiddleware, async (req, res) => {
  const { workspaceId } = req.params;

  const cachedProjectsKey = getWorkspaceProjectsKey(workspaceId);

  try {
    const cachedProjects = await redis.get(cachedProjectsKey);
    if (cachedProjects) {
      console.log('returing projects from cache', cachedProjects);
      return res.status(200).json({
        message: 'Projects fetched successfully - cached',
        projects: JSON.parse(cachedProjects),
      });
    }

    const projects = await prisma.project.findMany({
      where: { workspaceId, status: 'ACTIVE' },
    });

    await redis.set(cachedProjectsKey, JSON.stringify(projects), 'EX', 3600);

    return res
      .status(200)
      .json({ message: 'Projects fetched successfully', projects });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:projectId', authMiddleware, async (req, res) => {
  const { projectId } = req.params;
  const { userId } = req;

  const cachedProjectKey = getWorkspaceProjectsKey(projectId);

  try {
    const cachedProject = await redis.get(cachedProjectKey);
    if (cachedProject) {
      return res.status(200).json({
        message: 'Project fetched successfully',
        project: JSON.parse(cachedProject),
      });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        tasks: {
          where: { status: 'ACTIVE' },
          include: {
            assignee: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    await redis.set(cachedProjectKey, JSON.stringify(project), 'EX', 3600);

    return res
      .status(200)
      .json({ message: 'Project fetched successfully', project });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:projectId/tasks', authMiddleware, async (req, res) => {
  const { projectId } = req.params;
  const { userId } = req;
  const { title, description, assignedTo, dueDate, workspaceId } = req.body;
  const cachedProjectKey = getWorkspaceProjectsKey(projectId);
  const cachedTaskKey = getCachedProjectTasksKey(projectId);

  const schema = z
    .object({
      title: z.string().min(1),
      description: z.string().optional(),
      assignedTo: z.string().min(1),
      dueDate: z.string().optional(),
      workspaceId: z.string().min(1),
    })
    const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  const date = new Date(dueDate);
  try {
    const task = await prisma.task.create({
      data: { title, description, assignedTo, dueDate: date, projectId },
    });

    WorkspaceManager.getInstance().addTaskToProject(workspaceId, projectId, {
      id: task.id,
      name: task.title,
      status: task.taskStatus,
    });

    await redis.del(cachedProjectKey);
    await redis.del(cachedTaskKey);

    return res.status(200).json({ message: 'Task created successfully', task });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/tasks/:taskId', authMiddleware, async (req, res) => {
  const { taskId } = req.params;
  const { userId } = req;
  // update only the fields that are provided
  const { title, description, assignedTo, dueDate, workspaceId, taskStatus } = req.body;

  const schema = z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      assignedTo: z.string().optional(),
      dueDate: z.string().optional(),
      workspaceId: z.string().min(1),
      taskStatus: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).optional(),
    })
    const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  try {
    const tasks = await prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!tasks) {
      return res.status(400).json({ error: 'Task not found' });
    }

    const cachedProjectKey = getWorkspaceProjectsKey(tasks.projectId);
    const cachedTaskKey = getCachedProjectTasksKey(tasks.projectId);

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        title: title ?? tasks.title,
        description: description ?? tasks.description,
        assignedTo: assignedTo ?? tasks.assignedTo,
        dueDate: dueDate ?? tasks.dueDate,
        taskStatus: taskStatus ?? tasks.taskStatus,
      },
    });

    WorkspaceManager.getInstance().updateTaskStatusInProject(
      workspaceId,
      tasks.projectId,
      {
        id: updatedTask.id,
        name: updatedTask.title,
        status: updatedTask.taskStatus,
      }
    );

    await redis.del(cachedTaskKey);
    await redis.del(cachedProjectKey);

    return res
      .status(200)
      .json({ message: 'Task updated successfully', updatedTask });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/tasks/:taskId', authMiddleware, async (req, res) => {
  const { taskId } = req.params;
  const { userId } = req;
  const cachedTaskKey = getCachedProjectTasksKey(taskId);

  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, projectId: true },
    });

    if (!task) {
      return res.status(400).json({ error: 'Task not found' });
    }

    const cachedProjectKey = getWorkspaceProjectsKey(task.projectId);

    const project = await prisma.project.findUnique({
      where: { id: task.projectId },
      select: { workspaceId: true },
    });

    if (!project) {
      return res.status(400).json({ error: 'Project not found' });
    }

    await prisma.task.update({
      where: { id: taskId },
      data: { status: 'INACTIVE' },
    });

    WorkspaceManager.getInstance().removeTaskFromProject(
      project.workspaceId,
      task.projectId,
      task.id
    );

    await redis.del(cachedTaskKey);
    await redis.del(cachedProjectKey);

    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:projectId/tasks', authMiddleware, async (req, res) => {
  const { projectId } = req.params;
  const cachedTaskKey = getCachedProjectTasksKey(projectId);

  try {
    const cachedTask = await redis.get(cachedTaskKey);
    if (cachedTask) {
      return res.status(200).json({
        message: 'Tasks fetched successfully',
        tasks: JSON.parse(cachedTask),
      });
    }

    const tasks = await prisma.task.findMany({
      where: { projectId: projectId, status: 'ACTIVE' },
    });

    await redis.set(cachedTaskKey, JSON.stringify(tasks), 'EX', 3600);

    return res
      .status(200)
      .json({ message: 'Tasks fetched successfully', tasks });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
