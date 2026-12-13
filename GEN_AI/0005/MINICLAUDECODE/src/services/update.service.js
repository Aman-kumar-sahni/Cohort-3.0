import fs from "node:fs/promises";
import { createHash } from "node:crypto";

import {
  resolveSafePath,
} from "../security/path-security.js";

import {
  consumeApprovalCapability,
} from "../security/approval-capability.js";

const MAX_FILE_SIZE = 1024 * 1024;

function createPayloadHash(operation, target, preview) {
  return createHash("sha256")
    .update(JSON.stringify({
      operation,
      target,
      preview,
    }))
    .digest("hex");
}

// UPDATE FILE
export async function updateFile(
  workspaceRoot,
  requestedPath,
  newContent,
  capability = null,
  requestId = null
) {
  if (typeof newContent !== "string") {
    throw new Error("New content must be a string.");
  }

  if (Buffer.byteLength(newContent, "utf-8") > MAX_FILE_SIZE) {
    throw new Error("New content exceeds maximum size of 1 MB.");
  }

  if (newContent.includes("\0")) {
    throw new Error("Binary content is not supported.");
  }

  const {
    absolutePath,
    relativePath,
    stats,
  } = await resolveSafePath(workspaceRoot, requestedPath);

  if (!stats.isFile()) {
    throw new Error("Provided path is not a file.");
  }

  if (stats.size > MAX_FILE_SIZE) {
    throw new Error("File exceeds maximum size of 1 MB.");
  }

  const oldContent = await fs.readFile(absolutePath, "utf-8");

  if (oldContent.includes("\0")) {
    throw new Error("Binary files are not supported.");
  }

  if (oldContent === newContent) {
    return {
      status: "unchanged",
      path: relativePath,
      message: "File already contains this content.",
    };
  }

  const preview = {
    status: "approval_required",
    operation: "update_file",
    path: relativePath,
    oldContent,
    newContent,
    message: "Approve before updating this file.",
  };

  // No capability means preview only.
  if (!capability) {
    return preview;
  }

  // Validate one-time approval capability.
 consumeApprovalCapability(capability, {
  operation: "update_file",
  target: requestedPath,
  payloadHash: createPayloadHash(
    "update_file",
    requestedPath,
    preview
  ),
  requestId,
});

  // Perform update.
  const fileHandle = await fs.open(absolutePath, "r+");

  try {
    await fileHandle.truncate(0);
    await fileHandle.writeFile(newContent, "utf-8");
    await fileHandle.sync();
  } finally {
    await fileHandle.close();
  }

  return {
    status: "updated",
    path: relativePath,
    message: "File updated successfully.",
  };
}