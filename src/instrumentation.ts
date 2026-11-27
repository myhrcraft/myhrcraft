/** Runs once when a server instance starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const { productionProblems } = await import("@/lib/env");
  const problems = productionProblems(process.env);
  for (const problem of problems) {
    const line = `[env] ${problem.level}: ${problem.message}`;
    if (problem.level === "error") console.error(line);
    else console.warn(line);
  }
  if (problems.some((problem) => problem.level === "error")) {
    throw new Error("MYHRCRAFT will not start with unsafe settings. See the [env] lines above.");
  }
}
