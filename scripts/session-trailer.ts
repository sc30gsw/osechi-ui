import { sessionTrailerKey } from "#/scripts/git.ts";

export const footer = "🤖 Generated with [Claude Code](https://claude.com/claude-code)";
export const sessionTrailer = `${sessionTrailerKey}: `;
const sessionUrl = /^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+$/;

export type AgentTool = {
  name: string;
  committerEmail: string;
  footer: readonly [line: string, then: RegExp];
  footerText: string;
};

export const claudeCode: AgentTool = {
  name: "Claude Code",
  committerEmail: "noreply@anthropic.com",
  footer: [footer, sessionUrl],
  footerText: `the line "${footer}" and then the session URL, https://claude.ai/code/session_<id>`,
};

export function carriesTheSession(sessions: readonly string[]): boolean {
  return sessions.some((session) => sessionUrl.test(session));
}

export function missingSessionTrailer(label: string, subject: string): string {
  return `The commit ${label} "${subject}", committed as ${claudeCode.committerEmail}, has no "${sessionTrailer}https://claude.ai/code/session_<id>" trailer in the last paragraph of its message, the only one git reads trailers from. End the message of each commit with it after a blank line, as in \`git commit -m "<subject>" -m "${sessionTrailer}<url>"\`, and of each merge, as in \`git merge -m "<subject>" -m "${sessionTrailer}<url>" <branch>\`.`;
}
