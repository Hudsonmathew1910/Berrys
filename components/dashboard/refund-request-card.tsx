import Link from "next/link";
import { money } from "@/lib/catalog";
import { refundStatusLabels, type RefundRequest } from "@/lib/refunds";
import { ActionForm } from "@/components/dashboard/action-form";
import { BulkCheck } from "@/components/dashboard/bulk-bar";
import {
  decideRefundRequestAction,
  payRefundRequestAction,
  verifyRefundRequestAction,
} from "@/app/[dash]/actions";

const fmt = (d: Date | null) =>
  d ? d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "";

/**
 * One customer refund request with the next step for this person:
 * staff verify it (with a recommendation), admins approve or reject.
 */
export function RefundRequestCard({
  r,
  isAdmin,
  canVerify,
  orderHref,
  customer,
  bulkForm,
  payout,
}: {
  r: RefundRequest;
  isAdmin: boolean;
  canVerify: boolean;
  /** Shown on the Requests page (links to the order). */
  orderHref?: string;
  customer?: string;
  /** Adds a tick box (while open) for the page's bulk bar with this id. */
  bulkForm?: string;
  /** The refund sent for this request, once paid. */
  payout?: {
    amount: number;
    refundId: string;
    at: Date;
    state: "initiated" | "processed" | "failed";
    processedAt: Date | null;
  };
}) {
  const open = r.status === "requested" || r.status === "verified";
  return (
    <div className={`refund-card refund-${r.status}`}>
      <div className="refund-card-head">
        {open && bulkForm && (
          <BulkCheck form={bulkForm} value={r.id} label={`Select refund request for ${r.orderId}`} />
        )}
        <span className={`status-pill refund-pill refund-${r.status}`}>{refundStatusLabels[r.status]}</span>
        {orderHref && (
          <Link href={orderHref}>
            <b>{r.orderId}</b>
          </Link>
        )}
        {customer && <span className="muted">{customer}</span>}
        <small className="muted">{fmt(r.createdAt)}</small>
      </div>
      <ul className="refund-lines">
        {r.items.map((i) => (
          <li key={i.orderItemId}>
            <span>
              {i.name} · Size {i.size} × {i.quantity}
            </span>
            <span>{money(i.price * i.quantity)}</span>
          </li>
        ))}
        <li className="total">
          <span>Refund {r.wholeOrder ? "(whole order incl. shipping)" : ""}</span>
          <b>{money(r.amount)}</b>
        </li>
      </ul>
      <p className="refund-reason">
        <b>{r.reason}</b>
        {r.details && <span>“{r.details}”</span>}
      </p>
      {r.verifiedBy && (
        <p className="muted">
          Accepted by {r.verifiedBy} · {fmt(r.verifiedAt)}
          {r.staffNote && <> — {r.staffNote}</>}
        </p>
      )}
      {r.decidedBy && (
        <p className="muted">
          {r.status === "approved" ? "Approved" : "Rejected"} by {r.decidedBy} · {fmt(r.decidedAt)}
          {r.decisionNote && <> — {r.decisionNote}</>}
        </p>
      )}

      {open && isAdmin && (
        <ActionForm action={decideRefundRequestAction}>
          <input type="hidden" name="id" value={r.id} />
          <label>
            Note to the customer{" "}
            <small className="muted">(needed when rejecting; approving sends the money)</small>
            <input name="note" maxLength={500} />
          </label>
          <div className="button-row">
            <button className="primary" name="decision" value="approve">
              Approve & send {money(r.amount)}
            </button>
            <button className="outline danger-outline" name="decision" value="reject">
              Reject
            </button>
          </div>
        </ActionForm>
      )}
      {r.status === "requested" && !isAdmin && canVerify && (
        <ActionForm action={verifyRefundRequestAction}>
          <input type="hidden" name="id" value={r.id} />
          <label>
            Your decision
            <select name="recommend" defaultValue="approve">
              <option value="approve">Accept — the reason is valid</option>
              <option value="reject">Not valid — suggest rejecting</option>
            </select>
          </label>
          <label>
            Note for the admin
            <input name="note" maxLength={500} placeholder="e.g. Photo shows a torn seam" />
          </label>
          <button className="primary">Send to admin</button>
        </ActionForm>
      )}
      {r.status === "verified" && !isAdmin && (
        <p className="muted">Sent to an admin — they’ll approve and send the money, or reject it.</p>
      )}
      {r.status === "approved" &&
        (payout ? (
          <p className={"refund-paid" + (payout.state === "initiated" ? " initiated" : "")}>
            {payout.state === "processed"
              ? `Refund processed (${money(payout.amount)}) · sent to customer’s bank ${fmt(payout.processedAt ?? payout.at)}`
              : `Refund of ${money(payout.amount)} initiated ${fmt(payout.at)} — on its way (usually 5–7 working days)`}
            {payout.refundId && <> · {payout.refundId}</>}
          </p>
        ) : (
          <div className="refund-next">
            <p>
              <b>Approved, but {money(r.amount)} hasn’t been sent yet.</b>
              {r.payoutError && <> {r.payoutError}</>}
            </p>
            {isAdmin && (
              <ActionForm
                action={payRefundRequestAction}
                confirm={`Send ${money(r.amount)} back to the customer now?`}
                inline
              >
                <input type="hidden" name="id" value={r.id} />
                <button className="primary">Send refund now</button>
              </ActionForm>
            )}
          </div>
        ))}
    </div>
  );
}
