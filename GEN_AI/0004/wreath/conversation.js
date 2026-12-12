
import crypto from "node:crypto";

// Store all conversations
const conversations = new Map();

let activeConversationId = null;


// 1. Create Conversation
export function createConversation() {
  const id = crypto.randomUUID();

  conversations.set(id, []);

  activeConversationId = id;

  console.log("\nNew conversation created!");
  console.log(`Conversation ID: ${id}\n`);

  return id;
}


// 2. List Conversations
export function listConversations() {
  console.log("\n===== YOUR CONVERSATIONS =====");

  if (conversations.size === 0) {
    console.log("No conversations found.\n");
    return;
  }

  for (const [id, messages] of conversations) {
    const active = id === activeConversationId ? " (Active)" : "";

    console.log(`${id}${active} | Messages: ${messages.length}`);
  }

  console.log();
}


// 3. Switch Conversation
export function switchConversation(id) {
  if (!conversations.has(id)) {
    console.log("Conversation not found.\n");
    return;
  }

  activeConversationId = id;

  console.log(`Switched to conversation: ${id}\n`);
}


// 4. Delete Conversation
export function deleteConversation(id) {
  if (!conversations.has(id)) {
    console.log("Conversation not found.\n");
    return;
  }

  conversations.delete(id);

  if (activeConversationId === id) {
    activeConversationId = null;
  }

  console.log("Conversation deleted.\n");
}


// 5. Get Active Conversation History
export function getActiveConversation() {
  if (!activeConversationId) {
    return null;
  }

  return conversations.get(activeConversationId) ?? null;
}


// 6. Get Active Conversation ID
export function getActiveConversationId() {
  return activeConversationId;
}
