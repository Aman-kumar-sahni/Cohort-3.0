import { TavilySearch } from "@langchain/tavily";
import { tool } from "langchain";
import { z } from "zod";

// ========================================
// TAVILY SEARCH INSTANCE
// ========================================

const tavilySearch = new TavilySearch({
  maxResults: 5,
  topic: "general",
  searchDepth: "basic",
});


// ========================================
// WEB SEARCH TOOL
// ========================================

export const webSearchTool = tool(
  async ({ query }) => {

    console.error(`[WEB SEARCH] Searching for: ${query}`);

    const results = await tavilySearch.invoke({
      query,
    });

    return JSON.stringify(results);
  },
  {
    name: "web_search",

    description: `
      Search the internet for real-time and current information.

      Use this tool when:
      - User explicitly asks to search the web or internet.
      - User asks for latest news or recent developments.
      - User asks about current events, trends or updates.
      - User needs information that may have changed recently.
      - User asks to find online articles, websites or documentation.

      Do not use this tool for basic conceptual questions
      that can be answered using existing knowledge.

      Always provide the search results as the basis
      for your answer.
    `,

    schema: z.object({
      query: z
        .string()
        .describe("A clear and specific query to search on the internet."),
    }),
  }
);