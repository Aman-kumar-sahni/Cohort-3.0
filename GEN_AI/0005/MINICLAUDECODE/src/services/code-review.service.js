import path from "node:path";

import {
  listFiles,
  readFile,
} from "./file.service.js";

// Supported source-code extensions
const SUPPORTED_EXTENSIONS = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".cjs",
  ".py",
  ".java",
  ".cpp",
  ".c",
  ".h",
  ".cs",
  ".go",
  ".rs",
  ".php",
  ".rb",
  ".html",
  ".css",
  ".scss",
]);

const MAX_FILES = 15;
const MAX_TOTAL_CHARACTERS = 20000;

// Collect project files for code review.
export async function collectProjectFiles(workspaceRoot) {
  const files = await listFiles(
    workspaceRoot,
    ".",
    true
  );

  const sourceFiles = files.filter((file) => {
    if (file.type !== "file") return false;

    const extension = path.extname(file.name).toLowerCase();

    return SUPPORTED_EXTENSIONS.has(extension);
  });

  const selectedFiles = sourceFiles.slice(0, MAX_FILES);

  const reviewFiles = [];

  let totalCharacters = 0;

  for (const file of selectedFiles) {
    if (totalCharacters >= MAX_TOTAL_CHARACTERS) {
      break;
    }

    const result = await readFile(
      workspaceRoot,
      file.path
    );

    const remainingCharacters =
      MAX_TOTAL_CHARACTERS - totalCharacters;

    const content = result.content.slice(
      0,
      remainingCharacters
    );

    reviewFiles.push({
      path: file.path,
      content,
      truncated: content.length < result.content.length,
    });

    totalCharacters += content.length;
  }

  return {
    files: reviewFiles,
    totalFilesFound: sourceFiles.length,
    totalFilesReviewed: reviewFiles.length,
    truncated:
      sourceFiles.length > reviewFiles.length ||
      reviewFiles.some((file) => file.truncated),
  };
}