"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useApp } from "@/components/app-provider";
import { Button, EmptyState, Icon, PageHeading } from "@/components/ui";

const providers = [
  { id: "bkash" as const, label: "bKash", kind: "Mobile wallet", icon: "cash" },
  { id: "nagad" as const, label: "Nagad", kind: "Mobile wallet", icon: "cash" },
  { id: "bank" as const, label: "Bank account", kind: "Bank transfer", icon: "bank" },
];

export function PaymentMethodsPage() {
  const { user, store, addPaymentMethod, removePaymentMethod, setDefaultPaymentMethod } = useApp();
  const methods = store.paymentMethods.filter((item) => item.userId === user?.id);
  const [adding, setAdding] = useState(false);
  const [provider, setProvider] = useState<(typeof providers)[number]["id"]>("bkash");
  const [accountName, setAccountName] = useState(user?.name ?? "");
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const maskedAccount = `•••• ${account.replace(/\D/g, "").slice(-4)}`;
    const ok = await addPaymentMethod({ provider, accountName: accountName.trim(), maskedAccount });
    setBusy(false);
    if (ok) { setNotice("Payment method added. Verification can be completed when payouts are connected."); setAdding(false); setAccount(""); }
    else setNotice("Could not add this payment method. Please try again.");
  }
  return <div className="page-wrap narrow-wrap"><Link href="/wallet" className="back-link"><Icon name="chevron_left" size={17}/>Back to wallet</Link><PageHeading eyebrow="Your payout details" title="Payment methods" body="Choose where you’d like to receive earnings from completed tasks." action={<Button onClick={() => setAdding(true)}><Icon name="plus" size={16}/>Add a method</Button>} />
    {!user ? <div className="sign-in-panel"><span><Icon name="card" size={24}/></span><h2>Sign in to manage payment details</h2><p>Your payout details are stored with your account.</p><Link href="/login" className="button button--primary">Sign in</Link></div> : methods.length ? <div className="payment-method-list">{methods.map((method) => { const item = providers.find((candidate) => candidate.id === method.provider) ?? providers[0]; return <article className="payment-method-card" key={method.id}><span className={`payment-method-card__logo payment-method-card__logo--${method.provider}`}><Icon name={item.icon} size={23}/></span><span className="payment-method-card__info"><b>{item.label}{method.isDefault && <span className="default-tag">Default</span>}</b><small>{method.accountName} · {method.maskedAccount}</small><span className={method.isVerified ? "verified-text" : "pending-text"}><i/>{method.isVerified ? "Verified" : "Verification required before payout"}</span></span><button className="payment-method-more" aria-label="Remove payment method" onClick={() => { if (confirm(`Remove ${item.label} ${method.maskedAccount}?`)) void removePaymentMethod(method.id).then(() => setNotice("Payment method removed.")); }}><Icon name="trash" size={18}/></button>{!method.isDefault && <Button variant="secondary" className="set-default-button" onClick={() => void setDefaultPaymentMethod(method.id).then(() => setNotice("Default payout method updated."))}>Set as default</Button>}</article>; })}</div> : <div className="surface-card payment-empty"><EmptyState title="No payout method yet" body="Add a bKash, Nagad, or bank account to get ready for future payouts." illustration="wallet"/><Button onClick={() => setAdding(true)}><Icon name="plus" size={16}/>Add your first method</Button></div>}
    {notice && <div className="inline-success"><Icon name="check_circle" size={17}/>{notice}<button onClick={() => setNotice("")}>×</button></div>}
    <div className="payment-safety"><span><Icon name="lock" size={18}/></span><div><b>Your details are kept private</b><p>Account numbers are masked in the interface. Live payout verification will be added with the payment provider.</p></div></div>
    {adding && <div className="modal-backdrop" role="presentation" onClick={() => setAdding(false)}><div className="modal-card" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setAdding(false)} aria-label="Close">×</button><div className="eyebrow">Payout destination</div><h2>Add a payment method</h2><p>Choose the account you want to receive future task earnings.</p><form className="form-stack" onSubmit={submit}><label className="field"><span>Method</span><select value={provider} onChange={(event) => setProvider(event.target.value as typeof provider)}>{providers.map((item) => <option key={item.id} value={item.id}>{item.label} · {item.kind}</option>)}</select></label><label className="field"><span>Account holder name</span><input required value={accountName} onChange={(event) => setAccountName(event.target.value)} /></label><label className="field"><span>{provider === "bank" ? "Account number" : "Mobile number"}</span><input required inputMode="numeric" value={account} onChange={(event) => setAccount(event.target.value)} placeholder={provider === "bank" ? "Enter account number" : "01XXXXXXXXX"} /></label><Button disabled={busy || account.replace(/\D/g, "").length < 4}>{busy ? "Saving…" : "Add payment method"}<Icon name="arrow_right" size={16}/></Button></form></div></div>}
  </div>;
}

