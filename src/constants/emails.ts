export const inviteEmailHtml = (
  workspaceName: string,
  currentUserName: string,
  workspaceId: string
) => {
  // beautiful html email with css and javascript for send invite email
  return `
    <h1>Invitation to join ${workspaceName} workspace</h1>
    <p>You are invited to join ${workspaceName} workspace by ${currentUserName}</p>
    <a href="${process.env.FRONTEND_URL}/join-workspace?workspaceId=${workspaceId}">Join Workspace</a>
  `;
};
