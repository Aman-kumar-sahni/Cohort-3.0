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

  processedInput: Annotation({
    reducer: (_, newValue) => newValue,
    default: () => "",
  }),

  response: Annotation({
    reducer: (_, newValue) => newValue,
    default: () => "",
  }),
});

// 2. Create Nodes

function inputNode(state) {
  console.log("\nInput Node Executed");

  return {
    processedInput: state.userInput.trim().toLowerCase(),
  };
}

function processNode(state) {
  console.log("Process Node Executed");

  return {
    response: `Sastra received: ${state.processedInput}`,
  };
}

function outputNode(state) {
  console.log("Output Node Executed");

  return {
    response: state.response,
  };
}

// 3. Build Graph

const graphBuilder = new StateGraph(AgentState);

graphBuilder.addNode("inputNode", inputNode);
graphBuilder.addNode("processNode", processNode);
graphBuilder.addNode("outputNode", outputNode);

// 4. Connect Nodes

graphBuilder.addEdge(START, "inputNode");
graphBuilder.addEdge("inputNode", "processNode");
graphBuilder.addEdge("processNode", "outputNode");
graphBuilder.addEdge("outputNode", END);

// 5. Compile Graph

export const basicGraph = graphBuilder.compile();