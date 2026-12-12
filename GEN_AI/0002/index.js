import dotenv from "dotenv";
dotenv.config();

import { ChatGroq } from "@langchain/groq";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { tool, createAgent } from "langchain";
import * as z from "zod";

export const model = new ChatGroq({
  model: "openai/gpt-oss-120b",
  apiKey: process.env.GROQ_API_KEY,
  temperature: 0.7,
});

export const multiply = tool(
  ({ a, b }) => a * b,
  {
    name: "multiply",
    description:
      "Multiply two numbers. Use this when the user asks for multiplication.",
    schema: z.object({
      a: z.number().describe("First number"),
      b: z.number().describe("Second number"),
    }),
  }
);

export const calculateDiscount = tool(
  ({ price, discountPercent }) => {
    const discountAmount = price * (discountPercent / 100);
    const finalPrice = price - discountAmount;

    return {
      originalPrice: price,
      discountPercent,
      discountAmount,
      finalPrice,
    };
  },
  {
    name: "calculate_discount",
    description:
      "Calculate the discount amount and final price when a product has a percentage discount.",
    schema: z.object({
      price: z.number().positive().describe("Original product price"),
      discountPercent: z.number().min(0).max(100).describe("Discount percentage"),
    }),
  }
);


const agent = createAgent({
  model,
  tools: [multiply,calculateDiscount],
  systemPrompt:
    "You are a helpful assistant. Use available tools when they are relevant to the user's request.",
});

const rl = readline.createInterface({ input, output });
const memory = [];

try {
  while (true) {
    const answer = await rl.question("You: ");

    if (answer.trim().toLowerCase() === "exit") {
      break;
    }

    if (!answer.trim()) {
      continue;
    }

    // Current user message history mein add karo
    memory.push({
      role: "user",
      content: answer,
    });

    const stream = await agent.stream(
      {
        messages: memory,
      },
      {
        streamMode: "messages",
      }
    );

    let reply = "";

    for await (const [token, metadata] of stream) {
   if (metadata.langgraph_node !== "model_request") {
    continue;
  }

      for (const block of token.contentBlocks ?? []) {
        if (block.type === "text") {
          reply += block.text;
          process.stdout.write(block.text);
        }
      }
    }

    // Assistant ka final text memory mein add karo
    memory.push({
      role: "assistant",
      content: reply,
    });

    process.stdout.write("\n\n");
  }
} catch (err) {
  console.error("Error:", err.message);
} finally {
  rl.close();
}
