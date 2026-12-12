
import "dotenv/config";
import { ChatGroq } from "@langchain/groq";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import * as z from "zod";
import { createAgent, tool } from "langchain";
import { randomUUID } from "node:crypto";

// Model
const llm = new ChatGroq({
    model: "openai/gpt-oss-120b",
    temperature: 0
});

// Temporary order storage
const orders = [];

// Fetch Order Status Tool
const fetchOrderStatus = tool(
    ({ order_id }) => {

        const order = orders.find(
            (order) => order.order_id === order_id
        );

        if (!order) {
            return {
                success: false,
                message: "No order found with this order ID."
            };
        }

        return {
            success: true,
            message: "Order found successfully!",
            order
        };
    },
    {
        name: "fetch_order_status",
        description: "Check whether an order exists and fetch its current status using the order ID.",
        schema: z.object({
            order_id: z.string()
        }),
        returnDirect: true,
    }
);

// Place Order Tool
const placeOrder = tool(
    ({ user_id, product_id, quantity }) => {

        const orderId = randomUUID();

        const newOrder = {
            order_id: orderId,
            user_id,
            product_id,
            quantity,
            status: "placed"
        };

        // Save order
        orders.push(newOrder);

        return {
            success: true,
            message: "Order placed successfully!",
            order: newOrder,
            
        };
    },
    {
        name: "place_order",
        description: "Place a new order using user ID, product ID and quantity.",
        schema: z.object({
            user_id: z.string(),
            product_id: z.string(),
            quantity: z.number().int().positive(),
        }),
        returnDirect: true,
    }
);

// Create Agent
const agent = createAgent({
    model: llm,
    tools: [fetchOrderStatus, placeOrder],
    systemPrompt: `
        You are an order management assistant.

        ORDER STATUS RULE:
        - Whenever a user asks for order status, ask them to provide their Order ID.
        - Never use an Order ID from previous conversation history.
        - Do not automatically use the Order ID generated during order placement.
        - Call fetch_order_status only after the user explicitly provides an Order ID
          in their current request.
    `
});

// Conversation Memory
const memory = [];

// Readline
const rl = readline.createInterface({
    input: stdin,
    output: stdout
});

// Main Loop
while (true) {

    const answer = await rl.question("You: ");

    if (answer.toLowerCase() === "exit") break;

    memory.push({
        role: "user",
        content: answer
    });

    let reply = "";

    const stream = await agent.stream(
        { messages: memory },
        { streamMode: "messages" }
    );

    process.stdout.write("AI: ");

    for await (const [messageChunk, metadata] of stream) {

        const content = messageChunk.content;

        if (typeof content === "string" && content.length > 0) {

            reply += content;
            process.stdout.write(content);

        } else if (Array.isArray(content)) {

            for (const block of content) {

                if (block.type === "text" && block.text) {

                    reply += block.text;
                    process.stdout.write(block.text);

                }
            }
        }
    }

    console.log("\n");

    if (reply.trim()) {
        memory.push({
            role: "assistant",
            content: reply
        });
    }
}

rl.close();
