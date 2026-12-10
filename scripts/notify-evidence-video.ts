import { deliver, noticeOf } from "#/scripts/evidence-video-notice.ts";

async function main(env: NodeJS.ProcessEnv): Promise<number> {
  const notice = noticeOf(env);
  if (notice.kind === "skip") {
    console.log(notice.reason);
    return 0;
  }
  if (notice.kind === "refused") {
    for (const problem of notice.problems) console.error(problem);
    return 2;
  }
  const problems = await deliver(notice, fetch);
  if (problems.length > 0) {
    for (const problem of problems) console.error(problem);
    return 1;
  }
  console.log(`Told the webhook about pull request ${notice.event.pr} (${notice.event.action}).`);
  return 0;
}

process.exitCode = await main(process.env);
