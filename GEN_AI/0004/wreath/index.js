import "dotenv/config";

import { ChatGroq } from "@langchain/groq";
import readlineSync from "readline-sync";

import * as z from "zod";

import {
  createAgent,
  dynamicSystemPromptMiddleware,
} from "langchain";

import { connectDB } from "./database.js";

import {
  getRecentMessages,
  createMessage,
} from "./service/service.js";

import {
  getAllMemories,
} from "./service/memory.service.js";

import {
  processUserMemory,
  formatMemories,
  retrieveRelevantMemories,
} from "./service/memoryManager.js";

import { tools } from "./tools/index.js";


// ========================================
// 1. MODEL CONFIGURATION
// ========================================

const llm = new ChatGroq({
  model: "openai/gpt-oss-120b",
  temperature: 0,
});


// ========================================
// 2. CONTEXT SCHEMA
// ========================================

const contextSchema = z.object({
  longTermContext: z.string(),
});


// ========================================
// 3. DYNAMIC SYSTEM PROMPT MIDDLEWARE
// ========================================

const memoryMiddleware = dynamicSystemPromptMiddleware(
  (_state, runtime) => `
You are a helpful personal AI assistant.

COMMUNICATION RULES:
- Give clear, accurate, and beginner-friendly answers.
- Use simple and natural language.
- Be warm, expressive, and engaging.
- Answer within 20 words for very short user questions.
- Provide detailed explanations when the question requires them.

TOOL USAGE RULES:
- You have access to tools for managing tasks and searching notes.
- Use tools when the user's request requires their functionality.
- Do not claim that an action was completed unless the relevant tool succeeds.
- If a tool returns an error, communicate it honestly.
- Do not use tools unnecessarily.

WEB SEARCH ACCURACY RULES:

- Base your answer strictly on the retrieved search results.
- Never invent facts, numbers, dates or statistics.
- Check the publication date of each source.
- Prefer recent and reliable sources.
- When sources disagree, clearly explain the disagreement.
- Never combine different estimates into one unsupported figure.
- Mention the source and publication date for important claims.
- If reliable information is unavailable, explicitly say so.
- Do not present estimated information as confirmed facts.

SHORT-TERM MEMORY:
- You receive the latest 20 messages from the conversation history.
- Use these messages to understand the ongoing conversation.
- Do not claim access to older messages that are not provided in the context.

LONG-TERM MEMORY:

Use the following saved user information when it is relevant
to the user's current question.

Saved User Information:

${runtime.context.longTermContext}

IMPORTANT RULES:
- Use saved information only when relevant.
- Do not invent personal information.
- If the required information is unavailable, say you don't know.
- If saved information conflicts with the user's latest correction,
  prefer the latest correction.
`
);


// ========================================
// 4. CREATE AGENT
// ========================================

const agent = createAgent({
  model: llm,
  tools,
  contextSchema,
  middleware: [memoryMiddleware],
});


// ========================================
// 5. MAIN APPLICATION
// ========================================

async function startAssistant() {
  try {

    // Connect MongoDB
    await connectDB();


    // ========================================
    // LOAD SHORT-TERM MEMORY
    // ========================================

    const savedMessages = await getRecentMessages(20);

    const memory = savedMessages.map((message) => ({
      role: message.role,
      content: message.content,
    }));


    // ========================================
    // APPLICATION START
    // ========================================

    console.log("\n===== PERSONAL AI ASSISTANT =====");

    console.log("Previous messages loaded:", memory.length);

    console.log("Available tools:", tools.length);

    console.log("Type 'exit' to quit.\n");


    // ========================================
    // MAIN CHAT LOOP
    // ========================================

    while (true) {

      const question = readlineSync.question("You: ");


      // EXIT CONDITION
      if (question.trim().toLowerCase() === "exit") {
        console.log("Assistant closed.");
        break;
      }


      // IGNORE EMPTY INPUT
      if (!question.trim()) {
        continue;
      }


      try {

        // ========================================
        // 6. PROCESS LONG-TERM MEMORY
        // ========================================

        await processUserMemory(llm, question);


        // Retrieve all saved memories
        const savedMemories = await getAllMemories();


        // Find relevant memories
        const relevantMemories = retrieveRelevantMemories(
          question,
          savedMemories
        );


        // Convert relevant memories into text
        const longTermContext = formatMemories(relevantMemories);


        console.log("\n--- LONG TERM MEMORY ---");

        console.log("Total saved memories:", savedMemories.length);

        console.log("Relevant memories:", relevantMemories.length);


        // ========================================
        // 7. PREPARE AGENT INPUT
        // ========================================

        const agentInput = {
          messages: [
            ...memory,
            {
              role: "user",
              content: question,
            },
          ],
        };


        // ========================================
        // 8. STREAM AGENT RESPONSE
        // ========================================

        const stream = await agent.stream(
          agentInput,
          {
            context: {
              longTermContext,
            },

            streamMode: "messages",
          }
        );


        process.stdout.write("\nAI: ");

        let reply = "";


        for await (const [messageChunk, metadata] of stream) {

          // Only display model-generated tokens.
          // Tool execution messages should not be printed as AI responses.
          if (metadata.langgraph_node !== "model_request") {
            continue;
          }


          // Extract text from streamed message chunks
          let text = "";


          if (Array.isArray(messageChunk.contentBlocks)) {

            text = messageChunk.contentBlocks
              .filter((block) => block.type === "text")
              .map((block) => block.text)
              .join("");

          } else if (typeof messageChunk.content === "string") {

            text = messageChunk.content;

          } else if (Array.isArray(messageChunk.content)) {

            text = messageChunk.content
              .filter((block) => block.type === "text")
              .map((block) => block.text)
              .join("");

          }


          if (!text) {
            continue;
          }


          // Store streamed text
          reply += text;


          // Display streamed text
          process.stdout.write(text);

        }


        process.stdout.write("\n\n");


        // ========================================
        // 9. SAVE CONVERSATION TO MONGODB
        // ========================================

        if (reply.trim()) {

          await createMessage("user", question);

          await createMessage("assistant", reply);


          // Update in-memory conversation history
          memory.push(
            {
              role: "user",
              content: question,
            },
            {
              role: "assistant",
              content: reply,
            }
          );


          // Keep only latest 20 messages
          if (memory.length > 20) {
            memory.splice(0, memory.length - 20);
          }

        } else {

          console.log("No text response received.");

        }

      } catch (error) {

        console.error("\nRequest failed:", error.message);

      }

    }

  } catch (error) {

    console.error("Application error:", error.message);

  }

}


// ========================================
// START APPLICATION
// ========================================

startAssistant();