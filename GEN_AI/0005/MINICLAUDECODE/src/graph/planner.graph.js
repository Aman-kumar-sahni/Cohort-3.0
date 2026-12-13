import {
  StateGraph,
  Annotation,
  START,
  END,
} from "@langchain/langgraph";

import {
  SystemMessage,
  HumanMessage,
} from "@langchain/core/messages";

import { z } from "zod";

import  llm  from "../config/llm.js";

// 1. Define allowed tools
const AvailableToolSchema = z.enum([
  "list_files",
  "read_file",
  "search_files",
  "create_file",
  "create_folder",
  "update_file",
  "delete_file",
  "delete_folder",
  "none",
]);

// 2. Define individual task schema
const PlanStepSchema = z.object({
  id: z.number().int().positive(),

  title: z.string(),

  description: z.string(),

  suggestedTool: AvailableToolSchema,

  dependsOn: z.array(z.number().int().positive()),

  requiresApproval: z.boolean(),

  riskLevel: z.enum([
    "low",
    "medium",
    "high",
  ]),
});

// 3. Define complete plan schema
const PlanSchema = z.object({
  goal: z.string(),

  summary: z.string(),

  steps: z.array(PlanStepSchema).min(1).max(10),

  assumptions: z.array(z.string()),

  questions: z.array(z.string()),
});

// 4. Planner system instructions
const plannerInstructions = `
You are Sastra's task planning engine.

Your responsibility is to convert complex user requests
into small, logical and actionable steps.

Rules:

1. Understand the complete user request.
2. Break complex tasks into smaller steps.
3. Arrange steps in logical execution order.
4. Add dependencies using step IDs.
5. Select the most suitable filesystem tool.
6. Use "none" if no filesystem tool is required.
7. Mark requiresApproval true for operations that
   create, update or delete files or folders.
8. Assign an appropriate risk level.
9. Never claim that a task has been completed.
10. Do not execute tools or modify files.
11. Avoid unnecessary steps.
12. If important information is missing, add questions.

Return only the structured plan.
`;

// 5. Structured planner model
const plannerModel = llm.withStructuredOutput(PlanSchema);

// 6. Validate dependencies
function validatePlan(plan) {
  const ids = new Set(
    plan.steps.map((step) => step.id)
  );

  if (ids.size !== plan.steps.length) {
    throw new Error("Duplicate step IDs found.");
  }

  for (const step of plan.steps) {
    for (const dependency of step.dependsOn) {
      if (!ids.has(dependency)) {
        throw new Error(
          `Step ${step.id} has an invalid dependency: ${dependency}`
        );
      }

      if (dependency === step.id) {
        throw new Error(
          `Step ${step.id} cannot depend on itself.`
        );
      }
    }
  }

  // Detect circular dependencies
  const visited = new Set();
  const visiting = new Set();

  function detectCycle(id) {
    if (visiting.has(id)) {
      throw new Error("Circular dependency detected.");
    }

    if (visited.has(id)) return;

    visiting.add(id);

    const step = plan.steps.find(
      (item) => item.id === id
    );

    for (const dependency of step.dependsOn) {
      detectCycle(dependency);
    }

    visiting.delete(id);
    visited.add(id);
  }

  for (const step of plan.steps) {
    detectCycle(step.id);
  }

  return plan;
}

// 7. Planner state
const PlannerState = Annotation.Root({
  request: Annotation(),
  plan: Annotation(),
});

// 8. Planner node
async function plannerNode(state) {
  const result = await plannerModel.invoke([
    new SystemMessage(plannerInstructions),
    new HumanMessage(state.request),
  ]);

  const validatedPlan = validatePlan(result);

  return {
    plan: validatedPlan,
  };
}

// 9. Build planner graph
export function createPlannerGraph() {
  return new StateGraph(PlannerState)
    .addNode("planner", plannerNode)
    .addEdge(START, "planner")
    .addEdge("planner", END)
    .compile();
}