import { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Copy,
  CreditCard,
  Image,
  LoaderCircle,
  Smartphone,
  Upload,
  XCircle
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import PaymentReceiptModal from "../../components/PaymentReceiptModal";
import { getPaymentSettings, listRecords, submitPayment } from "../../lib/data";
import { formatDate, formatPkr, timestampValue } from "../../utils/accountFormatters";
import { formatPaymentSource, paymentSourceGroups } from "../../utils/paymentSources";

function PageHeader({ eyebrow, title, description }) {
  return (
    <div className="page-heading bp-page-heading">
      <div>
        <span className="eyebrow bp-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="empty-state bp-empty-state">
      <span><Icon size={24} /></span>
      <strong>{title}</strong>
      <p>{children}</p>
    </div>
  );
}

function PaymentStatus({ status }) {
  const StatusIcon = status === "approved"
    ? CheckCircle2
    : status === "rejected"
      ? XCircle
      : CalendarDays;
  const label = status === "approved"
    ? "Approved"
    : status === "rejected"
      ? "Rejected"
      : "Pending review";

  return (
    <span className={`payment-status ${status || "pending"}`}>
      <StatusIcon size={14} /> {label}
    </span>
  );
}

async function copyPaymentDetails(label, value) {
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard access is unavailable.");
    }
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied.`);
  } catch (error) {
    console.error("Could not copy payment details.", error);
    toast.error("Could not copy the payment details. Please select and copy them manually.");
  }
}

export function StudentResultsPage() {
  const { user } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    listRecords("quizResults", [["userId", "==", user.uid]])
      .then((records) => {
        if (active) {
          setResults(records.sort((a, b) => timestampValue(b.createdAt) - timestampValue(a.createdAt)));
        }
      })
      .catch((error) => {
        console.error("Could not load student quiz results.", error);
        if (active) setLoadError(true);
        toast.error("Unable to load your results. Check your connection and try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user.uid]);

  const average = results.length
    ? Math.round(results.reduce((sum, item) => sum + Number(item.percentage || 0), 0) / results.length)
    : 0;
  const best = results.length
    ? Math.max(...results.map((item) => Number(item.percentage || 0)))
    : 0;

  return (
    <div className="page-stack bp-student-page">
      <PageHeader
        eyebrow="YOUR LEARNING PROGRESS"
        title="Quiz results"
        description="Review your completed quizzes and track your progress over time."
      />
      <div className="account-metrics">
        <article className="account-metric">
          <span><Award size={18} /></span>
          <div><small>Quizzes completed</small><strong>{loading ? "—" : results.length}</strong></div>
        </article>
        <article className="account-metric">
          <span><CheckCircle2 size={18} /></span>
          <div><small>Average score</small><strong>{loading || !results.length ? "—" : `${average}%`}</strong></div>
        </article>
        <article className="account-metric">
          <span><Award size={18} /></span>
          <div><small>Best score</small><strong>{loading || !results.length ? "—" : `${best}%`}</strong></div>
        </article>
      </div>
      <section className="admin-table-card">
        <div className="admin-table-toolbar">
          <div><strong>Quiz history</strong><span>Your saved quiz attempts and scores</span></div>
        </div>
        {loading ? (
          <div className="table-loading"><LoaderCircle className="spin" /> Loading your results…</div>
        ) : loadError ? (
          <div className="account-load-error">Your quiz history could not be loaded.</div>
        ) : results.length ? (
          <div className="table-scroll">
            <table className="account-results-table">
              <thead>
                <tr><th>QUIZ</th><th>SUBJECT</th><th>GRADE</th><th>SCORE</th><th>COMPLETED</th></tr>
              </thead>
              <tbody>
                {results.map((result) => (
                  <tr key={result.id}>
                    <td><strong>{result.quizTitle || "Quiz"}</strong></td>
                    <td>{result.subject || "—"}</td>
                    <td>Grade {result.grade || "—"}</td>
                    <td>
                      <span className="score-pill">
                        {Number(result.score) || 0} / {Number(result.total) || 0} · {Number(result.percentage) || 0}%
                      </span>
                    </td>
                    <td>{formatDate(result.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Award} title="No quiz results yet">
            Complete a quiz and your score will appear here.
          </EmptyState>
        )}
      </section>
    </div>
  );
}

const initialPaymentForm = {
  paymentSource: "easypaisa",
  paymentSourceOther: "",
  amount: "",
  proofFile: null
};

export function StudentPaymentsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(initialPaymentForm);
  const [receiptPreview, setReceiptPreview] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const receiptInputRef = useRef(null);

  useEffect(() => {
    if (!form.proofFile) {
      setReceiptPreview("");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(form.proofFile);
    setReceiptPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [form.proofFile]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    Promise.all([
      getPaymentSettings(),
      listRecords("paymentSubmissions", [["userId", "==", user.uid]])
    ])
      .then(([paymentSettings, submissions]) => {
        if (!active) return;
        setSettings(paymentSettings);
        setPayments(submissions.sort((a, b) => timestampValue(b.createdAt) - timestampValue(a.createdAt)));
      })
      .catch((error) => {
        console.error("Could not load student payment information.", error);
        if (active) setLoadError(true);
        toast.error(error?.message || "Unable to load payment information. Please try again later.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user.uid]);

  const methods = useMemo(() => [
    { id: "easypaisa", label: "EasyPaisa", number: settings?.easypaisaNumber || "" },
    { id: "ubl", label: "UBL", number: settings?.ublAccountNumber || "" }
  ].filter((method) => method.number), [settings]);

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const chooseReceipt = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WebP payment receipt.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Choose a payment receipt smaller than 5 MB.");
      event.target.value = "";
      return;
    }
    updateForm("proofFile", file);
  };

  const submit = async (event) => {
    event.preventDefault();
    const paymentSourceOther = form.paymentSource === "other" ? form.paymentSourceOther.trim() : "";
    if (form.paymentSource === "other" &&
        (paymentSourceOther.length < 2 || paymentSourceOther.length > 60)) {
      toast.error("Enter the bank or wallet name (2 to 60 characters).");
      return;
    }
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a valid payment amount.");
      return;
    }
    if (!form.proofFile) {
      toast.error("Upload your payment receipt before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const payment = {
        userId: user.uid,
        userName: user.name || "Student",
        grade: Number(user.grade || 1),
        paymentSource: form.paymentSource,
        paymentSourceOther,
        amount,
        proofFile: form.proofFile
      };
      const saved = await submitPayment(payment);
      const { proofFile, ...paymentRecord } = payment;
      setPayments((current) => [{
        ...paymentRecord,
        proofId: saved.id,
        proofUrl: saved.proofUrl,
        proofPublicId: saved.proofPublicId,
        proofProvider: "cloudinary",
        proofContentType: proofFile.type,
        proofSize: proofFile.size,
        id: saved.id,
        status: "pending",
        createdAt: new Date()
      }, ...current]);
      setForm({ ...initialPaymentForm });
      if (receiptInputRef.current) receiptInputRef.current.value = "";
      toast.success("Payment receipt submitted for admin review.");
    } catch (error) {
      console.error("Could not submit payment for review.", error);
      toast.error(error?.message || "Your payment could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack bp-student-page">
      <PageHeader
        eyebrow="SCHOOL PAYMENTS"
        title="Payments"
        description="Pay to one of the school's accounts shown below using any Pakistani bank or wallet, then upload your receipt."
      />
      {loading ? (
        <div className="table-loading"><LoaderCircle className="spin" /> Loading payment details…</div>
      ) : loadError ? (
        <div className="account-load-error">Payment information could not be loaded. Refresh the page to try again.</div>
      ) : (
        <>
          {methods.length ? (
            <section className="payment-details-grid">
              {methods.map((method) => (
                <article className="payment-detail-card" key={method.id}>
                  <span className="payment-detail-icon"><Smartphone size={19} /></span>
                  <div className="payment-detail-content">
                    <small>{method.id === "ubl" ? "UBL account number / IBAN" : "EasyPaisa payment number"}</small>
                    <strong>{method.number}</strong>
                    {settings?.accountTitle && <span>Account name: {settings.accountTitle}</span>}
                  </div>
                  <button
                    type="button"
                    className="payment-copy-button"
                    onClick={() => copyPaymentDetails(method.label, method.number)}
                    aria-label={`Copy ${method.label} payment details`}
                  >
                    <Copy size={15} /><span>Copy</span>
                  </button>
                </article>
              ))}
            </section>
          ) : (
            <EmptyState icon={CreditCard} title="Payment details are not ready">
              The school has not added an EasyPaisa number or UBL account yet. Please check back later.
            </EmptyState>
          )}

          {methods.length > 0 && (
            <section className="payment-submit-card bp-card">
              <div className="section-heading">
                <div>
                  <h2>Submit a payment</h2>
                  <p>Select the bank or wallet you paid from, then upload your receipt.</p>
                </div>
              </div>
              <form className="payment-submit-form" onSubmit={submit}>
                <label className="admin-field">
                  Payment method (bank or wallet)
                  <select
                    value={form.paymentSource}
                    onChange={(event) => updateForm("paymentSource", event.target.value)}
                  >
                    {paymentSourceGroups.map((group) => (
                      <optgroup label={group.label} key={group.label}>
                        {group.options.map((option) => (
                          <option value={option.id} key={option.id}>{option.label}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                {form.paymentSource === "other" && (
                  <label className="admin-field payment-source-other-field">
                    Other bank or wallet name
                    <input
                      type="text"
                      minLength={2}
                      maxLength={60}
                      required
                      value={form.paymentSourceOther}
                      onChange={(event) => updateForm("paymentSourceOther", event.target.value)}
                      placeholder="Enter bank or wallet name"
                    />
                  </label>
                )}
                <label className="admin-field">
                  Amount (PKR)
                  <input
                    type="number"
                    min="1"
                    max="10000000"
                    step="1"
                    required
                    value={form.amount}
                    onChange={(event) => updateForm("amount", event.target.value)}
                    placeholder="Enter amount sent"
                  />
                </label>
                <label className="admin-field payment-receipt-field">
                  Payment receipt (JPG, PNG, or WebP; up to 5 MB)
                  <span className="payment-file-picker">
                    <input
                      ref={receiptInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required
                      aria-label="Upload Slip Payment Proof"
                      onChange={chooseReceipt}
                    />
                    <span className="payment-file-button"><Upload size={15} /> Upload Slip Payment Proof</span>
                    <span className="payment-file-name">{form.proofFile?.name || "No file chosen"}</span>
                  </span>
                </label>
                {receiptPreview && (
                  <div className="payment-receipt-preview">
                    <img src={receiptPreview} alt="Selected payment receipt preview" />
                    <button
                      type="button"
                      className="payment-receipt-clear"
                      onClick={() => {
                        updateForm("proofFile", null);
                        if (receiptInputRef.current) receiptInputRef.current.value = "";
                      }}
                    >
                      <XCircle size={14} /> Remove image
                    </button>
                  </div>
                )}
                <button className="button-primary bp-btn-yellow" type="submit" disabled={submitting}>
                  {submitting ? "Submitting…" : "Submit for review"}{" "}
                  {submitting ? <LoaderCircle size={16} className="spin" /> : <Upload size={16} />}
                </button>
              </form>
              <p className="payment-review-note">
                Receipts are stored as public Cloudinary images. Anyone with the image URL may view them; do not upload sensitive information.
              </p>
            </section>
          )}

          <section className="admin-table-card">
            <div className="admin-table-toolbar">
              <div><strong>Payment history</strong><span>Your submitted receipts and review status</span></div>
            </div>
            {payments.length ? (
              <div className="table-scroll">
                <table className="payment-history-table responsive-payments-table">
                  <thead>
                    <tr><th>PAID FROM / TO</th><th>RECEIPT</th><th>AMOUNT</th><th>STATUS</th><th>SUBMITTED</th></tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment.id}>
                        <td data-label="Paid from / to"><strong>{formatPaymentSource(payment.paymentSource || payment.method, payment.paymentSourceOther)}</strong></td>
                        <td data-label="Receipt">
                          {payment.proofId ? (
                            <button
                              type="button"
                              className="payment-receipt-link"
                              onClick={() => setSelectedReceipt(payment)}
                            >
                              <Image size={14} /> View receipt
                            </button>
                          ) : <strong>{payment.transactionRef || "Receipt not available"}</strong>}
                        </td>
                        <td data-label="Amount">{formatPkr(payment.amount)}</td>
                        <td data-label="Status"><PaymentStatus status={payment.status} /></td>
                        <td data-label="Submitted">{formatDate(payment.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={CreditCard} title="No payment submissions">
                After sending a payment, upload its receipt here to have it reviewed.
              </EmptyState>
            )}
          </section>
          {selectedReceipt && (
            <PaymentReceiptModal payment={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
          )}
        </>
      )}
    </div>
  );
}
