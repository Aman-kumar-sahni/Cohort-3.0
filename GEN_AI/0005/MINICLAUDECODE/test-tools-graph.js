import { AIMessage } from "@langchain/core/messages";

import { createToolsGraph } from "./src/graph/tools.graph.js";

const workspaceRoot = process.cwd();

const { graph } = createToolsGraph(workspaceRoot);


// Simulate an AI tool call
const aiMessage = new AIMessage({
  content: "",
  tool_calls: [
    {
      name: "create_file",
      args: {
        directory: ".",
        recursive: false,
       filePath: "demo.js", 
       content: "console.log('Hi')"
      },
      id: "call_001",
      type: "tool_call",
    },
  ],
});

const result = await graph.invoke({
  messages: [aiMessage],
});

console.log("\n===== TOOL EXECUTION RESULT =====");

console.log(result.messages);