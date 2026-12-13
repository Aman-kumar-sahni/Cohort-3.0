import { randomUUID } from "node:crypto";

// Only capabilities issued by this module are valid.
const validCapabilities = new WeakMap();

export function issueApprovalCapability({
  operation,
  target,
  payloadHash,
  requestId,
}) {
  if (!requestId) {
    throw new Error("Request ID is required.");
  }

  const capability = Object.freeze({
    id: randomUUID(),
  });

  validCapabilities.set(capability, {
    operation,
    target,
    payloadHash,
    requestId,
  });

  return capability;
}

export function consumeApprovalCapability(
  capability,
  expected
) {
  if (
    !capability ||
    typeof capability !== "object"
  ) {
    throw new Error("Approval required. Operation denied.");
  }

  const stored = validCapabilities.get(capability);

  if (!stored) {
    throw new Error("Invalid or already-used approval.");
  }

  if (
    stored.operation !== expected.operation ||
    stored.target !== expected.target ||
    stored.payloadHash !== expected.payloadHash ||
    stored.requestId !== expected.requestId
  ) {
    throw new Error("Approval does not match this operation or request.");
  }

  // One-time use.
  validCapabilities.delete(capability);

  return true;
}