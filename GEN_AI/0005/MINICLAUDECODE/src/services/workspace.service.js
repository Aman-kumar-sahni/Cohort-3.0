import fs from "node:fs/promises";
import path from "node:path";

import { resolveSafePath } from "../security/path-security.js";

const IGNORED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "coverage",
]);

// 1. INITIALIZE WORKSPACE
export async function initializeWorkspace() {
  try {
    const currentDirectory = process.cwd();
    const workspaceRoot = await fs.realpath(currentDirectory);

    const stats = await fs.stat(workspaceRoot);

    if (!stats.isDirectory()) {
      throw new Error("Workspace must be a directory.");
    }

    return {
      root: workspaceRoot,
      name: path.basename(workspaceRoot),
      initialized: true,
    };
  } catch (error) {
    throw new Error(
      `Workspace initialization failed: ${error.message}`
    );
  }
}

// 2. SCAN WORKSPACE
export async function scanWorkspace(directory) {
  const entries = await fs.readdir(directory, {
    withFileTypes: true,
  });

  const result = [];

  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;

    if (entry.name.startsWith(".env")) continue;

    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      if (IGNORED_DIRECTORIES.has(entry.name)) continue;

      const children = await scanWorkspace(fullPath);

      result.push({
        name: entry.name,
        type: "directory",
        children,
      });
    } else if (entry.isFile()) {
      result.push({
        name: entry.name,
        type: "file",
      });
    }
  }

  return result;
}

// 3. FORMAT PROJECT TREE
export function formatProjectTree(structure, prefix = "") {
  let output = "";

  structure.forEach((item, index) => {
    const isLast = index === structure.length - 1;

    const connector = isLast ? "└── " : "├── ";

    const isDirectory = item.type === "directory";

    output += `${prefix}${connector}${item.name}${isDirectory ? "/" : ""}\n`;

    if (isDirectory && item.children.length > 0) {
      const newPrefix = prefix + (isLast ? "    " : "│   ");

      output += formatProjectTree(item.children, newPrefix);
    }
  });

  return output;
}

// 4. RESOLVE WORKSPACE PATH
export async function resolveWorkspacePath(
  workspaceRoot,
  requestedPath
) {
  const result = await resolveSafePath(
    workspaceRoot,
    requestedPath,
    { allowRoot: true }
  );

  return result.absolutePath;
}