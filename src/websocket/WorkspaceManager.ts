import { prisma } from '../lib/prisma';
import { WORKSPACE_EVENTS } from './constants';
import { User, UserManager } from './UserManager';

enum EnumTaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

type Project = {
  id: string;
  name: string;
  members: Map<string, User>;
  tasks: Map<string, Task>;
};

type Task = {
  id: string;
  name: string;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
};

type Workspace = {
  id: string;
  name: string;
  members: Map<string, User>;
  projects: Map<string, Project>;
};

export class WorkspaceManager {
  public workspaces: Map<string, Workspace>;
  public static instance: WorkspaceManager;

  private constructor() {
    this.workspaces = new Map();
  }

  public static getInstance() {
    if (!WorkspaceManager.instance) {
      WorkspaceManager.instance = new WorkspaceManager();
    }
    return WorkspaceManager.instance;
  }

  private async loadWorkspaceFromDB(workspaceId: string) {
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        projects: {
          where: { status: 'ACTIVE' },
          include: {
            tasks: {
              where: { status: 'ACTIVE' },
              select: {
                id: true,
                title: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!workspace) {
      return;
    }

    this.workspaces.set(workspaceId, {
      id: workspaceId,
      name: workspace.name,
      members: new Map(),
      projects: new Map(
        workspace.projects.map((project) => {
          return [
            project.id,
            {
              id: project.id,
              name: project.name,
              members: new Map(),
              tasks: new Map(
                project.tasks.map((task) => [
                  task.id,
                  {
                    id: task.id,
                    name: task.title,
                    status: task.status as EnumTaskStatus,
                  },
                ])
              ),
            },
          ];
        })
      ),
    });

    return workspace;
  }

  public addWorkspace(workspace: Workspace) {
    this.workspaces.set(workspace.id, workspace);
    this.broadcastToWorkspace(
      workspace.id,
      WORKSPACE_EVENTS.WORKSPACE_CREATED,
      workspace
    );
  }

  public async addUserToWorkspace(workspaceId: string, user: User) {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      await this.loadWorkspaceFromDB(workspaceId);
    }
    this.workspaces.get(workspaceId)?.members.set(user.id, user);
    this.broadcastToWorkspace(
      workspaceId,
      WORKSPACE_EVENTS.USER_JOINED_WORKSPACE,
      user
    );
  }

  public removeFromWorkspace(workspaceId: string, user: User) {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      return;
    }
    this.workspaces.get(workspaceId)?.members.delete(user.id);
    this.broadcastToWorkspace(
      workspaceId,
      WORKSPACE_EVENTS.USER_LEFT_WORKSPACE,
      user
    );
  }

  public addProjectToWorkspace(workspaceId: string, project: Project) {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      return;
    }
    this.workspaces.get(workspaceId)?.projects.set(project.id, project);
    this.broadcastToWorkspace(
      workspaceId,
      WORKSPACE_EVENTS.PROJECT_CREATED,
      project
    );
  }

  public removeProjectFromWorkspace(workspaceId: string, project: Project) {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      return;
    }
    this.workspaces.get(workspaceId)?.projects.delete(project.id);
    this.broadcastToWorkspace(
      workspaceId,
      WORKSPACE_EVENTS.PROJECT_DELETED,
      project
    );
  }

  public addTaskToProject(workspaceId: string, projectId: string, task: Task) {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      return;
    }
    this.workspaces
      .get(workspaceId)
      ?.projects.get(projectId)
      ?.tasks.set(task.id, task);
    this.broadcastToWorkspace(workspaceId, WORKSPACE_EVENTS.TASK_CREATED, {
      projectId,
      task,
    });
  }

  public updateTaskStatusInProject(
    workspaceId: string,
    projectId: string,
    task: Task
  ) {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      return;
    }

    if (!workspace.projects.get(projectId)) {
      return;
    }

    this.workspaces
      .get(workspaceId)
      ?.projects.get(projectId)
      ?.tasks.set(task.id, {
        id: task.id,
        name: task.name,
        status: task.status,
      });
    this.broadcastToWorkspace(workspaceId, WORKSPACE_EVENTS.TASK_UPDATED, {
      projectId,
      task,
    });
  }

  public removeTaskFromProject(
    workspaceId: string,
    projectId: string,
    taskId: string
  ) {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      return;
    }
    this.workspaces
      .get(workspaceId)
      ?.projects.get(projectId)
      ?.tasks.delete(taskId);
    this.broadcastToWorkspace(workspaceId, WORKSPACE_EVENTS.TASK_DELETED, {
      projectId,
      taskId,
    });
  }

  public broadcastToWorkspace(workspaceId: string, event: string, data: any) {
    const workspace = this.workspaces.get(workspaceId);
    if (!workspace) {
      return;
    }
    workspace.members.forEach((member) => {
      member.socket.emit(event, data);
    });
  }

  public sendEventBackToUser(userId: string, event: string, data: any) {
    const user = UserManager.getInstance().getUser(userId);
    if (!user) {
      return;
    }
    user.socket.emit(event, data);
  }
}
