# Commission order flow

Implemented today as **pure logic only** — `src/lib/orders/status.ts` and
`src/lib/orders/pricing.ts`, covered by Vitest. The database tables, UI and emails that
drive these transitions arrive in Phases 3–5. Until then `/commission` creates a simple
`commissions` inquiry row.

## Ladder

```
submitted → under_review → quoted → accepted → awaiting_deposit → deposit_review
          → in_progress → sketch_review → (revisions_requested ↺) → in_progress
          → awaiting_final_payment → final_payment_review → ready_to_deliver
          → delivered → completed
```

Side exits from any active state: `on_hold`, `cancelled`. `cancelled` and `completed`
may end in `refunded`. `under_review` may end in `declined`; `quoted` may `expire`.

`on_hold` can resume into any active state because the paused-from status is recorded in
`order_status_history`, not on the row.

## Rules encoded in code

| Rule                                                                 | Where                                                    |
| -------------------------------------------------------------------- | -------------------------------------------------------- |
| Only the listed transitions are legal; a no-op is never a transition | `canTransition()`                                        |
| Terminal states have no exits (except refunds)                       | `nextStatuses()`, `TERMINAL_STATUSES`                    |
| A rejected payment proof returns to `awaiting_*_payment`             | transitions for `deposit_review`, `final_payment_review` |
| Customers may only accept/decline a quote while `quoted`             | `canCustomerDo("accept_quote")`                          |
| Sketch approval and revision requests only during `sketch_review`    | `canCustomerDo("approve_sketch"/"request_revision")`     |
| Payment proof only when a payment is due                             | `canCustomerDo("submit_payment_proof")`                  |
| Finals are never downloadable before the final payment is confirmed  | `canDownloadFinal()`                                     |
| Messaging is closed in terminal states                               | `canCustomerDo("send_message")`                          |

## Pricing

Quotes are a list of `{label, amountMinor}` lines (base, add-ons, adjustments) in integer
minor units with a currency. `buildQuote()` returns total, deposit (default 50 %) and
balance. Totals are computed server-side; the client preview is advisory only.

## Not built yet

- Database enforcement of the transitions (a transition-checking trigger/function).
- `order_status_history` append-only audit rows written on every change.
- Idempotent transitions (double-click or retried webhook must not advance twice).
- Access-token tracking links (`/order/$orderNumber?token=`), long random and revocable.
- Quote expiry checks, reminders, notifications.
- Payments: manual bKash/Nagad/bank proof confirmation (v1), hosted card/PayPal (v2).
- Admin kanban/table and the customer timeline UI.
