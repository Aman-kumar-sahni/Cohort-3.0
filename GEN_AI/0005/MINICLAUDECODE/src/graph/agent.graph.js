import {
  StateGraph,
  MessagesAnnotation,
  START,
  END,
  MemorySaver,
} from "@langchain/langgraph";

import {
  ToolNode,
  toolsCondition,
} from "@langchain/langgraph/prebuilt";
import { createCodeReviewTool } from "../tools/code-review.tool.js";
import { ToolMessage,AIMessage,SystemMessage } from "@langchain/core/messages";

import llm from "../config/llm.js";
import { createFilesystemTools } from "../tools/filesystem.tools.js";

const checkpointer = new MemorySaver();


// Identify user's requested operation.
function detectUserIntent(messages) {
  const confirmationMessages = new Set([
    "yes",
    "yeah",
    "y",
    "ok",
    "okay",
    "sure",
    "no",
    "nope",
    "cancel",
  ]);

  const userMessages = messages.filter(
    (message) => message.getType() === "human"
  );

  const lastUserMessage = [...userMessages]
    .reverse()
    .find((message) => {
      const text = String(message.content)
        .trim()
        .toLowerCase();

      return !confirmationMessages.has(text);
    });

  if (!lastUserMessage) {
    return "unknown";
  }

  const text = String(lastUserMessage.content).toLowerCase();

  const createIntent =
    /\b(create|make|generate|new)\b/.test(text);

  const updateIntent =
    /\b(update|modify|edit|change|rewrite|replace|overwrite)\b/.test(text);

  const deleteIntent =
    /\b(delete|remove|erase|destroy)\b/.test(text);

  const detectedIntents = [
    createIntent,
    updateIntent,
    deleteIntent,
  ].filter(Boolean).length;

  if (detectedIntents > 1) {
    return "ambiguous";
  }

  if (createIntent) return "create";

  if (updateIntent) return "update";

  if (deleteIntent) return "delete";

  return "unknown";
}
export function createAgentGraph(workspaceRoot) {
  const tools = [
  ...createFilesystemTools(workspaceRoot),
  createCodeReviewTool(workspaceRoot),
];
  const modelWithTools = llm.bindTools(tools);

  const toolNode = new ToolNode(tools);


  async function agentNode(state) {

     const systemMessage = new SystemMessage(`
You are Sastra, an AI coding assistant.

RULES:
1. Use available filesystem tools to perform file operations.
2. Never ask the user to provide an approval capability.
3. Approval capabilities are generated internally by the security system.
4. For file creation, use create_file.
5. For file updates, use update_file.
6. For deletion, use delete_file or delete_folder.
7. Never claim an operation was completed unless its tool confirms success.
8. If a tool requires approval, wait for the approval workflow.
9. Never bypass the approval workflow.
10. If a tool fails, explain the actual error.
11. Never ask the user for conversational confirmation before calling a filesystem tool.
12. When the user's requested operation is clear, call the appropriate tool immediately.
13. The tool's approval interrupt is the ONLY mechanism for obtaining permission for modifications.
14. Do not create a folder if the requested parent folder already exists.
15. After receiving yes/no through the approval workflow, never ask for approval again for that same operation.
16. When the user requests a code review, use the review_code tool.
17. Code review is read-only. Never modify files during a review.
18. Report findings returned by the review_code tool accurately.
19. Do not claim that the entire project was reviewed if the tool reports truncated or limited file coverage.
`);
   const response = await modelWithTools.invoke([
    systemMessage,
    ...state.messages,
  ]);

    return {
      messages: [response],
    };
  }


  // Validate tool calls before executing them.

async function guardedToolNode(state, config) {

  const intent = detectUserIntent(state.messages);

  const lastMessage = state.messages.at(-1);

  if (!lastMessage?.tool_calls?.length) {
  return await toolNode.invoke(state, config);
}
  const blockedMessages = [];
  const allowedToolCalls = [];

  const mutatingTools = [
    "create_file",
    "create_folder",
    "update_file",
    "delete_file",
    "delete_folder",
  ];

  for (const toolCall of lastMessage.tool_calls) {
    const toolName = toolCall.name;

    let blocked = false;

    // Block all mutations if user intent is ambiguous.
    if (intent === "ambiguous") {
      blocked = mutatingTools.includes(toolName);
    }
// Block mutations if user intent is unknown.
if (intent === "unknown") {
  blocked = mutatingTools.includes(toolName);
}
    // Create intent cannot trigger update or delete.
    if (
      intent === "create" &&
      [
        "update_file",
        "delete_file",
        "delete_folder",
      ].includes(toolName)
    ) {
      blocked = true;
    }

    // Update intent cannot trigger create or delete.
    if (
      intent === "update" &&
      [
        "create_file",
        "create_folder",
        "delete_file",
        "delete_folder",
      ].includes(toolName)
    ) {
      blocked = true;
    }

    // Delete intent cannot trigger create or update.
    if (
      intent === "delete" &&
      [
        "create_file",
        "create_folder",
        "update_file",
      ].includes(toolName)
    ) {
      blocked = true;
    }

    if (blocked) {
      blockedMessages.push(
        new ToolMessage({
          content:
            `Operation blocked: You selected ${toolName}, ` +
            `but the user's requested intent is ${intent}. ` +
            "Do not perform this operation. Ask the user for clarification if necessary.",
          tool_call_id: toolCall.id,
        })
      );
    } else {
      allowedToolCalls.push(toolCall);
    }
  }

  // If every tool call was blocked, return errors to the agent.
  if (allowedToolCalls.length === 0) {
    return {
      messages: blockedMessages,
    };
  }

  // Execute only allowed tool calls.
  const filteredMessage = new AIMessage({
    content: lastMessage.content,
    tool_calls: allowedToolCalls,
    additional_kwargs: lastMessage.additional_kwargs,
    response_metadata: lastMessage.response_metadata,
    id: lastMessage.id,
  });

  const result = await toolNode.invoke(
  {
    ...state,
    messages: [
      ...state.messages.slice(0, -1),
      filteredMessage,
    ],
  },
  config
);

  return {
    ...result,
    messages: [
      ...blockedMessages,
      ...(result.messages ?? []),
    ],
  };
}

  const graph = new StateGraph(MessagesAnnotation)
    .addNode("agent", agentNode)
    .addNode("tools", guardedToolNode)

    .addEdge(START, "agent")

    .addConditionalEdges("agent", toolsCondition, {
      tools: "tools",
      [END]: END,
    })

    .addEdge("tools", "agent")

    .compile({
      checkpointer,
    });

  return graph;
}