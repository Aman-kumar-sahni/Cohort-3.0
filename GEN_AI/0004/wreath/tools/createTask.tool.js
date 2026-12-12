import { tool } from "langchain";
import * as z from "zod";

import { createTaskRecord } from "../service/task.service.js";

export const createTaskTool = tool(
  async ({ title, description, dueDate }) => {

    try {
      const task = await createTaskRecord({
        title,
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
      });

      return JSON.stringify({
        success: true,
        message: "Task created successfully.",
        task: {
          id: task._id,
          title: task.title,
          description: task.description,
          status: task.status,
          dueDate: task.dueDate,
        },
      });

    } catch (error) {

      return JSON.stringify({
        success: false,
        message: error.message,
      });

    }

  },

  {
    name: "create_task",

    description: `
Creates a new task in the user's task manager.

Use this tool when the user wants to:
- Create a new task.
- Add something to their task list.
- Save a reminder as a task.

Required information:
- title

Optional information:
- description
- dueDate in YYYY-MM-DD format.

Do not invent missing task details.
`,

    schema: z.object({

      title: z.string()
        .min(1)
        .describe("The title of the task"),

      description: z.string()
        .optional()
        .describe("Additional details about the task"),

      dueDate: z.string()
        .optional()
        .describe("Task deadline in YYYY-MM-DD format"),

    }),

  }
);