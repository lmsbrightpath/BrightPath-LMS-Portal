import { useEffect, useMemo, useState } from "react";
import { BookOpen, Briefcase, Check, ChevronRight, CirclePlay, Clock3, FilePlus2, FileText, GraduationCap, LoaderCircle, MapPin, Pencil, Phone, Plus, Search, ShieldCheck, Target, Trash2, UserRound, Users, X, Mail, ClipboardCheck } from "lucide-react";
import toast from "react-hot-toast";
import { gradeOptions, listRecords, markPasswordResetEmailSent, removeRecord, removeSampleBooks, resolvePasswordResetRequest, saveRecord, subjects } from "../../lib/data";
import { useAuth } from "../../context/AuthContext";
import ContentCard from "../../components/ContentCard";
import { getDriveDownloadUrl, getDriveFileId, getYouTubeEmbedUrl, getYouTubeThumbnailUrl, isLocalAssetPath } from "../../utils/mediaHelpers";
import { seedInitialBrightPathData } from "../../utils/seedDatabase";
import { withLoadingActivity } from "../../utils/loadingActivity";
import { bookGradeOptions, formatBookGrade } from "../../utils/gradeOptions";
import { uploadImageToCloudinary } from "../../utils/cloudinaryUpload";

const config = {
  books: { title: "Books", singular: "book", collection: "books", icon: BookOpen, eyebrow: "YOUR CURRICULUM LIBRARY", description: "Keep trusted BrightPath textbooks easy to find, grade by grade.", subjectLabel: "Subject title" },
  lectures: { title: "Video lessons", singular: "lesson", collection: "lectures", icon: CirclePlay, eyebrow: "WATCH · LEARN · REVISIT", description: "Add short, topic-wise video lessons for students.", subjectLabel: "Subject" },
  quizzes: { title: "Quiz library", singular: "quiz", collection: "quizzes", icon: Target, eyebrow: "PRACTISE MAKES PROGRESS", description: "Build useful, curriculum-aligned practice for every grade.", subjectLabel: "Subject" }
};

