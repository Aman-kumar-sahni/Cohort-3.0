import {
  StateGraph,
  Annotation,
  START,
  END,
  MemorySaver,
} from "@langchain/langgraph";

// 1. Define State

const AgentState = Annotation.Root({
  messages: Annotation({
    reducer: (previous, current) => [
      ...previous,
      ...current,
    ],
    default: () => [],
  }),

  response: Annotation({
    reducer: (_, newValue) => newValue,
    default: () => "",
  }),
})
//defineNode

function conversationNode(state) {
  const userMessage =
    state.messages[state.messages.length - 1];

  const response = `Sastra received: ${userMessage}`;

  return {
    messages: [response],
    response,
  };
}

// 3. Build Graph

const graphBuilder = new StateGraph(AgentState);

graphBuilder.addNode("conversationNode", conversationNode);

graphBuilder.addEdge(START, "conversationNode");

graphBuilder.addEdge("conversationNode", END);

// 4. Create Checkpointer

const checkpointer = new MemorySaver();

// 5. Compile Graph

export const memoryGraph = graphBuilder.compile({
  checkpointer,
});

