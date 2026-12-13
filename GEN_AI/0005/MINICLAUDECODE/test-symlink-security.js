import {
  issueApprovalCapability,
  consumeApprovalCapability,
} from "./src/security/approval-capability.js";

const capability = issueApprovalCapability({
  operation: "create_file",
  target: "src/test.js",
  payloadHash: "original-hash",
});

const tests = [
  {
    name: "Operation Tampering",
    expected: {
      operation: "delete_file",
      target: "src/test.js",
      payloadHash: "original-hash",
    },
  },
  {
    name: "Target Tampering",
    expected: {
      operation: "create_file",
      target: "src/other.js",
      payloadHash: "original-hash",
    },
  },
  {
    name: "Payload Tampering",
    expected: {
      operation: "create_file",
      target: "src/test.js",
      payloadHash: "modified-hash",
    },
  },
];

for (const test of tests) {
  const freshCapability = issueApprovalCapability({
    operation: "create_file",
    target: "src/test.js",
    payloadHash: "original-hash",
  });

  try {
    consumeApprovalCapability(
      freshCapability,
      test.expected
    );

    console.log(`FAILED: ${test.name} was accepted.`);
  } catch (error) {
    console.log(`PASSED: ${test.name} blocked.`);
    console.log(error.message);
  }
}