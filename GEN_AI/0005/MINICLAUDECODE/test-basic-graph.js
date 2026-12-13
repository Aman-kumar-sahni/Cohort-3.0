import { basicGraph } from "./src/graph/basic.graph.js";

// Execute graph
const result = await basicGraph.invoke({
  userInput: "  HELLO SASTRA  ",
});

console.log("\n===== FINAL RESULT =====");

console.log(result);