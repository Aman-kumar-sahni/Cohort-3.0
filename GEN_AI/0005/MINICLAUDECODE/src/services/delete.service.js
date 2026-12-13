import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

import {
  resolveSafePath,
  checkProtectedPath,
} from "../security/path-security.js";

import {
  consumeApprovalCapability,
} from "../security/approval-capability.js";

const PROTECTED_NAMES = new Set([
  ".git",
  "node_modules",
  "package.json",
  "package-lock.json",
]);

const SENSITIVE_PATTERNS = [
  /^\.env/i,
  /\.pem$/i,
  /\.key$/i,
  /secret/i,
  /credential/i,
  /^id_rsa/i,
];

function isProtectedName(name) {
  const lowerName = name.toLowerCase();

  return (
    PROTECTED_NAMES.has(lowerName) ||
    SENSITIVE_PATTERNS.some((pattern) => pattern.test(name))
  );
}

function createPayloadHash(operation, target, preview) {
  return createHash("sha256")
    .update(JSON.stringify({
      operation,
      target,
      preview,
    }))
    .digest("hex");
}

// Check entire folder before recursive deletion.
async function validateFolderForDeletion(directoryPath) {
  const entries = await fs.readdir(directoryPath, {
    withFileTypes: true,
  });

  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      throw new Error(
        `Deletion blocked: Symbolic link found: ${entry.name}`
      );
    }

    if (isProtectedName(entry.name)) {
      throw new Error(
        `Deletion blocked: Protected item found: ${entry.name}`
      );
    }

    const fullPath = path.join(directoryPath, entry.name);

    if (entry.isDirectory()) {
      await validateFolderForDeletion(fullPath);
    }
  }
}

// DELETE FILE
export async function deleteFile(
  workspaceRoot,
  requestedPath,
  capability = null,
  requestId = null
) {
  checkProtectedPath(requestedPath);

  const {
    absolutePath,
    relativePath,
    stats,
  } = await resolveSafePath(workspaceRoot, requestedPath);

  if (!stats.isFile()) {
    throw new Error("Target is not a file.");
  }

  const preview = {
    status: "approval_required",
    operation: "delete_file",
    path: relativePath,
    message: "Approve before deleting this file.",
  };

  if (!capability) {
    return preview;
  }

  consumeApprovalCapability(capability, {
    operation: "delete_file",
    target: requestedPath,
    payloadHash: createPayloadHash(
      "delete_file",
      requestedPath,
      preview
    ),  requestId,

  });

  await fs.unlink(absolutePath);

  return {
    status: "deleted",
    path: relativePath,
    message: "File deleted successfully.",
  };
}

// DELETE FOLDER
export async function deleteFolder(
  workspaceRoot,
  requestedPath,
  capability = null,
  requestId = null
){
  checkProtectedPath(requestedPath);

  const {
    absolutePath,
    relativePath,
    stats,
  } = await resolveSafePath(workspaceRoot, requestedPath);

  if (!stats.isDirectory()) {
    throw new Error("Target is not a directory.");
  }

  if (!relativePath) {
    throw new Error("Workspace root cannot be deleted.");
  }

  // Inspect every descendant before deletion.
  await validateFolderForDeletion(absolutePath);

  const preview = {
    status: "approval_required",
    operation: "delete_folder",
    path: relativePath,
    message: "Approve before deleting this folder.",
  };

  if (!capability) {
    return preview;
  }

  consumeApprovalCapability(capability, {
    operation: "delete_folder",
    target: requestedPath,
    payloadHash: createPayloadHash(
      "delete_folder",
      requestedPath,
      preview
    ),  requestId,

  });

  await fs.rm(absolutePath, {
    recursive: true,
    force: false,
  });

  return {
    status: "deleted",
    path: relativePath,
    message: "Folder deleted successfully.",
  };
}