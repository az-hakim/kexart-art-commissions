# Commission order flow

Two things exist, and they are deliberately not the same size:

1. **The full ladder below** as pure logic — `src/lib/orders/status.ts` and
   `src/lib/orders/pricing.ts`, covered by Vitest. Nothing enforces it in the database
   yet, so it is a design reference, not live behaviour.
2. **A lean live flow** on the `commissions` table: submit → review → status/quote →
   two-way messages and a deposit step, with the customer following it at
   `/track/<access_token>`. Once the quote is accepted the customer adds their
   bKash/Nagad transaction ID and an optional proof note (`submit_commission_deposit`),
   which sets `deposit_review`; the studio confirms or rejects it in `/admin`. There is
   still no payment gateway, no uploaded proof file and no enforced state-transition guard
   in the database.

When Phases 4–5 land, the tables and triggers move to the ladder below; until then treat
status as a label the studio sets, restricted to `new`, `in_discussion`, `accepted`,
`deposit_review`, `in_progress`, `completed`, `declined`.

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

## Live lean flow today

```
/commission form -> commissions row (64-char access_token)
  -> customer email with /track/<token> + studio alert
  -> studio sets status / quote / deposit / ETA / public note in /admin
  -> "Email update" notifies the customer with the same link
  -> customer reads the status and replies at /track/<token> (throttled RPC)
  -> studio replies from the admin thread
```

Status labels shown to the customer: being reviewed, in discussion, accepted — waiting
for deposit, in progress, completed, declined (`STATUS_LABELS` in
`src/lib/commission.functions.ts`). Quote, deposit and ETA are free-text strings today,
not integers with a currency.

## Not built yet

- Database enforcement of the transitions (a transition-checking trigger/function).
- `order_status_history` append-only audit rows written on every change.
- Idempotent transitions (double-click or retried webhook must not advance twice).
- `/order/$orderNumber?token=` URLs (today's link is `/track/<access_token>`).
- Quote expiry checks, reminders, scheduled notifications.
- Payments: manual bKash/Nagad/bank proof confirmation (v1), hosted card/PayPal (v2).
- Reference and deliverable uploads, signed-URL downloads, revision counters.
- Admin kanban view and the customer status timeline.
