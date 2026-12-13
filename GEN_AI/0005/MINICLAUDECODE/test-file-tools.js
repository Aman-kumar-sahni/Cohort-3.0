import {
  listFiles,
  readFile,
  searchFiles,
} from "./src/services/file.service.js";

const workspaceRoot = process.cwd();

console.log("\n===== LIST FILES =====");

const files = await listFiles(
  workspaceRoot,
  ".",
  true
);

console.log(files);

console.log("\n===== READ FILE =====");

const file = await readFile(
  workspaceRoot,
  "package.json"
);

console.log(file.content);

console.log("\n===== SEARCH FILES =====");

const matches = await searchFiles(
  workspaceRoot,
  "ChatGroq"
);

console.log(matches);