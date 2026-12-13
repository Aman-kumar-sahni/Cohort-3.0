import {
    resolveWorkspacePath
} from "./src/services/workspace.service.js";

const workspaceRoot = process.cwd();

const testPaths = [
    "src/index.js",
    "package.json",
    "src/config/llm.js"
];

for (const filePath of testPaths) {

    try {

        const result = resolveWorkspacePath(
            workspaceRoot,
            filePath
        );

        console.log("ALLOWED:", result);

    } catch (error) {

        console.log("BLOCKED:", error.message);

    }

}


// Test outside workspace
try {

    resolveWorkspacePath(
        workspaceRoot,
        "../../secret.txt"
    );

} catch (error) {

    console.log("\nSecurity Test:", error.message);

}