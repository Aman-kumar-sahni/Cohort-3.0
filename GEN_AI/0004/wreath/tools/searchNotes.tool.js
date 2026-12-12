import { tool } from "langchain";
import * as z from "zod";

import { searchNotesRecord } from "../service/note.service.js";

export const searchNotesTool = tool(
  async ({ query, limit }) => {
    try {
      const notes = await searchNotesRecord(query, limit);

      if (notes.length === 0) {
        return JSON.stringify({
          success: true,
          message: "No matching notes found.",
          notes: [],
        });
      }

      return JSON.stringify({
        success: true,
        totalNotes: notes.length,

        notes: notes.map((note) => ({
          id: note._id.toString(),
          title: note.title,
          content: note.content,
          tags: note.tags,
          createdAt: note.createdAt,
        })),
      });
    } catch (error) {
      return JSON.stringify({
        success: false,
        message: error.message,
      });
    }
  },
  {
    name: "search_notes",

    description: `
Searches the user's saved notes.

Use this tool when the user wants to:
- Find a particular note.
- Search notes about a topic.
- Retrieve previously saved information from notes.

Search can match:
- Note title
- Note content
- Note tags

Do not invent search results.
`,

    schema: z.object({
      query: z.string().min(1)
        .describe("Keyword or topic to search for"),

      limit: z.number().int().min(1).max(50)
        .default(10)
        .describe("Maximum number of notes to return"),
    }),
  }
);