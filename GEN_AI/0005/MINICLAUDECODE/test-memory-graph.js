import { memoryGraph } from "./src/graph/memory.graph.js";

const config = {
  configurable: {
    thread_id: "sastra-session-1",
  },
};

// First interaction
console.log("\n===== FIRST INTERACTION =====");

const first = await memoryGraph.invoke(
  {
    messages: ["My project uses React"],
  },
  config
);

console.log(first);

// Second interaction
console.log("\n===== SECOND INTERACTION =====");

const second = await memoryGraph.invoke(
  {
    messages: ["Which framework does my project use?"],
  },
  config
);

console.log(second);

// Inspect saved state
console.log("\n===== SAVED STATE =====");

const savedState = await memoryGraph.getState(config);

console.log(savedState.values);