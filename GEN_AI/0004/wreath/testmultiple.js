import "dotenv/config";

import { ChatGroq } from "@langchain/groq";

import { getTasksTool } from "./tools/getTask.tool.js";
import { webSearchTool } from "./tools/webSearch.tool.js";

const llm = new ChatGroq({
  model: "openai/gpt-oss-120b",
  temperature: 0,
});

const modelWithTools = llm.bindTools(
  [getTasksTool, webSearchTool],
  {
    parallel_tool_calls: true,
    tool_choice: "required",
  }
);

const response = await modelWithTools.invoke(`
  You have exactly two tasks to perform.

  TASK 1:
  Call the get_tasks tool to retrieve pending tasks.

  TASK 2:
  Call the web_search tool to search for
  the latest Generative AI developments.

  IMPORTANT:
  - Both tasks are mandatory.
  - Both tasks are independent.
  - Request both tool calls in this same response.
  - Do not skip either task.
`);

console.log("\nTOOL CALL COUNT:", response.tool_calls.length);

console.log("\nTOOL CALL DETAILS:");

console.dir(response.tool_calls, {
  depth: null,
});