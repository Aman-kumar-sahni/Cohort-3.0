import {
  createFile,
  createFolder,
} from "./src/services/create.service.js";

const workspaceRoot = process.cwd();

console.log("\n===== CREATE FILE PREVIEW =====");

const filePreview = await createFile(
  workspaceRoot,
  "test-output/hello.js",
  'console.log("Hello from Sastra!");'
);

console.log(filePreview);

console.log("\n===== CREATE FOLDER =====");

const folderResult = await createFolder(
  workspaceRoot,
  "test-output",
  true
);

console.log(folderResult);

console.log("\n===== CREATE FILE =====");

const fileResult = await createFile(
  workspaceRoot,
  "test-output/hello.js",
  'console.log("Hello from Sastra!");',
  true
);

console.log(fileResult);