function StudentAvatar({ student, className = "avatar" }) {
  return <span className={className}>
    {(student.name || "S").slice(0, 1).toUpperCase()}
    {student.photoURL && <img src={student.photoURL} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
  </span>;
}

function BlankForm({ type, value, onChange }) {
  const isBook = type === "books";
  const isLecture = type === "lectures";
  const [uploadingCover, setUploadingCover] = useState(false);
  const uploadCover = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadingCover(true);
    try {
      const uploaded = await uploadImageToCloudinary(file, { folder: "textbookCovers" });
      onChange("coverUrl", uploaded.url);
      onChange("coverPublicId", uploaded.publicId);
      toast.success("Textbook cover uploaded to Cloudinary.");
    } catch (error) {
      console.error("Could not upload textbook cover.", error);
      toast.error(error.message || "Could not upload the textbook cover.");
    } finally {
      setUploadingCover(false);
    }
  };
  const input = (key, label, props = {}) => <label className={`admin-field ${props.fullWidth ? "wide" : ""}`} key={key}>{label}<input required={props.required !== false} type={props.type || "text"} value={value[key] || ""} onChange={(event) => onChange(key, event.target.value)} placeholder={props.placeholder || ""} /></label>;
  return <div className="admin-form-grid">
    <label className="admin-field">Grade<select value={value.grade ?? 1} onChange={(event) => onChange("grade", isBook && event.target.value === "ECE" ? "ECE" : Number(event.target.value))}>{(isBook ? bookGradeOptions : gradeOptions.map((grade) => ({ value: grade, label: `Grade ${grade}` }))).map(({ value: grade, label }) => <option value={grade} key={grade}>{label}</option>)}</select></label>
    <label className="admin-field">{config[type].subjectLabel}<select value={value.subject || ""} onChange={(event) => onChange("subject", event.target.value)} required><option value="" disabled>Select subject</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label>
    {isBook && <>
      <label className="admin-field wide">
        Book title
        <input
          required={false}
          type="text"
          value={value.title || ""}
          onChange={(event) => onChange("title", event.target.value)}
        />
      </label>
      <label className="admin-field wide textbook-cover-upload">
        <span>Textbook cover</span>
        <input
          className="textbook-cover-native-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploadingCover}
          onChange={uploadCover}
        />
        <small>{uploadingCover ? "Uploading cover to Cloudinary…" : "Choose an image to upload directly to Cloudinary."}</small>
      </label>
      <div className="content-card-preview wide"><span>LIVE CARD PREVIEW</span><ContentCard type="book" title={value.title || `${value.subject || "Subject"} · ${formatBookGrade(value.grade)}`} subject={value.subject} grade={value.grade} imageUrl={value.coverUrl || "/assets/default-cover.svg"} subtitle="BrightPath textbook" onAction={() => {}} actionLabel="Read PDF" /></div>
      {input("bookUrl", "Google Drive PDF share link", { type: "url", fullWidth: true, placeholder: "https://drive.google.com/file/d/…/view" })}
    </>}
    {isLecture && <>
      {input("title", "Lesson / topic title", { placeholder: "e.g. Fractions made simple" })}
      {input("youtubeUrl", "YouTube video URL", { type: "url", placeholder: "https://youtube.com/watch?v=…" })}
      {input("thumbnailUrl", "Custom local thumbnail path (optional)", { required: false, type: "text", placeholder: "Leave empty to use the YouTube thumbnail" })}
      {input("duration", "Duration (optional)", { required: false, placeholder: "e.g. 12 min" })}
      {input("notesUrl", "Google Drive notes link (optional)", { required: false, type: "url", placeholder: "https://drive.google.com/file/d/…/view" })}
      <label className="admin-field wide">Lesson notes or description<textarea rows="3" value={value.notes || ""} onChange={(event) => onChange("notes", event.target.value)} placeholder="Key ideas or a short description for learners" /></label>
      {value.youtubeUrl && <div className="admin-video-preview wide"><span>LIVE VIDEO PREVIEW</span>{getYouTubeEmbedUrl(value.youtubeUrl) ? <iframe title="YouTube preview" src={`${getYouTubeEmbedUrl(value.youtubeUrl)}?rel=0`} allow="encrypted-media; picture-in-picture" /> : <img src="/assets/default-cover.svg" alt="Video thumbnail preview" />}<ContentCard type="lecture" title={value.title || "Lesson title"} subject={value.subject} grade={value.grade} imageUrl={value.thumbnailUrl || getYouTubeThumbnailUrl(value.youtubeUrl)} subtitle={value.duration || "Video lesson"} onAction={() => {}} actionLabel="Watch lecture" /></div>}
    </>}
    {type === "quizzes" && <>
      {input("title", "Quiz title", { placeholder: "e.g. Number patterns" })}
      <label className="admin-field">Time limit (minutes)<input required type="number" min="1" max="180" value={value.timeLimit || 10} onChange={(event) => onChange("timeLimit", Number(event.target.value))} /></label>
      <div className="question-builder wide">
        <div className="question-builder-heading"><div><strong>Questions</strong><small>Each question has four answer options.</small></div><button type="button" className="button-outline compact" onClick={() => onChange("questions", [...(value.questions || []), { question: "", options: ["", "", "", ""], correctOption: 0 }])}><Plus size={15} /> Add question</button></div>
        {(value.questions || []).map((question, index) => <div className="question-editor" key={index}><div className="question-editor-top"><strong>Question {index + 1}</strong><button className="icon-button danger-icon" type="button" aria-label="Remove question" onClick={() => onChange("questions", value.questions.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={16} /></button></div><label className="admin-field">Question text<input required value={question.question} onChange={(event) => { const questions = [...value.questions]; questions[index] = { ...question, question: event.target.value }; onChange("questions", questions); }} placeholder="Write the question" /></label><div className="option-editor-grid">{[0, 1, 2, 3].map((optionIndex) => <label className={`admin-field option-editor ${Number(question.correctOption) === optionIndex ? "correct-answer" : ""}`} key={optionIndex}><span><input type="radio" name={`correct-${index}`} checked={Number(question.correctOption) === optionIndex} onChange={() => { const questions = [...value.questions]; questions[index] = { ...question, correctOption: optionIndex }; onChange("questions", questions); }} /> Option {String.fromCharCode(65 + optionIndex)}{Number(question.correctOption) === optionIndex && <small>Correct answer</small>}</span><input required value={question.options?.[optionIndex] || ""} onChange={(event) => { const questions = [...value.questions]; const options = [...(question.options || ["", "", "", ""])]; options[optionIndex] = event.target.value; questions[index] = { ...question, options }; onChange("questions", questions); }} placeholder={`Answer ${String.fromCharCode(65 + optionIndex)}`} /></label>)}</div></div>)}
        {!value.questions?.length && <div className="question-empty">Add at least one question to publish this quiz.</div>}
      </div>
    </>}
  </div>;
}

function RecordModal({ type, initial, onClose, onSaved }) {
  const [values, setValues] = useState(initial || { grade: 1, subject: "", timeLimit: 10, questions: [] });
  const [busy, setBusy] = useState(false);
  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    const isCloudinaryPdf = typeof values.bookUrl === "string" &&
      /^https:\/\/res\.cloudinary\.com\/[^/]+\/raw\/upload\/.+\.pdf(?:$|\?)/i.test(values.bookUrl);
    if (type === "books" && !isCloudinaryPdf && !getDriveFileId(values.bookUrl)) {
      toast.error("Enter a valid Google Drive PDF share link.");
      return;
    }
    const isCloudinaryCover = typeof values.coverUrl === "string" &&
      /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+/i.test(values.coverUrl);
    if (type === "books" && values.coverUrl && !isLocalAssetPath(values.coverUrl) && !isCloudinaryCover) {
      toast.error("Book covers must use a local /assets/ path or a Cloudinary image URL.");
      return;
    }
    if (type === "lectures" && !getYouTubeEmbedUrl(values.youtubeUrl)) { toast.error("Enter a valid YouTube video URL."); return; }
    if (type === "lectures" && values.thumbnailUrl && !isLocalAssetPath(values.thumbnailUrl)) { toast.error("Custom thumbnails must use a local /assets/ path."); return; }
    if (type === "lectures" && values.notesUrl && !getDriveFileId(values.notesUrl)) { toast.error("Notes must use a valid Google Drive share link."); return; }
    if (type === "quizzes" && !values.questions?.length) { toast.error("Add at least one question before saving."); return; }
    setBusy(true);
    try {
      const recordValues = { ...values };
      if (type === "books" && !isCloudinaryPdf) {
        const downloadUrl = getDriveDownloadUrl(recordValues.bookUrl);
        if (!downloadUrl) throw new Error("Enter a valid Google Drive PDF share link.");
        recordValues.bookDownloadUrl = downloadUrl;
      }
      await saveRecord(config[type].collection, recordValues, initial?.id);
      toast.success(`${config[type].singular} ${initial ? "updated" : "added"}.`);
      onSaved();
      onClose();
    }
    catch (error) { console.error(`Unable to save ${config[type].singular}.`, error); toast.error(error.message || `Could not save this ${config[type].singular}.`); }
    finally { setBusy(false); }
  };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-label={`${initial ? "Edit" : "Add"} ${config[type].singular}`}><div className="modal-header"><div><span className="eyebrow">{initial ? "MAKE AN UPDATE" : "ADD TO YOUR LIBRARY"}</span><h2>{initial ? "Edit" : "Add"} {config[type].singular}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button></div><form onSubmit={submit}><div className="admin-modal-body"><BlankForm type={type} value={values} onChange={update} /></div><div className="admin-modal-footer"><button type="button" className="button-outline" onClick={onClose}>Cancel</button><button type="submit" className="button-primary" disabled={busy}>{busy ? "Saving…" : initial ? "Save changes" : `Add ${config[type].singular}`} {busy ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />}</button></div></form></section></div>;
}

export function AdminManage({ type }) {
  const definition = config[type];
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [grade, setGrade] = useState("all");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(undefined);
  const [refresh, setRefresh] = useState(0);
  const [removingSamples, setRemovingSamples] = useState(false);
  const gradeFilterOptions = type === "books"
    ? bookGradeOptions
    : gradeOptions.map((item) => ({ value: item, label: `Grade ${item}` }));
  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      listRecords(definition.collection),
      type === "quizzes" ? listRecords("quizAnswerKeys") : Promise.resolve([])
    ]).then(([items, keys]) => {
      if (!active) return;
      const keyById = new Map(keys.map((entry) => [entry.id, entry.correctOptions || []]));
      setRecords(type === "quizzes" ? items.map((item) => ({
        ...item,
        questions: (item.questions || []).map((question, index) => ({
          ...question, correctOption: keyById.get(item.id)?.[index] ?? 0
        }))
      })) : items);
    })
      .catch((error) => { console.error(`Unable to load ${definition.title}.`, error); toast.error(`Could not load ${definition.title.toLowerCase()}. Check your admin permissions.`); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [definition.collection, refresh, type]);
  const filtered = useMemo(() => records.filter((record) => {
    const gradeMatches = grade === "all" ||
      (type === "books" && grade === "ECE" ? record.grade === "ECE" : Number(record.grade) === Number(grade));
    return gradeMatches && `${record.title || ""} ${record.subject || ""}`.toLowerCase().includes(search.toLowerCase());
  }).sort((a, b) => {
    if (type !== "books") return 0;
    const gradeOrder = (value) => value === "ECE" ? 0 : Number(value || 999);
    const gradeDifference = gradeOrder(a.grade) - gradeOrder(b.grade);
    if (gradeDifference) return gradeDifference;
    return `${a.subject || ""} ${a.title || ""}`.localeCompare(`${b.subject || ""} ${b.title || ""}`, undefined, { sensitivity: "base" });
  }), [records, grade, search, type]);
  const deleteOne = async (record) => {
    if (!window.confirm(`Remove “${record.title || record.subject}” from the library? This cannot be undone.`)) return;
    try { await removeRecord(definition.collection, record.id); setRecords((current) => current.filter((entry) => entry.id !== record.id)); toast.success(`${definition.singular} removed.`); }
    catch (error) { console.error(`Unable to delete ${definition.singular}.`, error); toast.error(error.message || `Could not delete ${definition.singular}.`); }
  };
  const sampleBookCount = type === "books" ? records.filter((record) => record.isSampleLink).length : 0;
  const clearSampleBooks = async () => {
    if (!sampleBookCount || !window.confirm(`Permanently remove ${sampleBookCount} sample textbooks? Real textbooks will be kept.`)) return;
    setRemovingSamples(true);
    try {
      const removedCount = await removeSampleBooks();
      setRecords((current) => current.filter((record) => !record.isSampleLink));
      toast.success(`${removedCount} sample textbook${removedCount === 1 ? "" : "s"} removed.`);
    } catch (error) {
      console.error("Could not remove sample textbooks.", error);
      toast.error(error.message || "Could not remove sample textbooks.");
    } finally { setRemovingSamples(false); }
  };
  return <div className="page-stack">
    <div className="page-heading admin-page-heading"><div><span className="eyebrow">{definition.eyebrow}</span><h1>{definition.title}</h1><p>{definition.description}</p></div><div className="admin-manage-actions">{sampleBookCount > 0 && <button className="button-outline sample-cleanup-button" onClick={clearSampleBooks} disabled={removingSamples}><Trash2 size={15} /> {removingSamples ? "Removing samples…" : `Remove ${sampleBookCount} sample books`}</button>}<button className="button-primary" onClick={() => setModal(null)}><Plus size={18} /> Add {definition.singular}</button></div></div>
    <section className="admin-table-card">
      <div className="admin-table-toolbar"><div><strong>{filtered.length} {filtered.length === 1 ? definition.singular : `${definition.singular}s`}</strong><span>in your learning library</span></div><div className="admin-table-filters"><label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${definition.title.toLowerCase()}`} /></label><select className="toolbar-select" value={grade} onChange={(event) => setGrade(event.target.value)}><option value="all">All grades</option>{gradeFilterOptions.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}</select></div></div>
      {loading ? (
        <div className="table-loading"><LoaderCircle className="spin" /> Loading {definition.title.toLowerCase()}…</div>
      ) : filtered.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{type === "books" ? "BOOK" : type === "lectures" ? "LESSON" : "QUIZ"}</th>
                <th>GRADE</th>
                <th>SUBJECT</th>
                <th>{type === "quizzes" ? "QUESTIONS" : "CONTENT"}</th>
                <th className="actions-heading">ACTIONS</th>
              </tr>
            </thead>
            <tbody>{filtered.map((record) => {
              const Icon = definition.icon;
              return (
                <tr key={record.id}>
                  <td>
                    <div className="table-name">
                      {type === "books" && record.coverUrl
                        ? <img src={record.coverUrl} alt="" onError={(event) => { event.currentTarget.src = "/assets/default-cover.svg"; }} />
                        : <span className="table-icon"><Icon size={17} /></span>}
                      <div>
                        <strong>{record.title || record.subject}</strong>
                        <small>{type === "books" ? "Textbook" : type === "lectures" ? record.duration || "Video lesson" : `${record.timeLimit || 10} minute quiz`}</small>
                      </div>
                    </div>
                  </td>
                  <td><span className="grade-pill">{type === "books" ? formatBookGrade(record.grade) : `Grade ${record.grade}`}</span></td>
                  <td>{record.subject || "—"}</td>
                  <td>{type === "quizzes"
                    ? `${record.questions?.length || 0} questions`
                    : type === "books"
                      ? <a href={record.bookUrl} target="_blank" rel="noreferrer" className="table-external">Open book <ChevronRight size={13} /></a>
                      : <a href={record.youtubeUrl} target="_blank" rel="noreferrer" className="table-external">Watch video <ChevronRight size={13} /></a>}</td>
                  <td>
                    <div className="row-actions">
                      <button title="Edit" aria-label={`Edit ${record.title || record.subject}`} onClick={() => setModal(record)}><Pencil size={16} /></button>
                      <button title="Delete" aria-label={`Delete ${record.title || record.subject}`} className="delete-action" onClick={() => deleteOne(record)}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      ) : (
        <div className="empty-table">
          <span><FilePlus2 size={25} /></span>
          <strong>{records.length ? "No items match these filters" : `Your ${definition.title.toLowerCase()} library is ready`}</strong>
          <p>{records.length ? "Try changing the grade or search term." : `Add a ${definition.singular} to give students a great place to start.`}</p>
          {!records.length && <button className="button-outline" onClick={() => setModal(null)}><Plus size={16} /> Add your first {definition.singular}</button>}
        </div>
      )}
    </section>
    {modal !== undefined && <RecordModal key={modal?.id || "new"} type={type} initial={modal || undefined} onClose={() => setModal(undefined)} onSaved={() => setRefresh((value) => value + 1)} />}
  </div>;
}

export function AdminDashboard() {
  const [data, setData] = useState({ students: [], books: [], lectures: [], quizzes: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    Promise.all(["users", "books", "lectures", "quizzes"].map((name) => listRecords(name)))
      .then(([students, books, lectures, quizzes]) => { if (active) setData({ students: students.filter((student) => student.role === "student"), books: books.filter((book) => !book.isSampleLink), lectures, quizzes }); })
      .catch((error) => { console.error("Could not load dashboard metrics.", error); if (active) setLoadError(true); toast.error("Some dashboard metrics could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);
  const seedData = async () => {
    setSeeding(true);
    try {
      const result = await withLoadingActivity("Uploading starter content...", seedInitialBrightPathData);
      if (!result.seeded) {
        toast.error("Seed skipped: books, lectures, or quizzes already exist. Existing records were left unchanged.");
        return;
      }
      toast.success(`Added ${result.lectureCount} sample lessons and ${result.quizCount} quizzes. No sample textbooks were created.`);
      setRefresh((current) => current + 1);
    } catch (error) {
      console.error("Could not seed the BrightPath starter data.", error);
      toast.error(error.message || "Unable to seed starter data. Check your admin permissions.");
    } finally { setSeeding(false); }
  };
  const metrics = [
    { label: "Total students", value: data.students.length, icon: Users, tone: "mint", link: "/admin/students" },
    { label: "Textbooks", value: data.books.length, icon: BookOpen, tone: "amber", link: "/admin/books" },
    { label: "Video lessons", value: data.lectures.length, icon: CirclePlay, tone: "lilac", link: "/admin/lectures" },
    { label: "Quizzes", value: data.quizzes.length, icon: Target, tone: "rose", link: "/admin/quizzes" }
  ];
  return <div className="page-stack admin-overview">
    <section className="admin-welcome"><div><span className="banner-kicker"><ShieldCheck size={14} /> ADMINISTRATION</span><h1>Building brighter futures.</h1><p>Your curriculum hub is looking good. Here’s what’s happening.</p><button className="seed-button" onClick={seedData} disabled={seeding}><Plus size={15} />{seeding ? "Seeding starter data…" : "Seed Initial BrightPath Data"}</button></div><div className="admin-welcome-art"><div className="admin-orbit orbit-a" /><div className="admin-orbit orbit-b" /><BookOpen size={42} /></div></section>
    <div className="admin-metrics">{metrics.map(({ label, value, icon: Icon, tone, link }) => <a className="admin-metric-card" href={link} key={label}><span className={`admin-metric-icon ${tone}`}><Icon size={19} /></span><div><span>{label}</span><strong>{loading || loadError ? "—" : value}</strong></div><ChevronRight size={17} className="metric-arrow" /></a>)}</div>
    <section className="admin-table-card admin-overview-panel">
      <div className="admin-table-toolbar">
        <div><strong>Registered Students Overview</strong><span>{loading ? "Loading student profiles…" : `${data.students.length} student profiles`}</span></div>
        <a href="/admin/students" className="admin-overview-all">All students <ChevronRight size={15} /></a>
      </div>
      {loading ? <div className="table-loading"><LoaderCircle className="spin" size={18} /> Loading students…</div> : loadError ? <div className="empty-table"><span><Users size={25} /></span><strong>Student profiles unavailable</strong><p>Check your Firebase connection and permissions, then try again.</p><button className="button-outline" onClick={() => setRefresh((current) => current + 1)}>Try again</button></div> : data.students.length ? (
        <div className="table-scroll"><table className="admin-overview-student-table">
          <thead><tr><th>STUDENT</th><th>GRADE</th><th>EMAIL</th></tr></thead>
          <tbody>{data.students.slice(0, 5).map((student) => <tr key={student.id}>
            <td><div className="table-name"><StudentAvatar student={student} /><div><strong>{student.name || "Student"}</strong><small>Student account</small></div></div></td>
            <td><span className="grade-pill">Grade {student.grade || 1}</span></td>
            <td>{student.email || "—"}</td>
          </tr>)}</tbody>
        </table></div>
      ) : <div className="empty-table"><span><Users size={25} /></span><strong>No students yet</strong><p>Student accounts will appear here after they sign up.</p></div>}
    </section>
    <section className="admin-dashboard-actions">
      <div><span className="eyebrow">QUICK ACTIONS</span><div className="admin-shortcuts"><a href="/admin/books"><Plus size={15} /> Add a book</a><a href="/admin/lectures"><Plus size={15} /> Add a lesson</a><a href="/admin/quizzes"><Plus size={15} /> Create a quiz</a></div></div>
    </section>
  </div>;
}

export function StudentDirectory() {
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [resetRequests, setResetRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestBusy, setRequestBusy] = useState("");
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("all");
  const [activeTab, setActiveTab] = useState("profiles");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const { user, resetPassword } = useAuth();
  useEffect(() => {
    let active = true;
    Promise.all([listRecords("users"), listRecords("quizResults"), listRecords("passwordResetRequests")])
      .then(([users, quizResults, requests]) => {
        if (!active) return;
        setStudents(users.filter((student) => student.role === "student"));
        setResults(quizResults);
        setResetRequests(requests.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)));
      })
      .catch((error) => { console.error("Could not load profile management data.", error); toast.error("Unable to load profile management. Check admin permissions and deploy the current Firestore rules."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const sendPasswordReset = async (request) => {
    setRequestBusy(request.id);
    let emailSent = false;
    try {
      await resetPassword(request.email);
      emailSent = true;
      await markPasswordResetEmailSent(request.id, user.uid);
      setResetRequests((current) => current.map((item) => item.id === request.id
        ? { ...item, status: "reset_sent", resetSentAt: new Date(), resolvedBy: user.uid }
        : item));
      toast.success(`Password reset email sent to ${request.email}.`);
    } catch (error) {
      console.error("Could not process the password reset request.", error);
      toast.error(emailSent
        ? "Reset email sent, but its status could not be updated. Please refresh and try again."
        : error.message || "Could not send the reset email. The request remains pending.");
    } finally { setRequestBusy(""); }
  };
  const markRequestResolved = async (request) => {
    setRequestBusy(request.id);
    try {
      await resolvePasswordResetRequest(request.id, user.uid);
      setResetRequests((current) => current.map((item) => item.id === request.id
        ? { ...item, status: "resolved", resolvedAt: new Date(), resolvedBy: user.uid }
        : item));
      toast.success("Password reset request marked as resolved.");
    } catch (error) {
      console.error("Could not resolve the password reset request.", error);
      toast.error(error.message || "Could not update this request.");
    } finally { setRequestBusy(""); }
  };
  const filtered = students.filter((student) => (grade === "all" || Number(student.grade) === Number(grade)) &&
    `${student.name} ${student.email} ${student.fatherName} ${student.school} ${student.city} ${student.contactNumber}`.toLowerCase().includes(search.toLowerCase()));
  const averageFor = (uid) => { const own = results.filter((result) => result.userId === uid); return own.length ? `${Math.round(own.reduce((sum, item) => sum + Number(item.percentage || 0), 0) / own.length)}%` : "—"; };
  return <div className="page-stack">
    <div className="page-heading"><div><span className="eyebrow">STUDENT ACCOUNTS</span><h1>Profile management</h1><p>Review student details and handle password assistance requests.</p></div><span className="directory-total"><Users size={17} /> {students.length} students</span></div>
    <div className="profile-management-tabs" role="tablist" aria-label="Profile management sections">
      <button type="button" role="tab" aria-selected={activeTab === "profiles"} className={activeTab === "profiles" ? "selected" : ""} onClick={() => setActiveTab("profiles")}><Users size={15} /> Student profiles</button>
      <button type="button" role="tab" aria-selected={activeTab === "requests"} className={activeTab === "requests" ? "selected" : ""} onClick={() => setActiveTab("requests")}><Mail size={15} /> Password reset requests <span>{resetRequests.filter((request) => request.status !== "resolved").length}</span></button>
    </div>
    {activeTab === "profiles"
      ? <section className="admin-table-card"><div className="admin-table-toolbar"><div><strong>Student directory</strong><span>Account and profile details, including quiz progress</span></div><div className="admin-table-filters"><label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students" /></label><select className="toolbar-select" value={grade} onChange={(event) => setGrade(event.target.value)}><option value="all">All grades</option>{gradeOptions.map((item) => <option key={item} value={item}>Grade {item}</option>)}</select></div></div>{loading ? <div className="table-loading"><LoaderCircle className="spin" /> Loading student profiles…</div> : filtered.length ? <div className="table-scroll"><table className="student-directory-table"><thead><tr><th>STUDENT</th><th>CLASS</th><th>SCHOOL</th><th>CITY</th><th>CONTACT</th><th>QUIZZES</th><th>AVERAGE</th><th>ACTIONS</th></tr></thead><tbody>{filtered.map((student) => { const own = results.filter((result) => result.userId === student.id); return <tr key={student.id}><td><button className="student-detail-trigger" onClick={() => setSelectedStudent(student)}><StudentAvatar student={student} /><span><strong>{student.name || "Student"}</strong><small>{student.email}</small></span></button></td><td><span className="grade-pill">Grade {student.grade}</span></td><td>{student.school || "—"}</td><td>{student.city || "—"}</td><td>{student.contactNumber || "—"}</td><td>{own.length}</td><td><span className="score-pill">{averageFor(student.id)}</span></td><td><button className="view-student-button" onClick={() => setSelectedStudent(student)}>View profile</button></td></tr>; })}</tbody></table></div> : <div className="empty-table"><span><Users size={25} /></span><strong>No students found</strong><p>{students.length ? "Try a different search or grade filter." : "New students will appear here once they sign up."}</p></div>}</section>
      : <section className="admin-table-card"><div className="admin-table-toolbar"><div><strong>Password reset requests</strong><span>Send Firebase reset emails, then mark the request resolved.</span></div></div>{loading ? <div className="table-loading"><LoaderCircle className="spin" /> Loading requests…</div> : resetRequests.length ? <div className="table-scroll"><table className="reset-requests-table"><thead><tr><th>ACCOUNT EMAIL</th><th>REQUESTED</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{resetRequests.map((request) => <tr key={request.id}><td><strong className="request-email">{request.email}</strong></td><td>{request.createdAt?.toDate ? request.createdAt.toDate().toLocaleString() : "—"}</td><td><span className={`request-status ${request.status}`}>{request.status === "pending" ? "Pending review" : request.status === "reset_sent" ? "Reset email sent" : "Resolved"}</span></td><td>{request.status === "pending" ? <button className="view-student-button reset-action" disabled={requestBusy === request.id} onClick={() => sendPasswordReset(request)}>{requestBusy === request.id ? <LoaderCircle className="spin" size={14} /> : <Mail size={14} />} Send reset email</button> : request.status === "reset_sent" ? <button className="view-student-button reset-action" disabled={requestBusy === request.id} onClick={() => markRequestResolved(request)}>{requestBusy === request.id ? <LoaderCircle className="spin" size={14} /> : <ClipboardCheck size={14} />} Mark resolved</button> : <span className="request-complete"><ClipboardCheck size={15} /> Done</span>}</td></tr>)}</tbody></table></div> : <div className="empty-table"><span><Mail size={25} /></span><strong>No reset requests</strong><p>New student requests will appear here for admin review.</p></div>}</section>}
    {selectedStudent && <StudentDetails student={selectedStudent} results={results.filter((result) => result.userId === selectedStudent.id)} onClose={() => setSelectedStudent(null)} />}
  </div>;
}

function StudentDetails({ student, results, onClose }) {
  const average = results.length ? `${Math.round(results.reduce((sum, item) => sum + Number(item.percentage || 0), 0) / results.length)}%` : "—";
  const fields = [
    { label: "Father’s name", value: student.fatherName, icon: Users },
    { label: "Father’s profession", value: student.fatherProfession, icon: Briefcase },
    { label: "Caste", value: student.caste, icon: UserRound },
    { label: "City", value: student.city, icon: MapPin },
    { label: "Nationality", value: student.nationality, icon: GraduationCap },
    { label: "Contact number", value: student.contactNumber, icon: Phone },
    { label: "Class / grade", value: `Grade ${student.grade || "—"}`, icon: GraduationCap },
    { label: "School", value: student.school, icon: BookOpen },
    { label: "Email", value: student.email, icon: FileText }
  ];
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="student-details-modal" role="dialog" aria-modal="true" aria-labelledby="student-details-title">
      <div className="modal-header"><div><span className="eyebrow">STUDENT RECORD</span><h2 id="student-details-title">Student profile</h2></div><button className="icon-button" aria-label="Close student profile" onClick={onClose}><X size={20} /></button></div>
      <div className="student-details-body">
        <div className="student-detail-hero"><StudentAvatar student={student} className="student-detail-avatar" /><div><h3>{student.name || "Student"}</h3><span>{student.school || "School not provided"}</span></div><div className="student-performance"><strong>{results.length}</strong><small>quizzes</small><strong>{average}</strong><small>average</small></div></div>
        <div className="student-details-grid">{fields.map(({ label, value, icon: Icon }) => <div className="student-detail-field" key={label}><span><Icon size={15} /></span><div><small>{label}</small><strong>{value || "Not provided"}</strong></div></div>)}</div>
      </div>
      <div className="admin-modal-footer"><button className="button-outline" onClick={onClose}>Close profile</button></div>
    </section>
  </div>;
}
