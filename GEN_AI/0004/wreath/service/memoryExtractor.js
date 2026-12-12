export async function extractMemories(llm, userMessage) {

  const prompt = `
You are a memory extraction system.

Your task is to extract important, explicitly stated,
potentially useful long-term information from the user's message.

Extract only information that is likely to remain useful
in future conversations.

Allowed categories:
- personal
- learning
- career
- preference
- goal
- other

Rules:
1. Extract only facts explicitly stated by the user.
2. Do not make assumptions or invent information.
3. Do not extract greetings or temporary conversation details.
4. Do not extract sensitive personal information.
5. If no useful information exists, return an empty array.
6. If the user corrects an existing fact, extract the updated fact.
7. Return valid JSON only.

Expected JSON format:

{
  "memories": [
    {
      "category": "personal",
      "key": "name",
      "value": "Aman"
    }
  ]
}

User message:
${JSON.stringify(userMessage)}
`;

  const response = await llm.invoke(prompt);

  let content = response.content;

  if (typeof content !== "string") {
    throw new Error("Unexpected memory extraction response format");
  }

  // Remove markdown JSON fences if present

  content = content
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  const parsed = JSON.parse(content);

  if (!Array.isArray(parsed.memories)) {
    throw new Error("Invalid memory extraction format");
  }

  const allowedCategories = [
    "personal",
    "learning",
    "career",
    "preference",
    "goal",
    "other",
  ];

  const validMemories = parsed.memories.filter((memory) => {

    return (
      allowedCategories.includes(memory.category) &&
      typeof memory.key === "string" &&
      typeof memory.value === "string" &&
      memory.key.trim().length > 0 &&
      memory.value.trim().length > 0
    );

  });

  return validMemories;
}