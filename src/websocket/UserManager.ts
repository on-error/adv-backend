import { Socket } from 'socket.io';
import { WORKSPACE_EVENTS } from './constants';
import { WorkspaceManager } from './WorkspaceManager';

export type User = {
  id: string;
  name: string;
  email: string;
  socket: Socket;
};

export class UserManager {
  public users: Map<string, User>;
  private static instance: UserManager;

  private constructor() {
    this.users = new Map();
  }

  private initiHandlers(socket: Socket) {
    socket.on(WORKSPACE_EVENTS.USER_JOINED_WORKSPACE, (data) => {
      const user = this.users.get(data.userId);
      if (!user) {
        console.log(WORKSPACE_EVENTS.USER_JOINED_WORKSPACE, 'no user found');
        return;
      }
      WorkspaceManager.getInstance().addUserToWorkspace(data.workspaceId, user);
    });

    socket.on(WORKSPACE_EVENTS.USER_LEFT_WORKSPACE, (data) => {
      const user = this.users.get(data.userId);
      if (!user) {
        console.log(WORKSPACE_EVENTS.USER_LEFT_WORKSPACE, 'no user found');
        return;
      }
      WorkspaceManager.getInstance().removeFromWorkspace(
        data.workspaceId,
        user
      );
    });
  }

  public static getInstance() {
    if (!UserManager.instance) {
      UserManager.instance = new UserManager();
    }
    return UserManager.instance;
  }

  public addUser(user: User) {
    this.users.set(user.id, user);
  }

  public removeUser(userId: string) {
    this.users.delete(userId);
  }

  public getUser(userId: string) {
    return this.users.get(userId);
  }
}
