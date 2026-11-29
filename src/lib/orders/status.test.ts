import { describe, expect, it } from "vitest";
import {
  ACTIVE_STATUSES,
  ORDER_STATUSES,
  STATUS_LABELS,
  TERMINAL_STATUSES,
  canCustomerDo,
  canDownloadFinal,
  canTransition,
  isOrderStatus,
  isTerminal,
  nextStatuses,
} from "./status";

describe("order statuses", () => {
  it("labels every status", () => {
    for (const status of ORDER_STATUSES) {
      expect(STATUS_LABELS[status]).toBeTruthy();
    }
  });

  it("partitions active and terminal statuses", () => {
    for (const status of TERMINAL_STATUSES) {
      expect(ACTIVE_STATUSES).not.toContain(status);
    }
    expect([...ACTIVE_STATUSES, ...TERMINAL_STATUSES].sort()).toEqual([...ORDER_STATUSES].sort());
  });

  it("recognises known statuses only", () => {
    expect(isOrderStatus("in_progress")).toBe(true);
    expect(isOrderStatus("shipped")).toBe(false);
    expect(isOrderStatus(null)).toBe(false);
  });
});

describe("canTransition", () => {
  it("walks the happy path", () => {
    const path = [
      "submitted",
      "under_review",
      "quoted",
      "accepted",
      "awaiting_deposit",
      "deposit_review",
      "in_progress",
      "sketch_review",
      "in_progress",
      "awaiting_final_payment",
      "final_payment_review",
      "ready_to_deliver",
      "delivered",
      "completed",
    ] as const;
    for (let i = 0; i < path.length - 1; i += 1) {
      const from = path[i]!;
      const to = path[i + 1]!;
      expect(canTransition(from, to)).toBe(true);
    }
  });

  it("rejects skipping ahead", () => {
    expect(canTransition("submitted", "in_progress")).toBe(false);
    expect(canTransition("quoted", "delivered")).toBe(false);
    expect(canTransition("awaiting_deposit", "ready_to_deliver")).toBe(false);
  });

  it("never allows a no-op transition", () => {
    for (const status of ORDER_STATUSES) {
      expect(canTransition(status, status)).toBe(false);
    }
  });

  it("allows payment proofs to be re-submitted after rejection", () => {
    expect(canTransition("deposit_review", "awaiting_deposit")).toBe(true);
    expect(canTransition("final_payment_review", "awaiting_final_payment")).toBe(true);
  });

  it("allows cancellation and refunds", () => {
    expect(canTransition("in_progress", "cancelled")).toBe(true);
    expect(canTransition("cancelled", "refunded")).toBe(true);
    expect(canTransition("completed", "refunded")).toBe(true);
  });

  it("keeps terminal states closed", () => {
    for (const status of TERMINAL_STATUSES) {
      const allowed = nextStatuses(status);
      expect(allowed).toEqual(status === "cancelled" || status === "completed" ? ["refunded"] : []);
      expect(isTerminal(status)).toBe(true);
    }
  });

  it("can resume from on_hold into active work", () => {
    expect(canTransition("on_hold", "in_progress")).toBe(true);
    expect(canTransition("on_hold", "awaiting_deposit")).toBe(true);
    expect(canTransition("on_hold", "on_hold")).toBe(false);
    expect(canTransition("on_hold", "completed")).toBe(false);
  });
});

describe("customer permissions", () => {
  it("only allows quote acceptance while quoted", () => {
    expect(canCustomerDo("accept_quote", "quoted")).toBe(true);
    expect(canCustomerDo("accept_quote", "under_review")).toBe(false);
    expect(canCustomerDo("accept_quote", "in_progress")).toBe(false);
  });

  it("only allows sketch approval during sketch review", () => {
    expect(canCustomerDo("approve_sketch", "sketch_review")).toBe(true);
    expect(canCustomerDo("request_revision", "sketch_review")).toBe(true);
    expect(canCustomerDo("approve_sketch", "in_progress")).toBe(false);
  });

  it("only accepts payment proof when a payment is due", () => {
    expect(canCustomerDo("submit_payment_proof", "awaiting_deposit")).toBe(true);
    expect(canCustomerDo("submit_payment_proof", "awaiting_final_payment")).toBe(true);
    expect(canCustomerDo("submit_payment_proof", "in_progress")).toBe(false);
  });

  it("never exposes finals before the final payment is confirmed", () => {
    expect(canDownloadFinal("final_payment_review")).toBe(false);
    expect(canDownloadFinal("awaiting_final_payment")).toBe(false);
    expect(canDownloadFinal("in_progress")).toBe(false);
    expect(canDownloadFinal("ready_to_deliver")).toBe(true);
    expect(canDownloadFinal("delivered")).toBe(true);
    expect(canDownloadFinal("completed")).toBe(true);
  });

  it("blocks messaging in terminal states", () => {
    expect(canCustomerDo("send_message", "cancelled")).toBe(false);
    expect(canCustomerDo("send_message", "refunded")).toBe(false);
    expect(canCustomerDo("send_message", "quoted")).toBe(true);
  });
});
