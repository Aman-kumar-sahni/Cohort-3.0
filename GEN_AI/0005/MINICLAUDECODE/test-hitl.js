import readlineSync from "readline-sync";
import { HumanMessage, isAIMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";

import { createAgentGraph } from "./src/graph/agent.graph.js";
import { initializeWorkspace } from "./src/services/workspace.service.js";

async function main() {
  const workspace = await initializeWorkspace();
  const agent = createAgentGraph(workspace.root);

  const config = {
    configurable: {
      thread_id: `test-${Date.now()}`,
    },
    recursionLimit: 20,
  };

  console.log("\n========== SASTRA AI ==========");
  console.log("Workspace:", workspace.root);
  console.log("Type 'exit' to quit.\n");

  while (true) {
    const userInput = readlineSync.question("You: ").trim();

    if (!userInput) continue;

    if (userInput.toLowerCase() === "exit") {
      console.log("Sastra: Goodbye!");
      break;
    }

    try {
      let result = await agent.invoke(
        {
          messages: [new HumanMessage(userInput)],
        },
        config
      );

      // Handle pending approvals.
      while (true) {
        const snapshot = await agent.getState(config);

        const pendingInterrupts = snapshot.tasks.flatMap(
          (task) => task.interrupts ?? []
        );

        if (pendingInterrupts.length === 0) break;

        for (const pending of pendingInterrupts) {
          const approval = pending.value;

          console.log("\n========== APPROVAL REQUIRED ==========");
          console.log("Operation:", approval.operation);
          console.log("Target:", approval.target);
          console.log("Approval ID:", approval.approvalId);

          console.log("\nPreview:");
          console.log(JSON.stringify(approval.preview, null, 2));

          const answer = readlineSync
            .question("\nApprove? (yes/no): ")
            .trim()
            .toLowerCase();

          result = await agent.invoke(
            new Command({
              resume: {
                approved: answer === "yes",
                approvalId: approval.approvalId,
                payloadHash: approval.payloadHash,
              },
            }),
            config
          );
        }
      }

      const messages = result.messages ?? [];

      const lastAIMessage = [...messages]
        .reverse()
        .find(isAIMessage);

      console.log(
        "\nSastra:",
        lastAIMessage?.content ?? "Operation completed."
      );

    } catch (error) {
      console.error("\nSastra Error:", error.message);
    }

    console.log("");
  }
}

main().catch(console.error);