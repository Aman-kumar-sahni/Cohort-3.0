import {
  StateGraph,
  Annotation,
  START,
  END,
} from "@langchain/langgraph";

// 1. Define State

const AgentState = Annotation.Root({
  userInput: Annotation({
    reducer: (_, newValue) => newValue,
    default: () => "",
  }),

  route: Annotation({
    reducer: (_, newValue) => newValue,
    default: () => "",
  }),

  response: Annotation({
    reducer: (_, newValue) => newValue,
    default: () => "",
  }),
});

// 2. Define Nodes

function classifyNode(state) {
  console.log("\nClassifying user input...");

  const input = state.userInput.toLowerCase();

  if (input.includes("file")) {
    return { route: "file" };
  }

  return { route: "general" };
}

function fileNode(state) {
  console.log("File Node Executed");

  return {
    response: "Your request is related to files.",
  };
}

function generalNode(state) {
  console.log("General Node Executed");

  return {
    response: "This is a general conversation.",
  };
}

// 3. Define Routing Function

function routeRequest(state) {
  if (state.route === "file") {
    return "fileNode";
  }

  return "generalNode";
}

// 4. Build Graph

const graphBuilder = new StateGraph(AgentState);

graphBuilder.addNode("classifyNode", classifyNode);
graphBuilder.addNode("fileNode", fileNode);
graphBuilder.addNode("generalNode", generalNode);

// 5. Connect Nodes

graphBuilder.addEdge(START, "classifyNode");

graphBuilder.addConditionalEdges(
  "classifyNode",
  routeRequest,
  {
    fileNode: "fileNode",
    generalNode: "generalNode",
  }
);

graphBuilder.addEdge("fileNode", END);
graphBuilder.addEdge("generalNode", END);

// 6. Compile

export const conditionalGraph = graphBuilder.compile();