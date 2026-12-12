import { tool } from "langchain";
import * as z from "zod";

import { updateTaskRecord } from "../service/task.service.js";

export const updateTaskTool = tool(
  async ({ taskId, title, description, status, dueDate }) => {
    try {
      // Only include fields provided by the user
      const updates = {};

      if (title !== undefined) {
        updates.title = title;
      }

      if (description !== undefined) {
        updates.description = description;
      }

      if (status !== undefined) {
        updates.status = status;
      }

      if (dueDate !== undefined) {
        updates.dueDate = dueDate ? new Date(dueDate) : null;
      }

      // Prevent empty updates
      if (Object.keys(updates).length === 0) {
        return JSON.stringify({
          success: false,
          message: "At least one field is required to update.",
        });
      }

      const updatedTask = await updateTaskRecord(taskId, updates);

      if (!updatedTask) {
        return JSON.stringify({
          success: false,
          message: "Task not found.",
        });
      }

      return JSON.stringify({
        success: true,
        message: "Task updated successfully.",
        task: {
          id: updatedTask._id.toString(),
          title: updatedTask.title,
          description: updatedTask.description,
          status: updatedTask.status,
          dueDate: updatedTask.dueDate,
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
    name: "update_task",

    description: `
Updates an existing task in the user's task manager.

Use this tool when the user wants to:
- Change a task's title.
- Update its description.
- Mark a task as completed or pending.
- Change its due date.

Required information:
- taskId

At least one update field must be provided:
- title
- description
- status
- dueDate

Important:
- Do not invent a taskId.
- Use the task ID returned by get_tasks.
- Only update fields requested by the user.
`,

    schema: z.object({
      taskId: z.string().min(1).describe("MongoDB ID of the task to update"),

      title: z.string().min(1).optional()
        .describe("New task title"),

      description: z.string().optional()
        .describe("New task description"),

      status: z.enum(["pending", "completed"]).optional()
        .describe("New task status"),

      dueDate: z.string().optional()
        .describe("New due date in YYYY-MM-DD format"),
    }),
  }
);