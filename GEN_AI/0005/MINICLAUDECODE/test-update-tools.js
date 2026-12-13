import { updateFile } from "./src/services/update.service.js";

const workspaceRoot = process.cwd();

const filePath = "test-output/hello.js";

const newContent = `
console.log("Hello from Sastra!");
console.log("File updated successfully!");
`;

console.log("\n===== UPDATE PREVIEW =====");

const preview = await updateFile(
  workspaceRoot,
  filePath,
  newContent
);

console.log(preview);

console.log("\n===== APPROVED UPDATE =====");

const result = await updateFile(
  workspaceRoot,
  filePath,
  newContent,
  true
);

console.log(result);

console.log("\n===== VERIFY UPDATED FILE =====");

const verification = await updateFile(
  workspaceRoot,
  filePath,
  newContent
);

console.log(verification);