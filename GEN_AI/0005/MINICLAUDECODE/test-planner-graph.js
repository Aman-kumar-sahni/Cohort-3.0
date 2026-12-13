import { createPlannerGraph } from "./src/graph/planner.graph.js";

async function main() {
  const planner = createPlannerGraph();

  const result = await planner.invoke({
    request: `
Delete all unnecessary files from my project.    `,
  });

  console.log("\n========== TASK PLAN ==========\n");

  console.log("GOAL:", result.plan.goal);

  console.log("\nSUMMARY:");
  console.log(result.plan.summary);

  console.log("\nEXECUTION STEPS:");

  for (const step of result.plan.steps) {
    console.log(`\nStep ${step.id}: ${step.title}`);

    console.log("Description:", step.description);

    console.log("Suggested Tool:", step.suggestedTool);

    console.log("Dependencies:", step.dependsOn);

    console.log("Approval Required:", step.requiresApproval);

    console.log("Risk:", step.riskLevel);
  }

  console.log("\nASSUMPTIONS:");
  console.log(result.plan.assumptions);

  console.log("\nQUESTIONS:");
  console.log(result.plan.questions);
}

main().catch(console.error);