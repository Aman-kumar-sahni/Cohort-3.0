import { createTaskTool } from "./createTask.tool.js";
import { getTasksTool } from "./getTask.tool.js";
import { searchNotesTool } from "./searchnotes.tool.js";
import { updateTaskTool } from "./updateTask.tool.js";
import { webSearchTool } from "./webSearch.tool.js";

export const tools = [
  createTaskTool,
  getTasksTool,
  updateTaskTool,
  searchNotesTool,
  webSearchTool,
];