"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Trash2 } from "lucide-react";
import { api } from "@/components/store/api";
import { useToast } from "@/components/store/toast";

/** Name and contact mobile number. */
export function ProfileForm({ initialName, initialPhone }: { initialName: string; initialPhone: string }) {
  const router = useRouter();
  const toast = useToast();
  const startPhone = initialPhone.replace(/^\+91/, "");
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(startPhone);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const changed = name.trim() !== initialName || phone.trim() !== startPhone;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/account/profile", { method: "PATCH", json: { name, phone } });
      toast("Your details are saved.");
      router.refresh();
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      await api("/api/account/profile", { method: "DELETE" });
      toast("Your account has been deleted.");
      router.push("/");
      router.refresh();
    } catch (err) {
      toast((err as Error).message);
      setDeleting(false);
    }
  }

  return (
    <>
      <form className="profile-form" onSubmit={save}>
      <label>
        Your name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={100}
          autoComplete="name"
          suppressHydrationWarning
        />
      </label>
      <label>
        Mobile number
        <div className="phone-input">
          <span>+91</span>
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="98765 43210"
            pattern="(\+91|0)?[6-9][0-9 -]{9,11}"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            suppressHydrationWarning
          />
        </div>
        <small className="muted">Used for delivery updates and pre-filled at checkout.</small>
      </label>
      <button className="primary" disabled={busy || !changed} suppressHydrationWarning>
        {busy ? <Loader2 className="spin" size={15} /> : <Check size={15} />} Save details
      </button>
    </form>
      <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border, #e5e5e5)" }}>
        {!confirmDelete ? (
          <button
            type="button"
            className="ghost"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.45rem",
              whiteSpace: "nowrap",
              color: "var(--danger, #b91c1c)",
            }}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={15} /> Delete account
          </button>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <small className="muted">
              This permanently deletes your account, saved addresses, bag, and favourites. Past order records are kept for accounting.
            </small>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="primary"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                  whiteSpace: "nowrap",
                  background: "var(--danger, #b91c1c)",
                  borderColor: "var(--danger, #b91c1c)",
                }}
                disabled={deleting}
                onClick={deleteAccount}
              >
                {deleting ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />} Confirm delete
              </button>
              <button type="button" className="ghost" disabled={deleting} onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
