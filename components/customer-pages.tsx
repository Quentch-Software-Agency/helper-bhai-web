"use client";

import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/app-provider";
import { Button, CategoryIcon, EmptyState, Icon, PageHeading, StatusPill, TaskCard } from "@/components/ui";
import { LottieIllustration } from "@/components/lottie-illustration";
import { displayTaskTitle } from "@/lib/mock-data";
import { t } from "@/lib/i18n";
import type { Task } from "@/lib/domain";

const districts = ["All areas", "Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna"];
const roleCopy = { seeker: "I need help", helper: "I want to work", both: "Both" };

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-BD", { day: "numeric", month: "short" }).format(new Date(value));
}

export function HomePage() {
  const { store, user } = useApp();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [district, setDistrict] = useState("All areas");
  const [showCategories, setShowCategories] = useState(false);
  const copy = (key: Parameters<typeof t>[1]) => t(store.locale, key);
  const activeCategories = store.categories.filter((category) => category.active);
  const featuredCategories = activeCategories.slice(0, 6);
  const selectedCategory = activeCategories.find((category) => category.id === categoryId);
  const tasks = useMemo(() => store.tasks.filter((task) => {
    if (!task.isActive || task.status !== "open") return false;
    if (categoryId !== "all" && task.categoryId !== categoryId) return false;
    if (district !== "All areas" && task.district !== district) return false;
    const haystack = `${task.title} ${task.titleBn} ${task.description} ${task.area} ${task.district}`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  }), [categoryId, district, search, store.tasks]);
  const chooseCategory = (id: string) => {
    setCategoryId(categoryId === id ? "all" : id);
    setShowCategories(false);
    window.setTimeout(() => document.getElementById("task-feed")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };
  return <div className="page-wrap home-page">
    <section className="home-hero rise-in">
      <div className="home-hero__copy"><div className="hero-kicker"><span className="hero-kicker__dot" />{user ? `${copy("hello")}, ${user.name.split(" ")[0]}` : "HelperBhai marketplace"}</div><h1>{copy("homeHeadline")}</h1><p>{copy("homeSub")}</p>
        <label className="hero-search"><Icon name="search" size={20} /><input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") document.getElementById("task-feed")?.scrollIntoView({ behavior: "smooth" }); }} placeholder={copy("search")} /><span className="hero-search__shortcut">⌕</span></label>
        <div className="hero-actions"><Link href="/post" className="button button--primary">Post a task <Icon name="arrow_right" size={16} /></Link><a className="button button--light" href="#task-feed">Explore open tasks <Icon name="arrow_right" size={16} /></a></div>
        <div className="hero-trust"><span><Icon name="badge_check" size={16} />Trusted local helpers</span><span><Icon name="lock" size={15} />Protected payments</span></div>
      </div>
      <div className="home-hero__visual"><div className="hero-orbit hero-orbit--one" /><div className="hero-orbit hero-orbit--two" /><div className="hero-illustration"><LottieIllustration name="nearby" /></div><div className="hero-float-card"><span className="hero-float-card__badge"><Icon name="check_circle" size={18} /></span><span><b>Local. Helpful. Trusted.</b><small>Good people are right around the corner.</small></span></div><div className="hero-sparkle hero-sparkle--one">✦</div><div className="hero-sparkle hero-sparkle--two">✦</div></div>
    </section>
    <section className="section-block category-section">
      <div className="section-heading"><div><div className="eyebrow">Find your kind of help</div><h2>{copy("categories")}</h2></div><button className="subtle-link category-all-trigger" onClick={() => setShowCategories(true)}>All categories <Icon name="arrow_right" size={16} /></button></div>
      <div className="category-rail"><button className={`category-rail__item${categoryId === "all" ? " selected" : ""}`} onClick={() => chooseCategory("all")}><span className="category-rail__icon"><Icon name="grid" size={22} /></span><b>All work</b></button>{featuredCategories.map((category) => <button key={category.id} className={`category-rail__item${categoryId === category.id ? " selected" : ""}`} style={{ "--cat-color": category.color } as CSSProperties} onClick={() => chooseCategory(category.id)}><span className="category-rail__icon"><CategoryIcon name={category.icon} size={23} color="var(--cat-color)" /></span><b>{store.locale === "bn" ? category.nameBn : category.nameEn}</b></button>)}</div>
    </section>
    <section id="task-feed" className="section-block task-feed">
      <div className="section-heading"><div><div className="eyebrow">Small jobs, real people</div><h2>{copy("openTasks")}</h2><p className="section-subtitle">Choose a task, compare offers, and agree on the details.</p></div><div className="feed-controls"><label className="select-wrap"><Icon name="map" size={16} /><select value={district} onChange={(event) => setDistrict(event.target.value)}>{districts.map((item) => <option key={item}>{item === "All areas" ? copy("allAreas") : item}</option>)}</select><Icon name="chevron_down" size={15} /></label></div></div>
      {(selectedCategory || search) && <div className="active-filter-row">{selectedCategory && <button className="active-filter" onClick={() => setCategoryId("all")}>{store.locale === "bn" ? selectedCategory.nameBn : selectedCategory.nameEn} ×</button>}{search && <button className="active-filter" onClick={() => setSearch("")}>Search: {search} ×</button>}</div>}
      {tasks.length ? <div className="task-grid">{tasks.map((task, index) => <div className="rise-in" style={{ "--stagger": index } as CSSProperties} key={task.id}><TaskCard task={task} category={store.categories.find((item) => item.id === task.categoryId)} /></div>)}</div> : <EmptyState title={copy("noTasks")} body="Try another category or district to see more local work." illustration="searching" />}
    </section>
    <section className="how-section"><div><div className="eyebrow">A better way to get things done</div><h2>Good help, made simple.</h2></div><div className="how-steps"><article><span>01</span><b>Post what you need</b><p>Share the task, location, and budget.</p></article><article><span>02</span><b>Compare local offers</b><p>Choose the helper and offer that fit.</p></article><article><span>03</span><b>Get it done with confidence</b><p>Wallet payments stay protected until completion.</p></article></div><div className="home-bottom-cta"><Link href="/post" className="button button--primary">Post a task <Icon name="arrow_right" size={16} /></Link><a href="#task-feed" className="subtle-link">Browse available work <Icon name="arrow_right" size={16} /></a></div></section>
    {showCategories && <div className="category-dialog-backdrop" role="presentation" onClick={() => setShowCategories(false)}><section className="category-dialog" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title" onKeyDown={(event) => { if (event.key === "Escape") setShowCategories(false); }} onClick={(event) => event.stopPropagation()}><div className="category-dialog__heading"><div><div className="eyebrow">Browse the marketplace</div><h2 id="category-dialog-title">All categories</h2></div><button className="icon-button" aria-label="Close categories" onClick={() => setShowCategories(false)}>×</button></div><div className="category-dialog__grid"><button className="category-dialog__item" onClick={() => chooseCategory("all")}><Icon name="grid" size={22} />All work</button>{activeCategories.map((category) => <button key={category.id} className="category-dialog__item" onClick={() => chooseCategory(category.id)}><CategoryIcon name={category.icon} size={22} color={category.color} />{store.locale === "bn" ? category.nameBn : category.nameEn}</button>)}</div></section></div>}
  </div>;
}

export function TaskDetailPage({ taskId }: { taskId: string }) {
  const { store, user, placeBid, updateBid, withdrawBid, startWork, reviewTask, acceptBid, markWorkDone, releaseEscrow, cancelTask } = useApp();
  const task = store.tasks.find((item) => item.id === taskId);
  const category = task && store.categories.find((item) => item.id === task.categoryId);
  const bids = store.bids.filter((item) => item.taskId === taskId && item.status !== "withdrawn");
  const ownBid = bids.find((item) => item.helperId === user?.id);
  const [showBid, setShowBid] = useState(false);
  const [amount, setAmount] = useState(task?.budget ? String(task.budget - 100) : "");
  const [hours, setHours] = useState("8");
  const [message, setMessage] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const isOwner = Boolean(user && task?.posterId === user.id);
  const isHelper = Boolean(user && task?.helperId === user.id);
  if (!task || !category) return <div className="page-wrap"><EmptyState title="Task not found" body="This task may have been removed or is no longer available." /><Link href="/" className="button button--primary">Back to tasks</Link></div>;
  async function onBid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const ok = ownBid ? await updateBid(ownBid.id, Number(amount), Number(hours), message) : await placeBid(taskId, Number(amount), Number(hours), message);
    setBusy(false);
    if (ok) { setShowBid(false); setNotice("Your offer is on its way to the task owner."); }
    else setNotice("Could not send your bid. Check your account and try again.");
  }
  async function action(run: () => Promise<boolean>, success: string) {
    setBusy(true); const ok = await run(); setBusy(false); setNotice(ok ? success : "This action could not be completed.");
  }
  return <div className="page-wrap detail-page">
    <Link className="back-link" href="/"><Icon name="chevron_left" size={17} />Back to tasks</Link>
    <div className="detail-layout">
      <div className="detail-main">
        <div className="detail-card rise-in"><div className="detail-card__meta"><span className="category-tag"><span style={{ background: category.color }} />{store.locale === "bn" ? category.nameBn : category.nameEn}</span><StatusPill status={task.status} /><span className="posted-date">Posted {dateLabel(task.createdAt)}</span></div><h1>{displayTaskTitle(task, store.locale)}</h1><div className="detail-facts"><span><Icon name="map" size={17} />{task.showArea && task.area ? `${task.area}, ` : ""}{task.district}</span><span><Icon name="clock" size={17} />Flexible timing</span><span><Icon name={task.paymentType === "wallet" ? "wallet" : "cash"} size={17} />{task.paymentType === "wallet" ? "Escrow protected" : "Cash payment"}</span></div><div className="detail-divider" /><h3>{t(store.locale, "description")}</h3><p className="detail-description">{store.locale === "bn" ? task.descriptionBn : task.description}</p><div className="poster-row"><span className="avatar">{task.posterName.slice(0, 1)}</span><span><small>Posted by</small><b>{task.posterName}</b></span><span className="poster-trust"><Icon name="badge_check" size={17} />Verified member</span></div></div>
        <div className="detail-card bids-card rise-in"><div className="section-heading section-heading--compact"><div><div className="eyebrow">Find the right fit</div><h2>{isOwner ? `${task.bidsCount} offers for this task` : ownBid ? "Your offer" : "Offers are private"}</h2></div>{isOwner && bids.some((bid) => bid.status === "pending") && <span className="pending-count">{bids.filter((bid) => bid.status === "pending").length} waiting</span>}</div>
          {isOwner && bids.length ? <div className="bid-list">{bids.map((bid) => <article className="bid-row" key={bid.id}><span className="avatar avatar--helper">{bid.helperName.slice(0, 1)}</span><div className="bid-row__person"><b>{bid.helperName}</b><span><Icon name="star" size={14} />{bid.rating.toFixed(1)} · {bid.jobsDone} jobs</span><p>{bid.message}</p></div><div className="bid-row__offer"><strong>৳{bid.amount.toLocaleString()}</strong><small>{bid.deliveryHours} hours</small>{bid.status !== "pending" && <span className={`mini-status mini-status--${bid.status}`}>{bid.status}</span>}</div>{bid.status === "pending" && task.status === "open" && <Button className="bid-accept" onClick={() => void action(() => acceptBid(bid.id), "You hired this helper. The task is now assigned.")}>{t(store.locale, "acceptBid")}</Button>}</article>)}</div>
          : !isOwner && ownBid ? <div className="bid-list"><article className="bid-row"><span className="avatar avatar--helper">{ownBid.helperName.slice(0, 1)}</span><div className="bid-row__person"><b>Your offer</b><span><Icon name="star" size={14} />{ownBid.rating.toFixed(1)} · {ownBid.jobsDone} jobs</span><p>{ownBid.message}</p></div><div className="bid-row__offer"><strong>৳{ownBid.amount.toLocaleString()}</strong><small>{ownBid.deliveryHours} hours</small>{ownBid.status !== "pending" && <span className={`mini-status mini-status--${ownBid.status}`}>{ownBid.status}</span>}</div></article></div>
          : isOwner ? <EmptyState title={t(store.locale, "noBids")} body="Offers will appear here once local helpers respond." illustration="searching" />
          : <div className="private-bids-note"><Icon name="lock" size={19} /><span><b>Offers are private</b><small>{task.bidsCount ? `${task.bidsCount} offer${task.bidsCount === 1 ? "" : "s"} received. Only the task owner can see who bid.` : "Only the task owner can see who bids on this task."}</small></span></div>}
        </div>
        {notice && <div className="inline-success"><Icon name="check_circle" size={18} />{notice}<button onClick={() => setNotice("")}>×</button></div>}
      </div>
      <aside className="detail-aside"><div className="price-card"><div className="eyebrow">Task budget</div><div className="detail-price">৳{task.budget.toLocaleString()}</div><p>Helpers can share their own offer. You choose who feels right.</p><div className="price-line"><span><Icon name="map" size={15} />Location</span><b>{task.district}</b></div><div className="price-line"><span><Icon name="bid" size={15} />Offers</span><b>{task.bidsCount}</b></div>
          {isOwner && task.status === "open" && <Button className="full-width" onClick={() => void cancelTask(task.id).then(() => setNotice("This task has been cancelled."))}>{t(store.locale, "cancel")}</Button>}
          {!isOwner && task.status === "open" && (user ? ownBid ? <div className="already-bid"><Icon name="check_circle" size={18} /><span><b>Offer sent · ৳{ownBid.amount.toLocaleString()}</b><small>{ownBid.status === "pending" ? "You can edit or withdraw this offer." : ownBid.status}</small></span>{ownBid.status === "pending" && <><Button onClick={() => { setAmount(String(ownBid.amount)); setHours(String(ownBid.deliveryHours)); setMessage(ownBid.message); setShowBid(true); }}>Edit</Button><Button variant="ghost" onClick={() => void withdrawBid(ownBid.id)}>Withdraw</Button></>}</div> : <Button className="full-width" onClick={() => setShowBid(true)}>{t(store.locale, "bid")} <Icon name="arrow_right" size={17} /></Button> : <Link className="button button--primary full-width" href="/login">{t(store.locale, "signInNeeded")}</Link>)}
          {isHelper && task.status === "assigned" && <Button className="full-width" disabled={busy} onClick={() => void action(() => startWork(task.id), "Work started.")}>Start work</Button>}
          {isHelper && task.status === "in_progress" && !task.workDone && <Button className="full-width" disabled={busy} onClick={() => void action(() => markWorkDone(task.id), "Marked complete. The task owner can now release payment.")}>{t(store.locale, "workDone")}</Button>}
          {isOwner && task.status === "in_progress" && task.workDone && <Button className="full-width" disabled={busy} onClick={() => void action(() => releaseEscrow(task.id), "Payment released and task completed.")}>{t(store.locale, "release")}</Button>}
          {task.status === "completed" && ((isOwner && !task.posterReviewed) || (isHelper && !task.helperReviewed)) && <div><label className="field"><span>Rating · {reviewRating}/5</span><input type="range" min="1" max="5" value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}/></label><Button className="full-width" onClick={() => void reviewTask(task.id, reviewRating, "")}>Submit review</Button></div>}
          {task.status === "assigned" && <p className="escrow-note"><Icon name="lock" size={16} />Payment stays protected until you release it.</p>}
        </div><div className="help-card"><span className="help-card__icon"><Icon name="support" size={18} /></span><div><b>Need a hand?</b><small>Our team is here to help you get started.</small></div><Icon name="arrow_right" size={15} /></div></aside>
    </div>
    {showBid && <div className="modal-backdrop" role="presentation" onClick={() => setShowBid(false)}><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="bid-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setShowBid(false)}>×</button><div className="eyebrow">Make it a good fit</div><h2 id="bid-title">Send your offer</h2><p>Share a fair price and when you can complete the work.</p><form className="form-stack" onSubmit={onBid}><label className="field"><span>Your offer · ৳</span><input type="number" min="1" required value={amount} onChange={(event) => setAmount(event.target.value)} /></label><label className="field"><span>Delivery time in hours</span><input type="number" min="1" max="720" required value={hours} onChange={(event) => setHours(event.target.value)} /></label><label className="field"><span>Note to the task owner</span><textarea rows={3} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="A little about how you’ll help" /></label><Button disabled={busy}>{busy ? "Sending…" : "Send offer"}<Icon name="arrow_right" size={16} /></Button></form></div></div>}
  </div>;
}

export function PostTaskPage() {
  const router = useRouter();
  const { store, user, postTask } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState(store.categories[0]?.id ?? "ac_repair");
  const [budget, setBudget] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [area, setArea] = useState("");
  const [paymentType, setPaymentType] = useState<Task["paymentType"]>("wallet");
  const [showArea, setShowArea] = useState(true);
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    if (user.role === "helper") { setError("Switch your account type to Both or I need help before posting."); return; }
    setBusy(true); setError("");
    const photoUrls = await Promise.all(photos.map((file) => new Promise<string>((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.readAsDataURL(file); })));
    const result = await postTask({ title: title.trim(), titleBn: title.trim(), description: description.trim(), descriptionBn: description.trim(), categoryId, budget: Number(budget), paymentType, district, area: area.trim(), showArea, photos: photoUrls });
    setBusy(false);
    if (!result) { setError("Could not post this task. Please try again."); return; }
    router.push(`/tasks/${result.id}`);
  }
  if (!user) return <div className="page-wrap narrow-wrap"><PageHeading eyebrow="Share what you need" title={t(store.locale, "postTask")} body="Tell the community what you need help with and compare offers." /><div className="sign-in-panel"><span><Icon name="lock" size={23} /></span><h2>{t(store.locale, "signInNeeded")}</h2><p>Sign in before posting a task. Your details stay private until you choose a helper.</p><Link href="/login" className="button button--primary">{t(store.locale, "signIn")} <Icon name="arrow_right" size={16} /></Link></div></div>;
  if (store.settings.maintenance_mode) return <div className="page-wrap narrow-wrap"><PageHeading title={t(store.locale, "postTask")} body="We’re making a few improvements. Please try posting again soon."/><div className="sign-in-panel"><span><Icon name="settings" size={23}/></span><h2>Marketplace maintenance</h2><p>Task posting is paused for a short while.</p><Link className="button button--secondary" href="/">Browse available tasks</Link></div></div>;
  return <div className="page-wrap narrow-wrap"><PageHeading eyebrow="Good work starts with a clear ask" title={t(store.locale, "postTask")} body="A few details help the right people send you a useful offer." /><form className="post-form surface-card rise-in" onSubmit={submit}>
    <div className="form-section"><div className="form-section__number">01</div><div className="form-section__body"><h2>Describe the task</h2><p>Clear details make better offers.</p><label className="field"><span>{t(store.locale, "title")}</span><input required maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t(store.locale, "titleHint")} /></label><label className="field"><span>{t(store.locale, "description")}</span><textarea required minLength={12} rows={5} maxLength={1500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Add the details a helper should know…" /><small className="field-help">Include what needs doing, any important details, and when you need it.</small></label></div></div>
    <div className="form-section"><div className="form-section__number">02</div><div className="form-section__body"><h2>Task photos</h2><label className="field"><span>Add up to five photos</span><input type="file" accept="image/*" multiple onChange={(event) => setPhotos(Array.from(event.target.files ?? []).slice(0, 5))} /></label><small className="field-help">{photos.length}/5 selected</small></div></div>
    <div className="form-section"><div className="form-section__number">03</div><div className="form-section__body"><h2>Choose a category</h2><p>We’ll show this task to the right helpers.</p><div className="category-picker">{store.categories.filter((item) => item.active).map((category) => <button key={category.id} type="button" className={categoryId === category.id ? "category-pick selected" : "category-pick"} onClick={() => setCategoryId(category.id)}><CategoryIcon name={category.icon} size={20} color="var(--brand)" /><span>{store.locale === "bn" ? category.nameBn : category.nameEn}</span></button>)}</div></div></div>
    <div className="form-section"><div className="form-section__number">03</div><div className="form-section__body"><h2>Set the budget and place</h2><p>Keep the exact area private if you prefer.</p><div className="form-two-col"><label className="field"><span>Budget · ৳</span><input required type="number" min="100" value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="e.g. 2000" /></label><label className="field"><span>{t(store.locale, "district")}</span><select value={district} onChange={(event) => setDistrict(event.target.value)}>{districts.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label></div><label className="field"><span>{t(store.locale, "area")}</span><input value={area} onChange={(event) => setArea(event.target.value)} placeholder="e.g. Dhanmondi" /></label><label className="check-row"><input type="checkbox" checked={showArea} onChange={(event) => setShowArea(event.target.checked)} /><span><b>Show my area to helpers</b><small>They’ll see it after the task is posted.</small></span></label></div></div>
    <div className="form-section"><div className="form-section__number">04</div><div className="form-section__body"><h2>How would you like to pay?</h2><p>You can choose a helper before any payment happens.</p><div className="payment-options"><button type="button" className={paymentType === "wallet" ? "payment-option selected" : "payment-option"} onClick={() => setPaymentType("wallet")}><span className="payment-option__icon"><Icon name="wallet" size={21} /></span><span><b>{t(store.locale, "walletProtected")}</b><small>Funds are held safely until the job is done.</small></span>{paymentType === "wallet" && <Icon name="check_circle" size={18} />}</button>{store.settings.cash_payments_enabled && <button type="button" className={paymentType === "cash" ? "payment-option selected" : "payment-option"} onClick={() => setPaymentType("cash")}><span className="payment-option__icon"><Icon name="cash" size={21} /></span><span><b>{t(store.locale, "cash")}</b><small>Pay your helper directly after the work.</small></span>{paymentType === "cash" && <Icon name="check_circle" size={18} />}</button>}</div></div></div>
    {error && <div className="form-error"><Icon name="alert_octagon" size={17} />{error}</div>}<div className="post-submit"><span><Icon name="lock" size={15} />Your task is visible to the HelperBhai community.</span><Button disabled={busy || !title || Number(budget) < 100}>{busy ? "Posting…" : t(store.locale, "postTask")}<Icon name="arrow_right" size={17} /></Button></div>
  </form></div>;
}

export function MyTasksPage() {
  const { store, user } = useApp();
  const [tab, setTab] = useState<"posted" | "working" | "bids">("posted");
  const copy = (key: Parameters<typeof t>[1]) => t(store.locale, key);
  if (!user) return <div className="page-wrap"><PageHeading title={copy("myTasks")} body="Your posted work, offers, and active jobs in one place." /><div className="sign-in-panel"><span><Icon name="orders" size={23} /></span><h2>{copy("signInNeeded")}</h2><p>Sign in to see your task activity.</p><Link href="/login" className="button button--primary">{copy("signIn")}</Link></div></div>;
  const posted = store.tasks.filter((task) => task.posterId === user.id);
  const working = store.tasks.filter((task) => task.helperId === user.id);
  const bids = store.bids.filter((bid) => bid.helperId === user.id).map((bid) => ({ bid, task: store.tasks.find((task) => task.id === bid.taskId) })).filter((item): item is { bid: (typeof store.bids)[number]; task: Task } => Boolean(item.task));
  const list = tab === "posted" ? posted : tab === "working" ? working : bids.map((item) => item.task);
  return <div className="page-wrap"><PageHeading eyebrow={`Good to see you, ${user.name.split(" ")[0]}`} title={copy("myTasks")} body="Keep track of the jobs you post, offers you send, and work you take on." action={<Link className="button button--primary" href="/post"><Icon name="plus" size={17} />{copy("postTask")}</Link>} />
    <div className="tabs task-tabs">{([{ id: "posted", label: "Posted by me", icon: "file_text", count: posted.length }, { id: "working", label: "My active work", icon: "helper", count: working.length }, { id: "bids", label: "My offers", icon: "bid", count: bids.length }] as const).map((item) => <button key={item.id} className={tab === item.id ? "tab active" : "tab"} onClick={() => setTab(item.id)}><Icon name={item.icon} size={17} />{item.label}<span>{item.count}</span></button>)}</div>
    {list.length ? <div className="task-grid task-grid--manage">{list.map((task, index) => <div className="managed-task rise-in" key={`${task.id}-${index}`}><TaskCard task={task} category={store.categories.find((item) => item.id === task.categoryId)} showStatus /><div className="managed-task__meta"><span>Updated {dateLabel(task.createdAt)}</span><Link href={`/tasks/${task.id}`}>Open details <Icon name="arrow_right" size={14} /></Link></div>{tab === "bids" && <div className="my-offer-line">My offer: <b>৳{bids.find((item) => item.task.id === task.id)?.bid.amount.toLocaleString()}</b></div>}</div>)}</div> : <EmptyState title={copy("noTasks")} body={tab === "posted" ? "Post a task and the right helper can find you." : tab === "working" ? "When you accept a task, it will show up here." : "Send an offer on a task to track it here."} illustration="searching" />}
  </div>;
}

export function WalletPage() {
  const { store, user, walletBalance, walletAction, backendMode } = useApp();
  const [modal, setModal] = useState<"top_up" | "withdrawal" | null>(null);
  const [amount, setAmount] = useState("1000");
  const [note, setNote] = useState("");
  const held = user ? Math.abs(store.transactions.filter((item) => item.userId === user.id && item.status === "held").reduce((sum, item) => sum + Math.min(0, item.amount), 0)) : 0;
  const transactions = store.transactions.filter((item) => item.userId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (backendMode === "supabase") { setNote("Wallet payments will be available after a payment gateway is connected."); setModal(null); return; }
    const ok = await walletAction(modal === "withdrawal" ? "withdrawal" : "top_up", Number(amount), modal === "withdrawal" ? "Withdrawal request · bKash" : "Wallet top-up · bKash");
    setNote(ok ? modal === "withdrawal" ? "Your withdrawal request has been added." : "Your demo wallet has been topped up." : "Check the amount and try again.");
    setModal(null);
  }
  return <div className="page-wrap wallet-page"><PageHeading eyebrow="A safer way to pay" title={t(store.locale, "wallet")} body="Keep funds ready for the work you want done, or see what you’ve earned." />
    {!user ? <div className="sign-in-panel"><span><Icon name="wallet" size={24} /></span><h2>{t(store.locale, "signInNeeded")}</h2><p>Sign in to see your wallet balance and activity.</p><Link className="button button--primary" href="/login">{t(store.locale, "signIn")}</Link></div> : <>
      <div className="wallet-overview"><div className="balance-card"><div className="balance-card__top"><span className="balance-card__brand"><Image src="/brand-logo.svg" width={36} height={36} alt="" aria-hidden className="brand-symbol-image"/> HelperBhai wallet</span><span className="balance-card__chip">Protected balance</span></div><div className="balance-card__label">{t(store.locale, "walletBalance")}</div><div className="balance-amount">৳{walletBalance().toLocaleString()}</div><div className="balance-card__bottom"><span>Available to use</span><span>•••• {user.phone.slice(-4)}</span></div><div className="balance-card__rings" /></div>
        <div className="wallet-side-card"><div className="wallet-side-card__top"><span className="escrow-icon"><Icon name="lock" size={21} /></span><span className="escrow-tag">SAFE & SECURE</span></div><div><div className="eyebrow">{t(store.locale, "escrow")}</div><strong>৳{held.toLocaleString()}</strong><p>Funds set aside for active tasks are held until the work is finished.</p></div><div className="wallet-progress"><span style={{ width: held ? "64%" : "12%" }} /></div><Link href="/my-tasks" className="subtle-link">View active tasks <Icon name="arrow_right" size={15} /></Link></div>
      </div>
      <div className="wallet-actions"><button className="wallet-action" onClick={() => { setModal("top_up"); setAmount("1000"); }}><span className="wallet-action__icon"><Icon name="plus" size={20} /></span><span><b>{t(store.locale, "topUp")}</b><small>Add funds to your wallet</small></span><Icon name="arrow_right" size={16} /></button><button className="wallet-action" onClick={() => { setModal("withdrawal"); setAmount("500"); }}><span className="wallet-action__icon wallet-action__icon--gold"><Icon name="download" size={20} /></span><span><b>{t(store.locale, "withdraw")}</b><small>Send earnings to your account</small></span><Icon name="arrow_right" size={16} /></button><Link href="/payment-methods" className="wallet-action"><span className="wallet-action__icon wallet-action__icon--navy"><Icon name="card" size={20} /></span><span><b>Payment methods</b><small>Manage your payout details</small></span><Icon name="arrow_right" size={16} /></Link></div>
      {note && <div className="inline-success"><Icon name="info" size={18} />{note}<button onClick={() => setNote("")}>×</button></div>}
      <section className="wallet-activity surface-card"><div className="section-heading"><div><div className="eyebrow">Clear and simple</div><h2>{t(store.locale, "activity")}</h2></div><button className="filter-button"><Icon name="filter" size={16} />All activity</button></div>{transactions.length ? <div className="transaction-list">{transactions.map((item) => <div className="transaction-row" key={item.id}><span className={`transaction-icon transaction-icon--${item.type}`}><Icon name={item.type === "top_up" ? "plus" : item.type === "withdrawal" ? "download" : item.type === "escrow_hold" ? "lock" : "hand_coins"} size={18} /></span><span className="transaction-copy"><b>{item.description}</b><small>{dateLabel(item.createdAt)} · {item.status === "held" ? "Held safely" : item.status}</small></span><strong className={item.amount < 0 ? "negative" : "positive"}>{item.amount > 0 ? "+" : ""}৳{Math.abs(item.amount).toLocaleString()}</strong></div>)}</div> : <EmptyState title="No wallet activity yet" body="Your payments and withdrawals will show up here." illustration="wallet" />}</section>
    </>}
    {modal && <div className="modal-backdrop" role="presentation" onClick={() => setModal(null)}><div className="modal-card" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setModal(null)} aria-label="Close">×</button><div className="eyebrow">Demo wallet</div><h2>{modal === "top_up" ? "Add money" : "Request a withdrawal"}</h2><p>{backendMode === "supabase" ? "A live payment provider has not been connected yet." : "This is a demo action. No real money will move."}</p><form className="form-stack" onSubmit={submit}><label className="field"><span>Amount · ৳</span><input type="number" min="100" max="50000" required value={amount} onChange={(event) => setAmount(event.target.value)} /></label>{modal === "top_up" && <div className="payment-method-pill"><Icon name="cash" size={18} />bKash <span>•••• 0198</span><Icon name="check_circle" size={16} /></div>}<Button>{modal === "top_up" ? "Continue top-up" : "Request withdrawal"}<Icon name="arrow_right" size={16} /></Button></form></div></div>}
  </div>;
}

