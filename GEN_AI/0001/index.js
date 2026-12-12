// model.js
import dotenv from "dotenv";
dotenv.config();
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { ChatGroq } from "@langchain/groq";

const model = new ChatGroq({
  model: "openai/gpt-oss-120b",
  apiKey: process.env.GROQ_API_KEY,
  temperature: 0.7,
});

const rl = readline.createInterface({ input, output });

while (true) {
  const question = await rl.question("You: ");

  if (question.trim().toLowerCase() === "exit") break;
  if (!question.trim()) continue;

  try {
    const stream = await model.stream(question);

    process.stdout.write("AI: ");
    for await (const chunk of stream) {
      process.stdout.write(chunk.content);
    }
    process.stdout.write("\n\n");
  } catch (err) {
    console.error("Error:", err.message);
  }
}

rl.close();