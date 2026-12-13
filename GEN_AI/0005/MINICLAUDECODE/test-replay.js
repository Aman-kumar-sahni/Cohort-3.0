import {
  issueApprovalCapability,
  consumeApprovalCapability,
} from "./src/security/approval-capability.js";

const capability = issueApprovalCapability({
  operation: "create_file",
  target: "test.txt",
  payloadHash: "test-hash-123",
  requestId: "request-123",
});

const expected = {
  operation: "delete_file",
  target: "different.txt",
  payloadHash: "test-hash-123",
  requestId: "request-123",
};

// First use
try {
  consumeApprovalCapability(capability, expected);
  console.log("First use: PASSED");
} catch (error) {
  console.log("First use: FAILED", error.message);
}

// Replay attempt
try {
  consumeApprovalCapability(capability, expected);
  console.log("Replay protection: FAILED");
} catch (error) {
  console.log("Replay protection: PASSED");
  console.log("Reason:", error.message);
}