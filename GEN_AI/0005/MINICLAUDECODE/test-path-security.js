import { initializeWorkspace } from "./src/services/workspace.service.js";
import { resolveSafePath } from "./src/security/path-security.js";

async function testPathSecurity() {
  const workspace = await initializeWorkspace();

  const testPaths = [
    "../../package.json",
    "../../../sastra-test.txt",
    "../outside.txt",
    "package.json",
    "src/index.js",
  ];

  for (const testPath of testPaths) {
    try {
      const result = await resolveSafePath(
        workspace.root,
        testPath
      );

      console.log("ALLOWED:", testPath);
      console.log("Resolved:", result.absolutePath);
    } catch (error) {
      console.log("BLOCKED:", testPath);
      console.log("Reason:", error.message);
    }

    console.log("-------------------------");
  }
}

testPathSecurity().catch(console.error);