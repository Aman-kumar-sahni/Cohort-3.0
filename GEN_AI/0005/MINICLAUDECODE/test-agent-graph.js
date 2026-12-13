import { HumanMessage } from "@langchain/core/messages";

import { createAgentGraph } from "./src/graph/agent.graph.js";
import { initializeWorkspace } from "./src/services/workspace.service.js";

async function main() {
  const workspace = await initializeWorkspace();

  const agent = createAgentGraph(workspace.root);

  const result = await agent.invoke(
    {
      messages: [
        new HumanMessage(
          "Create a file named demo.txt with Hello World content."
        ),
      ],
    },
    {
      recursionLimit: 10,
    }
  );

  const lastMessage = result.messages.at(-1);

  console.log("\n===== AGENT RESPONSE =====\n");
  console.log(lastMessage.content);
}

main().catch(console.error);