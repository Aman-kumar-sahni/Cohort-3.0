import { tool } from "langchain";
import * as z from "zod";

import { getTasksRecord } from "../service/task.service.js";

export const getTasksTool = tool(
  async ({ status }) => {
    try {
      const tasks = await getTasksRecord(status);

      if (tasks.length === 0) {
        return JSON.stringify({
          success: true,
          message: "No tasks found.",
          tasks: [],
        });
      }

      return JSON.stringify({
        success: true,
        totalTasks: tasks.length,
        tasks: tasks.map((task) => ({
          id: task._id.toString(),
          title: task.title,
          description: task.description,
          status: task.status,
          dueDate: task.dueDate,
          createdAt: task.createdAt,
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
    name: "get_tasks",

    description: `
Retrieves tasks from the user's task manager.

Use this tool when the user wants to:
- See all tasks.
- See pending tasks.
- See completed tasks.

Choose the appropriate status filter.
`,

    schema: z.object({
      status: z.enum(["all", "pending", "completed"])
        .default("all")
        .describe("Filter tasks by status"),
    }),
  }
);