import {
  deleteFile,
  deleteFolder,
} from "./src/services/delete.service.js";

const workspaceRoot = process.cwd();

console.log("\n===== DELETE FILE PREVIEW =====");

const filePreview = await deleteFile(
  workspaceRoot,
  "test-output/hello.js"
);

console.log(filePreview);

console.log("\n===== DELETE FILE =====");

const fileResult = await deleteFile(
  workspaceRoot,
  "test-output/hello.js",
  true
);

console.log(fileResult);

console.log("\n===== DELETE FOLDER PREVIEW =====");

const folderPreview = await deleteFolder(
  workspaceRoot,
  "test-output"
);

console.log(folderPreview);

console.log("\n===== DELETE FOLDER =====");

const folderResult = await deleteFolder(
  workspaceRoot,
  "test-output",
  true
);

console.log(folderResult);