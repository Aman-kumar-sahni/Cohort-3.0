import { tool } from "@langchain/core/tools";
import { interrupt } from "@langchain/langgraph";
import { z } from "zod";
import { createHash } from "node:crypto";
import {
  issueApprovalCapability,
} from "../security/approval-capability.js";
import {
  listFiles,
  readFile,
  searchFiles,
} from "../services/file.service.js";

import {
  createFile,
  createFolder,
} from "../services/create.service.js";

import { updateFile } from "../services/update.service.js";

import {
  deleteFile,
  deleteFolder,
} from "../services/delete.service.js";

// Common approval handler for every mutating operation.
async function executeWithApproval({
  operation,
  target,
  preview,
  requestId,
  execute,
}) {
  if (!requestId) {
    throw new Error("Request ID is missing.");
  }

  const payload = JSON.stringify({
    operation,
    target,
    preview,
  });

  const payloadHash = createHash("sha256")
    .update(payload)
    .digest("hex");

  const approvalId = payloadHash.slice(0, 32);

  const decision = interrupt({
    type: "approval_required",
    approvalId,
    operation,
    target,
    payloadHash,
    requestId,
    preview,
    message: `Do you approve this ${operation} operation?`,
  });

  if (
    !decision ||
    decision.approved !== true ||
    decision.approvalId !== approvalId ||
    decision.payloadHash !== payloadHash||
    decision.requestId !== requestId
  ) {
    return JSON.stringify({
      status: "rejected",
      operation,
      target,
      message: "Approval validation failed. No changes were made.",
    });
  }

  const capability = issueApprovalCapability({
    operation,
    target,
    payloadHash,
    requestId,
  });

  const result = await execute(capability, requestId);

  return JSON.stringify({
    status: "executed",
    operation,
    target,
    result,
  });
}
export function createFilesystemTools(workspaceRoot) {
  const listFilesTool = tool(
    async ({ directory, recursive }) => {
      const result = await listFiles(
        workspaceRoot,
        directory,
        recursive
      );

      return JSON.stringify(result);
    },
    {
      name: "list_files",
      description: "List files and folders inside the project.",
      schema: z.object({
        directory: z.string().default("."),
        recursive: z.boolean().default(false),
      }),
    }
  );

  const readFileTool = tool(
    async ({ filePath }) => {
      const result = await readFile(
        workspaceRoot,
        filePath
      );

      return result.content;
    },
    {
      name: "read_file",
      description: "Read the content of a project file.",
      schema: z.object({
        filePath: z.string(),
      }),
    }
  );

  const searchFilesTool = tool(
    async ({ searchText }) => {
      const result = await searchFiles(
        workspaceRoot,
        searchText
      );

      return JSON.stringify(result);
    },
    {
      name: "search_files",
      description: "Search for text inside project files.",
      schema: z.object({
        searchText: z.string(),
      }),
    }
  );

  const createFileTool = tool(
async ({ filePath, content }, config) => {     
   // Generate preview without modifying anything.
      const preview = await createFile(
        workspaceRoot,
        filePath,
        content
      );

     return executeWithApproval({
  operation: "create_file",
  target: filePath,
  preview,
  requestId: config?.configurable?.request_id,
  execute: (capability, requestId) =>
    createFile(
      workspaceRoot,
      filePath,
      content,
      capability,
      requestId
    ),
});
    },
    {
      name: "create_file",
      description: "Create a new file after explicit user approval.",
      schema: z.object({
        filePath: z.string(),
        content: z.string(),
      }),
    }
  );

 const createFolderTool = tool(
  async ({ folderPath }, config) => {
    const preview = await createFolder(
      workspaceRoot,
      folderPath
    );

    return executeWithApproval({
      operation: "create_folder",
      target: folderPath,
      preview,
      requestId: config?.configurable?.request_id,
      execute: (capability, requestId) =>
        createFolder(
          workspaceRoot,
          folderPath,
          capability,
          requestId
        ),
    });
  },
  {
    name: "create_folder",
    description: "Create a new folder after explicit user approval.",
    schema: z.object({
      folderPath: z.string(),
    }),
  }
);
 const updateFileTool = tool(
  async ({ filePath, newContent }, config) => {
    const preview = await updateFile(
      workspaceRoot,
      filePath,
      newContent
    );

    return executeWithApproval({
      operation: "update_file",
      target: filePath,
      preview,
      requestId: config?.configurable?.request_id,
      execute: (capability, requestId) =>
        updateFile(
          workspaceRoot,
          filePath,
          newContent,
          capability,
          requestId
        ),
    });
  },
  {
    name: "update_file",
    description: "Update a file after explicit user approval.",
    schema: z.object({
      filePath: z.string(),
      newContent: z.string(),
    }),
  }
);
const deleteFileTool = tool(
  async ({ filePath }, config) => {
    const preview = await deleteFile(
      workspaceRoot,
      filePath
    );

    return executeWithApproval({
      operation: "delete_file",
      target: filePath,
      preview,
      requestId: config?.configurable?.request_id,
      execute: (capability, requestId) =>
        deleteFile(
          workspaceRoot,
          filePath,
          capability,
          requestId
        ),
    });
  },
  {
    name: "delete_file",
    description: "Delete a file after explicit user approval.",
    schema: z.object({
      filePath: z.string(),
    }),
  }
);
 const deleteFolderTool = tool(
  async ({ folderPath }, config) => {
    const preview = await deleteFolder(
      workspaceRoot,
      folderPath
    );

    return executeWithApproval({
      operation: "delete_folder",
      target: folderPath,
      preview,
      requestId: config?.configurable?.request_id,
      execute: (capability, requestId) =>
        deleteFolder(
          workspaceRoot,
          folderPath,
          capability,
          requestId
        ),
    });
  },
  {
    name: "delete_folder",
    description: "Delete a folder after explicit user approval.",
    schema: z.object({
      folderPath: z.string(),
    }),
  }
);

  return [
    listFilesTool,
    readFileTool,
    searchFilesTool,
    createFileTool,
    createFolderTool,
    updateFileTool,
    deleteFileTool,
    deleteFolderTool,
  ];
}