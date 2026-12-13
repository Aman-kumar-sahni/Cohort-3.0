import {
  StateGraph,
  MessagesAnnotation,
  START,
  END,
} from "@langchain/langgraph";

import { ToolNode } from "@langchain/langgraph/prebuilt";

import { createFilesystemTools } from "../tools/filesystem.tools.js";

export function createToolsGraph(workspaceRoot) {

  const tools = createFilesystemTools(workspaceRoot);

  const toolNode = new ToolNode(tools);

  const graph = new StateGraph(MessagesAnnotation)
    .addNode("tools", toolNode)
    .addEdge(START, "tools")
    .addEdge("tools", END)
    .compile();

  return {
    graph,
    tools,
  };
}