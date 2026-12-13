import fs from "node:fs/promises";
import path from "node:path";

const SENSITIVE_NAMES = new Set([
  ".env",
  ".git",
  "id_rsa",
]);

const PROTECTED_NAMES = new Set([
  ".git",
  "node_modules",
  "package.json",
  "package-lock.json",
]);

const SENSITIVE_PATTERNS = [
  /^\.env\./i,
  /\.pem$/i,
  /\.key$/i,
  /secret/i,
  /credential/i,
];

function isInsideWorkspace(root, target) {
  const relative = path.relative(root, target);

  return (
    relative === "" ||
    (
      relative !== ".." &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative)
    )
  );
}

function validatePathNames(relativePath) {
  const parts = relativePath.split(/[\\/]+/);

  for (const part of parts) {
    if (
      SENSITIVE_NAMES.has(part.toLowerCase()) ||
      SENSITIVE_PATTERNS.some((pattern) => pattern.test(part))
    ) {
      throw new Error("Access denied: Sensitive path.");
    }
  }
}

export async function resolveSafePath(
  workspaceRoot,
  requestedPath,
  { allowMissing = false, allowRoot = false } = {}
) {
  if (
    typeof requestedPath !== "string" ||
    !requestedPath.trim() ||
    requestedPath.includes("\0")
  ) {
    throw new Error("Invalid workspace path.");
  }

  const root = await fs.realpath(workspaceRoot);
  const absolutePath = path.resolve(root, requestedPath);

  if (!isInsideWorkspace(root, absolutePath)) {
    throw new Error("Access denied: Path outside workspace.");
  }

  const relativePath = path.relative(root, absolutePath);

  if (!relativePath) {
    if (!allowRoot) {
      throw new Error("Access denied: Workspace root is protected.");
    }

    return {
      root,
      absolutePath,
      relativePath,
      exists: true,
      stats: await fs.lstat(root),
    };
  }

  validatePathNames(relativePath);

  const parts = relativePath.split(path.sep);
  let currentPath = root;
  let stats;

  for (let index = 0; index < parts.length; index++) {
    currentPath = path.join(currentPath, parts[index]);

    try {
      stats = await fs.lstat(currentPath);
    } catch (error) {
      if (error.code === "ENOENT" && allowMissing && index === parts.length - 1) {
        return {
          root,
          absolutePath,
          relativePath,
          exists: false,
          stats: null,
        };
      }

      throw error;
    }

    if (stats.isSymbolicLink()) {
      throw new Error("Access denied: Symbolic links are not allowed.");
    }

    if (index < parts.length - 1 && !stats.isDirectory()) {
      throw new Error("Invalid path: Parent is not a directory.");
    }
  }

  return {
    root,
    absolutePath,
    relativePath,
    exists: true,
    stats,
  };
}

export function checkProtectedPath(requestedPath) {
  if (typeof requestedPath !== "string") {
    throw new Error("Invalid path.");
  }

  const parts = requestedPath.split(/[\\/]+/);

  for (const part of parts) {
    if (PROTECTED_NAMES.has(part.toLowerCase())) {
      throw new Error(`Access denied: Protected path "${part}".`);
    }
  }
}