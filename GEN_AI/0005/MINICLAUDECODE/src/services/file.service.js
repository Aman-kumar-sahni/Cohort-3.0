import fs from "node:fs/promises";
import path from "node:path";

// Directories that should not be scanned
const IGNORED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "coverage",
]);

const MAX_FILE_SIZE = 1024 * 1024; // 1 MB

// Sensitive files should never be exposed
function isSensitiveFile(fileName) {
  const lowerName = fileName.toLowerCase();

  return (
    lowerName === ".env" ||
    lowerName.startsWith(".env.") ||
    lowerName.endsWith(".pem") ||
    lowerName.endsWith(".key") ||
    lowerName.includes("secret") ||
    lowerName.includes("credential") ||
    lowerName === "id_rsa"
  );
}

// Verify that a path stays inside the workspace
async function resolveSafePath(workspaceRoot, requestedPath) {
  const root = await fs.realpath(workspaceRoot);

  const absolutePath = path.resolve(root, requestedPath);

  const relativePath = path.relative(root, absolutePath);

  if (
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Access denied: Path is outside the workspace.");
  }

  const realPath = await fs.realpath(absolutePath);

  const realRelativePath = path.relative(root, realPath);

  if (
    realRelativePath === ".." ||
    realRelativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(realRelativePath)
  ) {
    throw new Error("Access denied: Symlink points outside workspace.");
  }

  return realPath;
}

// 1. LIST FILES
export async function listFiles(
  workspaceRoot,
  requestedPath = ".",
  recursive = false
) {
  const directoryPath = await resolveSafePath(
    workspaceRoot,
    requestedPath
  );

  const stats = await fs.stat(directoryPath);

  if (!stats.isDirectory()) {
    throw new Error("Provided path is not a directory.");
  }

  const results = [];

  async function scanDirectory(currentPath) {
    const entries = await fs.readdir(currentPath, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;

      if (isSensitiveFile(entry.name)) continue;

      const fullPath = path.join(currentPath, entry.name);

      const relativePath = path.relative(
        workspaceRoot,
        fullPath
      );

      if (entry.isDirectory()) {
        if (IGNORED_DIRECTORIES.has(entry.name)) continue;

        results.push({
          name: entry.name,
          path: relativePath,
          type: "directory",
        });

        if (recursive) {
          await scanDirectory(fullPath);
        }
      } else if (entry.isFile()) {
        const fileStats = await fs.stat(fullPath);

        results.push({
          name: entry.name,
          path: relativePath,
          type: "file",
          size: fileStats.size,
        });
      }
    }
  }

  await scanDirectory(directoryPath);

  return results;
}

// 2. READ FILE
export async function readFile(workspaceRoot, requestedPath) {
  const fileName = path.basename(requestedPath);

  if (isSensitiveFile(fileName)) {
    throw new Error("Access denied: Sensitive file.");
  }

  const filePath = await resolveSafePath(
    workspaceRoot,
    requestedPath
  );

  const stats = await fs.stat(filePath);

  if (!stats.isFile()) {
    throw new Error("Provided path is not a file.");
  }

  if (stats.size > MAX_FILE_SIZE) {
    throw new Error("File is too large to read (maximum 1 MB).");
  }

  const content = await fs.readFile(filePath, "utf-8");

  if (content.includes("\0")) {
    throw new Error("Binary files are not supported.");
  }

  return {
    path: path.relative(workspaceRoot, filePath),
    content,
    size: stats.size,
  };
}

// 3. SEARCH FILES
export async function searchFiles(
  workspaceRoot,
  searchText,
  maxResults = 50
) {
  if (!searchText || !searchText.trim()) {
    throw new Error("Search text cannot be empty.");
  }

  const root = await fs.realpath(workspaceRoot);

  const results = [];

  const query = searchText.toLowerCase();

  async function scanDirectory(directoryPath) {
    if (results.length >= maxResults) return;

    const entries = await fs.readdir(directoryPath, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      if (results.length >= maxResults) return;

      if (entry.isSymbolicLink()) continue;

      if (isSensitiveFile(entry.name)) continue;

      const fullPath = path.join(directoryPath, entry.name);

      if (entry.isDirectory()) {
        if (IGNORED_DIRECTORIES.has(entry.name)) continue;

        await scanDirectory(fullPath);
      } else if (entry.isFile()) {
        const stats = await fs.stat(fullPath);

        if (stats.size > MAX_FILE_SIZE) continue;

        const content = await fs.readFile(fullPath, "utf-8");

        if (content.includes("\0")) continue;

        const lines = content.split(/\r?\n/);

        for (let index = 0; index < lines.length; index++) {
          if (lines[index].toLowerCase().includes(query)) {
            results.push({
              file: path.relative(root, fullPath),
              line: index + 1,
              content: lines[index].trim(),
            });

            if (results.length >= maxResults) return;
          }
        }
      }
    }
  }

  await scanDirectory(root);

  return results;
}