/**
 * Commission order state machine (pure, no I/O).
 *
 * This mirrors the transitions enforced in the database (AGENTS.md §6).
 * It is used to decide which actions the UI may offer; the database remains
 * the authority and must reject anything this module disallows.
 */

export const ORDER_STATUSES = [
  "submitted",
  "under_review",
  "quoted",
  "accepted",
  "awaiting_deposit",
  "deposit_review",
  "in_progress",
  "sketch_review",
  "revisions_requested",
  "awaiting_final_payment",
  "final_payment_review",
  "ready_to_deliver",
  "delivered",
  "completed",
  "declined",
  "expired",
  "cancelled",
  "on_hold",
  "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** States where the order is still being worked on, in either direction. */
export const ACTIVE_STATUSES: readonly OrderStatus[] = [
  "submitted",
  "under_review",
  "quoted",
  "accepted",
  "awaiting_deposit",
  "deposit_review",
  "in_progress",
  "sketch_review",
  "revisions_requested",
  "awaiting_final_payment",
  "final_payment_review",
  "ready_to_deliver",
  "delivered",
  "on_hold",
];

/** States that no longer advance the order. */
export const TERMINAL_STATUSES: readonly OrderStatus[] = [
  "completed",
  "declined",
  "expired",
  "cancelled",
  "refunded",
];

/** Human labels for the customer portal and the admin CMS. */
export const STATUS_LABELS: Record<OrderStatus, string> = {
  submitted: "Submitted",
  under_review: "Being reviewed",
  quoted: "Quote ready",
  accepted: "Quote accepted",
  awaiting_deposit: "Awaiting deposit",
  deposit_review: "Deposit being confirmed",
  in_progress: "In progress",
  sketch_review: "Your sketch is ready",
  revisions_requested: "Revisions requested",
  awaiting_final_payment: "Awaiting final payment",
  final_payment_review: "Final payment being confirmed",
  ready_to_deliver: "Ready to download",
  delivered: "Delivered",
  completed: "Completed",
  declined: "Declined",
  expired: "Quote expired",
  cancelled: "Cancelled",
  on_hold: "On hold",
  refunded: "Refunded",
};

/**
 * Allowed forward transitions. `on_hold` may resume into any active state,
 * because the status the order was paused from is recorded in
 * order_status_history rather than on the row.
 */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  submitted: ["under_review", "cancelled", "on_hold"],
  under_review: ["quoted", "declined", "cancelled", "on_hold"],
  quoted: ["accepted", "expired", "cancelled", "on_hold"],
  accepted: ["awaiting_deposit", "cancelled", "on_hold"],
  awaiting_deposit: ["deposit_review", "cancelled", "on_hold"],
  // A rejected payment proof sends the order back to awaiting_deposit.
  deposit_review: ["in_progress", "awaiting_deposit", "cancelled"],
  in_progress: ["sketch_review", "awaiting_final_payment", "cancelled", "on_hold"],
  sketch_review: ["revisions_requested", "in_progress", "cancelled", "on_hold"],
  revisions_requested: ["in_progress", "cancelled", "on_hold"],
  awaiting_final_payment: ["final_payment_review", "cancelled", "on_hold"],
  final_payment_review: ["ready_to_deliver", "awaiting_final_payment", "cancelled"],
  ready_to_deliver: ["delivered", "cancelled"],
  delivered: ["completed"],
  completed: ["refunded"],
  cancelled: ["refunded"],
  // A declined request never took payment, and an expired quote never advanced.
  declined: [],
  expired: [],
  on_hold: ACTIVE_STATUSES.filter((s) => s !== "on_hold"),
  refunded: [],
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function isTerminal(status: OrderStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

/** True when the order may move from `from` to `to`. Same-state is never a transition. */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Statuses the order can move to next, for building action menus. */
export function nextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return TRANSITIONS[from];
}

/**
 * Customer-initiated actions are strictly limited (AGENTS.md §6).
 * Returns whether `action` is permitted while the order sits in `status`.
 */
export type CustomerAction =
  | "accept_quote"
  | "decline_quote"
  | "upload_reference"
  | "submit_payment_proof"
  | "approve_sketch"
  | "request_revision"
  | "send_message"
  | "download_final";

const CUSTOMER_ACTIONS: Record<CustomerAction, readonly OrderStatus[]> = {
  accept_quote: ["quoted"],
  decline_quote: ["quoted"],
  upload_reference: [
    "submitted",
    "under_review",
    "in_progress",
    "sketch_review",
    "revisions_requested",
  ],
  submit_payment_proof: ["awaiting_deposit", "awaiting_final_payment"],
  approve_sketch: ["sketch_review"],
  request_revision: ["sketch_review"],
  send_message: ACTIVE_STATUSES,
  download_final: ["ready_to_deliver", "delivered", "completed"],
};

export function canCustomerDo(action: CustomerAction, status: OrderStatus): boolean {
  return CUSTOMER_ACTIONS[action].includes(status);
}

/** Final deliverables stay hidden until the final payment is confirmed. */
export function canDownloadFinal(status: OrderStatus): boolean {
  return canCustomerDo("download_final", status);
}
