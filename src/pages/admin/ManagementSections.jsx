import { useEffect, useMemo, useState } from "react";
import {
  Check, CreditCard, Image, LoaderCircle, Search, Smartphone, Trophy, Users, X
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import PaymentReceiptModal from "../../components/PaymentReceiptModal";
import {
  getPaymentSettings, gradeOptions, listRecords, savePaymentSettings,
  updatePaymentSubmissionStatus
} from "../../lib/data";
import { formatDate, formatPkr, timestampValue } from "../../utils/accountFormatters";
import { formatPaymentSource } from "../../utils/paymentSources";

function PageHeader({ eyebrow, title, description, count }) {
  return (
    <div className="page-heading admin-page-heading">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
      {count !== undefined && <span className="directory-total">{count}</span>}
    </div>
  );
}

function EmptyTable({ icon: Icon, title, description }) {
  return <div className="empty-table"><span><Icon size={25} /></span><strong>{title}</strong><p>{description}</p></div>;
}

export function AdminResultsPage() {
  const [results, setResults] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("all");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    Promise.all([listRecords("users"), listRecords("quizResults")])
      .then(([users, quizResults]) => {
        if (!active) return;
        setStudents(users.filter((student) => student.role === "student"));
        setResults(quizResults.sort((a, b) => timestampValue(b.createdAt) - timestampValue(a.createdAt)));
      })
      .catch((error) => {
        console.error("Could not load quiz results management.", error);
        if (active) setLoadError(true);
        toast.error("Unable to load quiz results. Check admin permissions and try again.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const studentById = useMemo(() => new Map(students.map((student) => [student.id, student])), [students]);
  const filtered = results.filter((result) => {
    const student = studentById.get(result.userId);
    return (grade === "all" || Number(result.grade || student?.grade) === Number(grade)) &&
      `${result.userName || ""} ${student?.name || ""} ${student?.email || ""} ${result.quizTitle || ""} ${result.subject || ""}`
        .toLowerCase().includes(search.toLowerCase());
  });
  const average = results.length
    ? Math.round(results.reduce((sum, result) => sum + Number(result.percentage || 0), 0) / results.length)
    : 0;

  return (
    <div className="page-stack">
      <PageHeader eyebrow="ACADEMIC PERFORMANCE" title="Results management" description="Review student quiz attempts, scores, and learning progress." count={`${students.length} students`} />
      <div className="account-metrics admin-account-metrics">
        <article className="account-metric"><span><Trophy size={18} /></span><div><small>Quiz attempts</small><strong>{loading ? "—" : results.length}</strong></div></article>
        <article className="account-metric"><span><Users size={18} /></span><div><small>Students with results</small><strong>{loading ? "—" : new Set(results.map((result) => result.userId)).size}</strong></div></article>
        <article className="account-metric"><span><Check size={18} /></span><div><small>Average score</small><strong>{loading || !results.length ? "—" : `${average}%`}</strong></div></article>
      </div>
      <section className="admin-table-card">
        <div className="admin-table-toolbar">
          <div><strong>Student quiz results</strong><span>Individual attempts, newest first</span></div>
          <div className="admin-table-filters">
            <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student or quiz" /></label>
            <select className="toolbar-select" value={grade} onChange={(event) => setGrade(event.target.value)}><option value="all">All grades</option>{gradeOptions.map((item) => <option value={item} key={item}>Grade {item}</option>)}</select>
          </div>
        </div>
        {loading ? <div className="table-loading"><LoaderCircle className="spin" /> Loading student results…</div>
          : loadError ? <div className="account-load-error">Quiz results could not be loaded.</div>
            : filtered.length ? (
              <div className="table-scroll">
                <table className="management-results-table">
                  <thead><tr><th>STUDENT</th><th>QUIZ</th><th>GRADE / SUBJECT</th><th>SCORE</th><th>COMPLETED</th></tr></thead>
                  <tbody>{filtered.map((result) => {
                    const student = studentById.get(result.userId);
                    return <tr key={result.id}>
                      <td><div className="management-student"><strong>{student?.name || result.userName || "Student"}</strong><small>{student?.email || "Account unavailable"}</small></div></td>
                      <td><strong>{result.quizTitle || "Quiz"}</strong></td>
                      <td>Grade {result.grade || student?.grade || "—"} · {result.subject || "—"}</td>
                      <td><span className="score-pill">{Number(result.score) || 0} / {Number(result.total) || 0} · {Number(result.percentage) || 0}%</span></td>
                      <td>{formatDate(result.createdAt)}</td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            ) : <EmptyTable icon={Trophy} title={results.length ? "No results match these filters" : "No quiz results yet"} description={results.length ? "Try another search or grade." : "Student quiz attempts will appear here after submission."} />}
      </section>
    </div>
  );
}

const emptySettings = {
  easypaisaNumber: "",
  ublAccountNumber: "",
  accountTitle: ""
};

function walletNumberIsValid(value) {
  if (!value.trim()) return true;
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13;
}

function ublAccountIsValid(value) {
  if (!value.trim()) return true;
  const account = value.replace(/[\s-]/g, "");
  return account.length >= 8 && account.length <= 34 && /^[A-Z0-9]+$/i.test(account);
}

export function AdminPaymentsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(emptySettings);
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reviewing, setReviewing] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    Promise.all([getPaymentSettings(), listRecords("users"), listRecords("paymentSubmissions")])
      .then(([paymentSettings, users, submissions]) => {
        if (!active) return;
        setSettings(paymentSettings ? {
          easypaisaNumber: paymentSettings.easypaisaNumber || "",
          ublAccountNumber: paymentSettings.ublAccountNumber || "",
          accountTitle: paymentSettings.accountTitle || ""
        } : emptySettings);
        setStudents(users.filter((student) => student.role === "student"));
        setPayments(submissions.sort((a, b) => timestampValue(b.createdAt) - timestampValue(a.createdAt)));
      })
      .catch((error) => {
        console.error("Could not load payment management data.", error);
        if (active) setLoadError(true);
        toast.error("Unable to load payment records. Check admin permissions and deploy the current Firestore rules.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const studentById = useMemo(() => new Map(students.map((student) => [student.id, student])), [students]);
  const pendingCount = payments.filter((payment) => payment.status === "pending").length;
  const approvedTotal = payments.filter((payment) => payment.status === "approved").reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const filtered = payments.filter((payment) => {
    const student = studentById.get(payment.userId);
    return (statusFilter === "all" || payment.status === statusFilter) &&
      `${student?.name || payment.userName || ""} ${student?.email || ""} ${payment.transactionRef || ""} ${payment.method || ""} ${formatPaymentSource(payment.paymentSource, payment.paymentSourceOther)}`
        .toLowerCase().includes(search.toLowerCase());
  });

  const saveSettings = async (event) => {
    event.preventDefault();
    const hasNumber = settings.easypaisaNumber.trim() || settings.ublAccountNumber.trim();
    if (!hasNumber) {
      toast.error("Enter an EasyPaisa number or a UBL account number.");
      return;
    }
    if (!walletNumberIsValid(settings.easypaisaNumber) || !ublAccountIsValid(settings.ublAccountNumber)) {
      toast.error("Enter a valid EasyPaisa mobile number and UBL account number or IBAN.");
      return;
    }
    setSaving(true);
    try {
      await savePaymentSettings(settings, user.uid);
      toast.success("Payment details saved and made visible to students.");
    } catch (error) {
      console.error("Could not save payment settings.", error);
      toast.error(error.message || "Unable to save payment details. Check your admin permissions.");
    } finally { setSaving(false); }
  };

  const reviewPayment = async (payment, status) => {
    setReviewing(payment.id);
    try {
      await updatePaymentSubmissionStatus(payment.id, status, user.uid);
      setPayments((current) => current.map((item) => item.id === payment.id
        ? { ...item, status, reviewedAt: new Date(), reviewedBy: user.uid }
        : item));
      toast.success(`Payment marked ${status}.`);
    } catch (error) {
      console.error("Could not update payment review status.", error);
      toast.error(error.message || "Unable to update this payment.");
    } finally { setReviewing(""); }
  };

  return (
    <div className="page-stack admin-payment-page">
      <PageHeader eyebrow="SCHOOL FINANCE" title="Payment management" description="Configure payment numbers and review student payment receipts." />
      <div className="account-metrics admin-account-metrics">
        <article className="account-metric"><span><CreditCard size={18} /></span><div><small>Submissions</small><strong>{loading ? "—" : payments.length}</strong></div></article>
        <article className="account-metric"><span><Smartphone size={18} /></span><div><small>Awaiting review</small><strong>{loading ? "—" : pendingCount}</strong></div></article>
        <article className="account-metric"><span><Check size={18} /></span><div><small>Approved total</small><strong>{loading ? "—" : formatPkr(approvedTotal)}</strong></div></article>
      </div>

      <section className="payment-settings-card bp-card">
        <div className="section-heading"><div><h2>Student payment details</h2><p>Set the account details students should use to pay.</p></div></div>
        {loadError ? <div className="account-load-error">Payment settings could not be loaded.</div> : (
          <form className="payment-settings-form" onSubmit={saveSettings}>
            <label className="admin-field payment-easypaisa-field">EasyPaisa number
              <input type="tel" maxLength="30" value={settings.easypaisaNumber} onChange={(event) => setSettings((current) => ({ ...current, easypaisaNumber: event.target.value }))} placeholder="03XX XXXXXXX" />
            </label>
            <label className="admin-field payment-ubl-field">UBL account number / IBAN
              <input type="text" maxLength="34" value={settings.ublAccountNumber} onChange={(event) => setSettings((current) => ({ ...current, ublAccountNumber: event.target.value }))} placeholder="Account number or PK… IBAN" />
            </label>
            <label className="admin-field payment-account-title-field">Account holder name
              <input type="text" maxLength="100" value={settings.accountTitle} onChange={(event) => setSettings((current) => ({ ...current, accountTitle: event.target.value }))} placeholder="Name shown on the wallet" />
            </label>
            <button type="submit" className="button-primary payment-settings-save" disabled={saving || loading}>{saving ? "Saving…" : "Save payment details"} {saving && <LoaderCircle size={16} className="spin" />}</button>
          </form>
        )}
      </section>

      <section className="admin-table-card">
        <div className="admin-table-toolbar">
          <div><strong>Student payment submissions</strong><span>Open each receipt, then approve or reject the submission</span></div>
          <div className="admin-table-filters">
            <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student or bank/wallet" /></label>
            <select className="toolbar-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
        {loading ? <div className="table-loading"><LoaderCircle className="spin" /> Loading payment submissions…</div>
          : loadError ? <div className="account-load-error">Payment submissions could not be loaded.</div>
            : filtered.length ? (
              <div className="table-scroll">
                <table className="management-payments-table responsive-payments-table">
                  <thead><tr><th>STUDENT</th><th>PAYMENT METHOD / RECEIPT</th><th>AMOUNT</th><th>SUBMITTED</th><th>STATUS</th><th>ACTION</th></tr></thead>
                  <tbody>{filtered.map((payment) => {
                    const student = studentById.get(payment.userId);
                    const busy = reviewing === payment.id;
                    return <tr key={payment.id}>
                      <td data-label="Student"><div className="management-student"><strong>{student?.name || payment.userName || "Student"}</strong><small>{student?.email || `Grade ${student?.grade || payment.grade || "—"}`}</small></div></td>
                      <td data-label="Payment method / receipt"><strong>{formatPaymentSource(payment.paymentSource || payment.method, payment.paymentSourceOther)}</strong>
                        {payment.proofId
                          ? <button type="button" className="payment-receipt-link" onClick={() => setSelectedReceipt(payment)}><Image size={14} /> View receipt</button>
                          : <small className="management-reference">{payment.transactionRef || "Receipt not available"}</small>}
                      </td>
                      <td data-label="Amount">{formatPkr(payment.amount)}</td>
                      <td data-label="Submitted">{formatDate(payment.createdAt)}</td>
                      <td data-label="Status"><span className={`payment-status ${payment.status}`}>{payment.status === "approved" ? "Approved" : payment.status === "rejected" ? "Rejected" : "Pending review"}</span></td>
                      <td data-label="Action">{payment.status === "pending" ? <div className="payment-review-actions">
                        <button type="button" className="payment-approve" disabled={busy} onClick={() => reviewPayment(payment, "approved")} aria-label="Approve payment">{busy ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />}<span>Approve</span></button>
                        <button type="button" className="payment-reject" disabled={busy} onClick={() => reviewPayment(payment, "rejected")} aria-label="Reject payment">{busy ? <LoaderCircle size={15} className="spin" /> : <X size={15} />}<span>Reject</span></button>
                      </div> : <span className="payment-reviewed">Reviewed</span>}</td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            ) : <EmptyTable icon={CreditCard} title={payments.length ? "No payments match these filters" : "No payment submissions yet"} description={payments.length ? "Try a different search or status." : "Student payment receipts will appear here for review."} />}
      </section>
      {selectedReceipt && <PaymentReceiptModal payment={selectedReceipt} onClose={() => setSelectedReceipt(null)} />}
    </div>
  );
}
