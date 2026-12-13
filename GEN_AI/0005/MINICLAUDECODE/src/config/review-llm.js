import "dotenv/config";
import { ChatGroq } from "@langchain/groq";

const reviewllm = new ChatGroq({
  model: "qwen/qwen3.8-27b",
  temperature: 0,
});

export default reviewllm;