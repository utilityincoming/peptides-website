import { execFileSync } from "node:child_process";

// Local-only audit. Report counts, not addresses or commit IDs.
try {
  const log = execFileSync("git", ["log", "--all", "--format=%ae%x09%ce"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    maxBuffer: 16 * 1024 * 1024,
  });
  const commits = log.trim().split("\n").filter(Boolean);
  const isNoreply = (email: string) =>
    /^(?:[^@]+@users\.noreply\.github\.com|noreply@github\.com)$/i.test(email.trim());
  const flagged = commits.filter((line) => line.split("\t").some((email) => !isNoreply(email))).length;
  console.log(`Checked ${commits.length} commits reachable from local refs.`);
  console.log(`${flagged} commit(s) have an author or committer email outside GitHub's noreply patterns.`);
  console.log("Review privately. Noreply addresses still identify a GitHub account; this check does not prove anonymity.");
} catch {
  console.error("Unable to inspect Git history. Run from a full local clone.");
  process.exitCode = 1;
}