export function NotificationsPage() {
  const { store, user, unreadCount, markNotificationRead } = useApp();
  const items = store.notifications.filter((item) => item.userId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return <div className="page-wrap narrow-wrap"><PageHeading eyebrow="Never miss an update" title={t(store.locale, "notifications")} body="Bids, payments, and task updates, all in one place." action={user && unreadCount > 0 ? <Button variant="secondary" onClick={() => void Promise.all(items.filter((item) => !item.read).map((item) => markNotificationRead(item.id)))}><Icon name="check_circle" size={16} />{t(store.locale, "markRead")}</Button> : undefined} />
    {!user ? <div className="sign-in-panel"><span><Icon name="bell" size={24} /></span><h2>{t(store.locale, "signInNeeded")}</h2><p>Sign in to see your notifications.</p><Link href="/login" className="button button--primary">{t(store.locale, "signIn")}</Link></div> : items.length ? <div className="notification-list">{items.map((item, index) => <button key={item.id} className={`notification-card rise-in${item.read ? " read" : " unread"}`} style={{ "--stagger": index } as CSSProperties} onClick={() => void markNotificationRead(item.id)}><span className={`notification-type notification-type--${item.type}`}><Icon name={item.type === "bid" ? "bid" : item.type === "payment" ? "wallet" : item.type === "task" ? "orders" : "bell"} size={19} /></span><span className="notification-copy"><b>{item.title}</b><span>{item.body}</span><small>{dateLabel(item.createdAt)}</small></span>{!item.read && <i />}</button>)}</div> : <EmptyState title={t(store.locale, "noNotifications")} body="We’ll let you know when there’s something new." illustration="empty_box" />}
  </div>;
}

export function ProfilePage() {
  const { store, user, isAdmin, signOut, switchRole, updateProfile, toggleTheme, setLocale } = useApp();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [district, setDistrict] = useState(user?.district ?? "Dhaka");
  const [notice, setNotice] = useState("");
  if (!user) return <div className="page-wrap profile-page"><PageHeading eyebrow="Your HelperBhai space" title={t(store.locale, "profileSettings")} body="Sign in to manage your profile, tasks, and wallet." /><div className="sign-in-panel"><span><Icon name="user" size={24} /></span><h2>Welcome to HelperBhai</h2><p>Create an account or sign in to keep your work in one place.</p><div className="inline-actions"><Link href="/login" className="button button--primary">{t(store.locale, "signIn")}</Link><Link href="/signup" className="button button--secondary">{t(store.locale, "signUp")}</Link></div></div></div>;
  return <div className="page-wrap profile-page"><PageHeading eyebrow={`Your account · ${user.username}`} title={t(store.locale, "profileSettings")} body="Keep your profile up to date and choose how you’d like to use the marketplace." />
    <div className="profile-layout"><section className="profile-card surface-card"><div className="profile-hero"><span className="avatar avatar--large">{user.name.slice(0, 1)}</span><div><div className="profile-verified"><Icon name="badge_check" size={15} />Verified member</div><h2>{user.name}</h2><p>Member since {new Intl.DateTimeFormat("en-BD", { month: "long", year: "numeric" }).format(new Date(user.joinedAt))}</p></div><button className="icon-button" onClick={() => { setName(user.name); setDistrict(user.district); setEditing(!editing); }} aria-label="Edit profile"><Icon name="edit" size={18} /></button></div>
      <div className="profile-stats"><div><b>{user.jobsDone}</b><span>Jobs done</span></div><div><b><Icon name="star" size={16} />{user.rating.toFixed(1)}</b><span>Community rating</span></div><div><b>{user.district}</b><span>Home district</span></div></div>
      {editing && <form className="profile-edit form-stack" onSubmit={(event) => { event.preventDefault(); void updateProfile({ name, district }).then(() => { setEditing(false); setNotice("Your profile has been updated."); }); }}><label className="field"><span>Full name</span><input required value={name} onChange={(event) => setName(event.target.value)} /></label><label className="field"><span>District</span><select value={district} onChange={(event) => setDistrict(event.target.value)}>{districts.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label><div className="inline-actions"><Button type="submit">{t(store.locale, "save")}</Button><Button variant="ghost" type="button" onClick={() => setEditing(false)}>{t(store.locale, "cancel")}</Button></div></form>}
      {notice && <div className="inline-success"><Icon name="check_circle" size={17} />{notice}<button onClick={() => setNotice("")}>×</button></div>}
    </section><section className="profile-side">
      <div className="surface-card settings-card"><div className="section-heading section-heading--compact"><div><div className="eyebrow">Marketplace</div><h2>{t(store.locale, "role")}</h2></div><span className="role-current">{roleCopy[user.role]}</span></div><p>Switch any time. Your tasks and offers stay with your account.</p><div className="role-switcher">{(["seeker", "helper", "both"] as const).map((role) => <button key={role} className={user.role === role ? "role-switch selected" : "role-switch"} onClick={() => switchRole(role)}><Icon name={role === "seeker" ? "home" : role === "helper" ? "helper" : "hand_coins"} size={17} />{roleCopy[role]}{user.role === role && <Icon name="check_circle" size={16} />}</button>)}</div></div>
      <div className="surface-card settings-card"><div className="eyebrow">Preferences</div><h2>Make it feel like yours</h2><button className="setting-row" onClick={toggleTheme}><span><Icon name="moon" size={18} /><b>Dark mode</b></span><span className={`switch${store.theme === "dark" ? " on" : ""}`}><i /></span></button><button className="setting-row" onClick={() => setLocale(store.locale === "bn" ? "en" : "bn")}><span><Icon name="globe" size={18} /><b>Language</b></span><span className="setting-value">{store.locale === "bn" ? "বাংলা" : "English"}<Icon name="chevron_right" size={15} /></span></button><Link className="setting-row" href="/payment-methods"><span><Icon name="card" size={18} /><b>Payment methods</b></span><Icon name="chevron_right" size={16} /></Link>{isAdmin && <Link className="setting-row" href="/admin"><span><Icon name="grid" size={18} /><b>{t(store.locale, "admin")}</b></span><Icon name="arrow_right" size={16} /></Link>}<button className="setting-row setting-row--danger" onClick={() => void signOut()}><span><Icon name="logout" size={18} /><b>{t(store.locale, "signOut")}</b></span><Icon name="arrow_right" size={16} /></button></div>
    </section></div>
  </div>;
}

