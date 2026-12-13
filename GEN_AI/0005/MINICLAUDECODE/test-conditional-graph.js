import { conditionalGraph } from "./src/graph/conditional.graph.js";

const stream = await conditionalGraph.stream(
  {
    userInput: "Read my project file",
  },
  {
    streamMode: "updates",
  }
);

console.log("\n===== GRAPH STREAM =====");

for await (const chunk of stream) {
  console.log(chunk);
}