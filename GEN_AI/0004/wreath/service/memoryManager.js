import { extractMemories } from "./memoryExtractor.js";

import { saveMemory } from "./memory.service.js";


export async function processUserMemory(llm, userMessage) {

  try {

    // STEP 1: EXTRACT MEMORIES

    const extractedMemories = await extractMemories(
      llm,
      userMessage
    );


    // STEP 2: SAVE MEMORIES

    for (const memory of extractedMemories) {

      await saveMemory(
        memory.category,
        memory.key,
        memory.value
      );

    }

    return extractedMemories;

  } catch (error) {

    console.error(
      "Memory processing failed:",
      error.message
    );

    return [];

  }
}

export function formatMemories(memories) {

  if (memories.length === 0) {
    return "No saved user memories available.";
  }

  return memories
    .map((memory) => {
      return `${memory.key}: ${memory.value}`;
    })
    .join("\n");

}

// RETRIEVE RELEVANT MEMORIES

export function retrieveRelevantMemories(userQuestion, memories) {

  const stopWords = [
    "what",
    "is",
    "my",
    "the",
    "a",
    "an",
    "am",
    "i",
    "me",
    "tell",
    "about",
    "do",
    "does",
    "how",
    "can",
    "you",
    "please",
    "explain"
  ];

  // Convert question into searchable words
  const questionWords = userQuestion
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.includes(word));

  // Calculate relevance score for every memory
  const relevantMemories = memories
    .map(memory => {

      const memoryText = `${memory.key} ${memory.value}`.toLowerCase();

      let score = 0;

      for (const word of questionWords) {

        if (memoryText.includes(word)) {
          score++;
        }

      }

      return {
        memory,
        score
      };

    })

    // Remove memories with zero relevance
    .filter(item => item.score > 0)

    // Highest relevance first
    .sort((a, b) => b.score - a.score)

    // Extract original memory objects
    .map(item => item.memory);

  return relevantMemories;
}
