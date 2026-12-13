import readlineSync from "readline-sync";
import { randomUUID } from "node:crypto";
import {
  initializeWorkspace,
  scanWorkspace,
  formatProjectTree,
} from "./services/workspace.service.js";

import { HumanMessage, isAIMessage } from "@langchain/core/messages";

import { Command } from "@langchain/langgraph";

import { createAgentGraph } from "./graph/agent.graph.js";


function extractText(content) {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .filter((item) => item.type === "text")
      .map((item) => item.text)
      .join("");
  }

  return "";
}


async function handleApprovals(agent, config) {
  while (true) {
    const snapshot = await agent.getState(config);

    const pendingInterrupts = snapshot.tasks.flatMap(
      (task) => task.interrupts ?? []
    );

    if (pendingInterrupts.length === 0) {
      break;
    }

    const pending = pendingInterrupts[0];
    const approval = pending.value;

    console.log("\n========== APPROVAL REQUIRED ==========");

    console.log("Operation:", approval.operation);
    console.log("Target:", approval.target);
    console.log("\nPreview:");

    console.log(
      typeof approval.preview === "string"
        ? approval.preview
        : JSON.stringify(approval.preview, null, 2)
    );

    const answer = readlineSync
      .question("\nApprove? (yes/no): ")
      .trim()
      .toLowerCase();

    const approved = answer === "yes";

    await agent.invoke(
      new Command({
       resume: {
  approved,
  approvalId: approval.approvalId,
  payloadHash: approval.payloadHash,
  requestId: approval.requestId,
},
      }),
      config
    );
  }
}


async function startSastra() {
  // Initialize workspace
  const workspace = await initializeWorkspace();

  // Create agent for current workspace
  const agent = createAgentGraph(workspace.root);

  // Unique conversation ID
  const baseConfig = {
  configurable: {
    thread_id: `sastra-${randomUUID()}`,
  },
  recursionLimit: 30,
};

  // Display workspace information
  const projectStructure = await scanWorkspace(workspace.root);

  console.log("\n========== SASTRA AI ==========");
  console.log("Workspace:", workspace.root);

  console.log("\nProject Structure:");
  console.log(formatProjectTree(projectStructure));

  console.log("\nType 'exit' to quit.\n");

  process.on("SIGINT", () => {
    console.log("\n\nSastra session ended.");
    process.exit(0);
  });

  // Main CLI loop
  while (true) {
    const userInput = readlineSync.question("\nYou: ").trim();

    if (!userInput) {
      continue;
    }

    if (userInput.toLowerCase() === "exit") {
      console.log("\nSastra session ended.");
      break;
    }

    try {
      // Send user message to LangGraph
      const requestId = randomUUID();

const requestConfig = {
  ...baseConfig,
  configurable: {
    ...baseConfig.configurable,
    request_id: requestId,
  },
};
      await agent.invoke(
        {
          messages: [new HumanMessage(userInput)],
        },
requestConfig      
);

      // Handle pending approvals
await handleApprovals(agent, requestConfig);
      // Get final conversation state
const finalState = await agent.getState(requestConfig);

      const messages = finalState.values.messages ?? [];

      const lastAIMessage = [...messages]
        .reverse()
        .find(isAIMessage);

      if (lastAIMessage) {
        console.log("\nSastra:", extractText(lastAIMessage.content));
      }

    } catch (error) {
      console.log("\nSastra Error:", error.message);
    }
  }
}


startSastra().catch((error) => {
  console.error("Failed to start Sastra:", error);
});