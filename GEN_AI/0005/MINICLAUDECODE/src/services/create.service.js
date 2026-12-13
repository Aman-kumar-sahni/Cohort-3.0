import fs from "node:fs/promises";

import {
  resolveSafePath,
} from "../security/path-security.js";

import {
  consumeApprovalCapability,
} from "../security/approval-capability.js";

import { createHash } from "node:crypto";


function createPayloadHash(operation, target, preview) {
  return createHash("sha256")
    .update(JSON.stringify({
      operation,
      target,
      preview,
    }))
    .digest("hex");
}


// CREATE FILE
export async function createFile(
  workspaceRoot,
  requestedPath,
  content,
  capability = null,
  requestId = null
) {
  if (typeof content !== "string") {
    throw new Error("File content must be a string.");
  }

  const {
    absolutePath,
    relativePath,
    exists,
  } = await resolveSafePath(
    workspaceRoot,
    requestedPath,
    { allowMissing: true }
  );

  if (exists) {
    throw new Error("File already exists. Overwriting is not allowed.");
  }

  const preview = {
    status: "approval_required",
    operation: "create_file",
    path: relativePath,
    content,
    message: "Approve before creating this file.",
  };

  if (!capability) {
    return preview;
  }

 consumeApprovalCapability(capability, {
  operation: "create_file",
  target: requestedPath,
  payloadHash: createPayloadHash("create_file", requestedPath, preview),
  requestId,
});

  await fs.writeFile(absolutePath, content, {
    encoding: "utf-8",
    flag: "wx",
  });

  return {
    status: "created",
    path: relativePath,
    message: "File created successfully.",
  };
}


// CREATE FOLDER
export async function createFolder(
  workspaceRoot,
  requestedPath,
  capability = null,
  requestId = null
){
  const {
    absolutePath,
    relativePath,
    exists,
  } = await resolveSafePath(
    workspaceRoot,
    requestedPath,
    { allowMissing: true }
  );

  if (exists) {
    throw new Error("Path already exists.");
  }

  const preview = {
    status: "approval_required",
    operation: "create_folder",
    path: relativePath,
    message: "Approve before creating this folder.",
  };

  if (!capability) {
    return preview;
  }

  consumeApprovalCapability(capability, {
  operation: "create_folder",
  target: requestedPath,
  payloadHash: createPayloadHash("create_folder", requestedPath, preview),
  requestId,
});

  await fs.mkdir(absolutePath);

  return {
    status: "created",
    path: relativePath,
    message: "Folder created successfully.",
  };
}


