import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";

import { resolveSafePath } from "./src/security/path-security.js";

const tempRoot = await fs.mkdtemp(
  path.join(os.tmpdir(), "sastra-security-")
);

const workspace = path.join(tempRoot, "workspace");

await fs.mkdir(workspace);

try {
  // Test 1: Normal file
  await fs.writeFile(
    path.join(workspace, "test.js"),
    "console.log('Hello');"
  );

  const normal = await resolveSafePath(
    workspace,
    "test.js"
  );

  assert.equal(normal.exists, true);
  console.log("PASS: Normal file access");

  // Test 2: Outside workspace
  await assert.rejects(
    () => resolveSafePath(workspace, "../outside.txt")
  );

  console.log("PASS: Outside workspace blocked");

  // Test 3: Sensitive file
  await fs.writeFile(
    path.join(workspace, ".env"),
    "SECRET=value"
  );

  await assert.rejects(
    () => resolveSafePath(workspace, ".env")
  );

  console.log("PASS: Sensitive file blocked");

  // Test 4: Missing destination
  const missing = await resolveSafePath(
    workspace,
    "new-file.js",
    { allowMissing: true }
  );

  assert.equal(missing.exists, false);
  console.log("PASS: Missing destination allowed");

  // Test 5: Workspace root
  await assert.rejects(
    () => resolveSafePath(workspace, ".", {
      allowRoot: false,
    })
  );

  console.log("PASS: Workspace root protected");

  // Test 6: Symlink
  const outsideFile = path.join(tempRoot, "outside.txt");

  await fs.writeFile(outsideFile, "Outside data");

  try {
    await fs.symlink(
      outsideFile,
      path.join(workspace, "outside-link.txt")
    );

    await assert.rejects(
      () => resolveSafePath(workspace, "outside-link.txt")
    );

    console.log("PASS: Symlink blocked");
  } catch (error) {
    if (error.code === "EPERM" || error.code === "EACCES") {
      console.log("SKIP: Symlink test requires permission");
    } else {
      throw error;
    }
  }

  console.log("\nAll security tests completed.");
} finally {
  await fs.rm(tempRoot, {
    recursive: true,
    force: true,
  });
}