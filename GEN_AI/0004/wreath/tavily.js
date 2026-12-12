import "dotenv/config";

import { ChatGroq } from "@langchain/groq";

import { webSearchTool } from "./tools/webSearch.tool.js";


const llm = new ChatGroq({
  model: "openai/gpt-oss-120b",
  temperature: 0,
});


// Force the model to call the web search tool
const modelWithTools = llm.bindTools(
  [webSearchTool],
  {
    tool_choice: "required",
  }
);


const response = await modelWithTools.invoke(
  "SRK networth of 2026"
);

// ========================================
// EXECUTE TOOL CALL
// ========================================

const toolCall = response.tool_calls[0];

const searchResult = await webSearchTool.invoke(
  toolCall.args
);

console.log("\n===== TAVILY SEARCH RESULT =====");

console.log(searchResult);

console.log("\n===== TOOL CALLING TEST =====");

console.log("Content:", response.content);

console.log("Tool Calls:", response.tool_calls);