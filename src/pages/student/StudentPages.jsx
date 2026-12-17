import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  CirclePlay,
  Clock3,
  FileText,
  GraduationCap,
  Headphones,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  Palette,
  Play,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  X
} from "lucide-react";
import toast from "react-hot-toast";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { useAuth } from "../../context/AuthContext";
import ContentCard from "../../components/ContentCard";
import TextbookCard from "../../components/TextbookCard";
import {
  gradeOptions,
  getStudentProfile,
  listRecords,
  markLectureWatched,
  getStudentStats,
  gradeQuiz
} from "../../lib/data";
import {
  getDrivePreviewUrl,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  handleLocalImageError
} from "../../utils/mediaHelpers";
import { uploadProfileImage } from "../../utils/cloudinaryUpload";
import { withLoadingActivity } from "../../utils/loadingActivity";
import { bookGradeOptions, formatBookGrade } from "../../utils/gradeOptions";

function useRecords(collection, filters) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(filters || []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    listRecords(collection, filters || [])
      .then((items) => {
        if (active) setRecords(items);
      })
      .catch((error) => {
        console.error(`Unable to load ${collection}.`, error);
        toast.error(
          `Could not load ${collection}. Check your Firebase connection and permissions.`
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [collection, key]);
  return { records, loading, setRecords };
}

function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading bp-page-heading">
      <div>
        <span className="eyebrow bp-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function LoadingGrid({ count = 4 }) {
  return (
    <div className="card-grid">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="skeleton-card bp-skeleton-card">
          <div className="skeleton skeleton-image" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-short" />
        </div>
      ))}
    </div>
  );
}

function GradeSelect({ value, onChange, label = "Grade" }) {
  return (
    <label className="filter-field bp-filter-field">
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {gradeOptions.map((grade) => (
          <option key={grade} value={grade}>
            Grade {grade}
          </option>
        ))}
      </select>
    </label>
  );
}

function EmptyState({ icon: Icon = BookOpen, title, text }) {
  return (
    <div className="empty-state bp-empty-state">
      <span>
        <Icon size={25} />
      </span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ quizzes: 0, average: 0, lectures: 0 });
  const [statsLoading, setStatsLoading] = useState(true);
  const grade = Number(user?.grade || 1);
  const { records: books, loading: booksLoading } = useRecords("books", [
    ["grade", "==", grade]
  ]);
  const { records: lectures, loading: lecturesLoading } = useRecords(
    "lectures",
    [["grade", "==", grade]]
  );

  useEffect(() => {
    let active = true;
    getStudentStats(user.uid)
      .then((value) => {
        if (active) setStats(value);
      })
      .catch((error) => {
        console.error("Could not load learning statistics.", error);
        toast.error(
          error.code === "permission-denied"
            ? "Firestore denied access to learning stats. Deploy the latest firestore.rules to your Firebase project."
            : "Some learning statistics are unavailable."
        );
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.uid]);

  const statCards = [
    {
      label: "Textbooks",
      value: books.length,
      icon: BookOpen,
      detail: "for your grade",
      color: "mint"
    },
    {
      label: "Lessons watched",
      value: stats.lectures,
      icon: CirclePlay,
      detail: "keep it going",
      color: "lilac"
    },
    {
      label: "Quizzes completed",
      value: stats.quizzes,
      icon: Target,
      detail: "practice makes progress",
      color: "amber"
    },
    {
      label: "Average score",
      value: `${stats.average}%`,
      icon: Trophy,
      detail: "across your quizzes",
      color: "rose"
    }
  ];

  return (
    <div className="page-stack bp-student-page">
      <section className="welcome-banner bp-welcome-banner">
        <div className="welcome-copy">
          <span className="banner-kicker bp-kicker">
            <Sparkles size={14} /> YOUR LEARNING SPACE
          </span>
          <h1>
            Good to see you, {user?.name?.split(" ")[0] || "Learner"}
            <span>✦</span>
          </h1>
          <p>Ready to discover something new today?</p>
          <div className="welcome-pills">
            <span className="bp-pill">
              <GraduationCap size={15} /> Grade {grade}
            </span>
            <span className="bp-pill">
              <BookOpen size={15} /> BrightPath LMS
            </span>
          </div>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="art-ring ring-one" />
          <div className="art-ring ring-two" />
          <div className="art-book">
            <BookOpen size={43} />
          </div>
          <div className="art-star">✦</div>
          <div className="art-dot" />
        </div>
      </section>

      <section className="stats-grid">
        {statCards.map(({ label, value, icon: Icon, detail, color }) => (
          <article className="stat-card bp-stat-card" key={label}>
            <span className={`stat-icon ${color} bp-stat-icon`}>
              <Icon size={19} />
            </span>
            <div>
              <span className="stat-label">{label}</span>
              <strong>{statsLoading || booksLoading ? "—" : value}</strong>
              <small>{detail}</small>
            </div>
            <span className="stat-spark">↗</span>
          </article>
        ))}
      </section>

      <section className="section-block bp-section-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow bp-eyebrow">PICK UP WHERE YOU LEFT OFF</span>
            <h2>Continue learning</h2>
          </div>
          <Link className="text-link bp-link" to="/student/lectures">
            All lessons <ChevronRight size={16} />
          </Link>
        </div>
        {lecturesLoading ? (
          <LoadingGrid count={2} />
        ) : lectures.length ? (
          <div className="continue-grid">
            {lectures.slice(0, 2).map((lecture) => (
              <Link
                className="continue-card bp-continue-card"
                to="/student/lectures"
                key={lecture.id}
              >
                <img
                  src={
                    lecture.thumbnailUrl ||
                    getYouTubeThumbnailUrl(lecture.youtubeUrl)
                  }
                  alt=""
                  onError={handleLocalImageError}
                />
                <span className="continue-play bp-play-badge">
                  <Play size={16} fill="currentColor" />
                </span>
                <div>
                  <span className="subject-label">
                    {lecture.subject || "Lesson"} · Grade {lecture.grade}
                  </span>
                  <strong>{lecture.title}</strong>
                  <small>
                    <Clock3 size={13} /> {lecture.duration || "Video lesson"}
                  </small>
                </div>
                <ChevronRight className="continue-arrow" size={18} />
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Headphones}
            title="Your next lesson is waiting"
            text="New video lessons for your grade will show up here."
          />
        )}
      </section>

      <section className="section-block quick-section bp-section-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow bp-eyebrow">A GOOD PLACE TO START</span>
            <h2>Quick access</h2>
          </div>
        </div>
        <div className="quick-grid">
          <Link to="/student/books" className="quick-card quick-books bp-quick-card">
            <span className="quick-icon">
              <BookOpen size={20} />
            </span>
            <span>
              <strong>Browse textbooks</strong>
              <small>Explore books for all grades</small>
            </span>
            <ChevronRight size={18} />
          </Link>
          <Link
            to="/student/quizzes"
            className="quick-card quick-quizzes bp-quick-card"
          >
            <span className="quick-icon">
              <Target size={20} />
            </span>
            <span>
              <strong>Test your knowledge</strong>
              <small>Take a short practice quiz</small>
            </span>
            <ChevronRight size={18} />
          </Link>
          <Link
            to="/student/profile"
            className="quick-card quick-profile bp-quick-card"
          >
            <span className="quick-icon">
              <UserRound size={20} />
            </span>
            <span>
              <strong>Your learning profile</strong>
              <small>Keep your details up to date</small>
            </span>
            <ChevronRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}

export function BooksPage() {
  const { user } = useAuth();
  const [grade, setGrade] = useState(user?.grade === "ECE" ? "ECE" : Number(user?.grade || 1));
  const { records, loading } = useRecords("books", [["grade", "==", grade]]);
  const books = records.filter((book) => !book.isSampleLink);

  return (
    <div className="page-stack bp-student-page">
      <PageHeader
        eyebrow="THE BRIGHTPATH LIBRARY"
        title="Your textbooks"
        description="Browse textbooks organized from ECE through Grade 10."
        action={
          <div className="library-count bp-count-pill">
            <BookOpen size={17} /> {books.length}{" "}
            {books.length === 1 ? "book" : "books"}
          </div>
        }
      />
      <div className="filter-bar books-filter bp-filter-bar">
        <div className="filter-copy">
          <strong>Browse the library</strong>
          <span>Choose ECE or a grade to see its books</span>
        </div>
        <div
          className="grade-tabs"
          role="tablist"
          aria-label="Filter textbooks by grade"
        >
          {bookGradeOptions.map(({ value, tabLabel }) => (
            <button
              type="button"
              role="tab"
              aria-selected={grade === value}
              aria-label={formatBookGrade(value)}
              className={grade === value ? "grade-tab-active bp-tab-active" : "bp-tab"}
              onClick={() => setGrade(value)}
              key={value}
            >
              {tabLabel}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingGrid count={4} />
      ) : books.length ? (
        <div className="book-grid">
          {books.map((book) => <TextbookCard key={book.id} book={book} />)}
        </div>
      ) : (
        <EmptyState
          icon={BookOpen}
          title={`No books listed for ${formatBookGrade(grade)} yet`}
          text="Your teacher or administrator will add textbook links here."
        />
      )}

    </div>
  );
}

export function LecturesPage() {
  const { user } = useAuth();
  const [grade, setGrade] = useState(Number(user?.grade || 1));
  const [subject, setSubject] = useState("All subjects");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(null);
  const { records, loading } = useRecords("lectures", [["grade", "==", grade]]);
  const subjectNames = useMemo(
    () => [
      "All subjects",
      ...new Set(records.map((item) => item.subject).filter(Boolean))
    ],
    [records]
  );
  const filtered = records.filter(
    (item) =>
      (subject === "All subjects" || item.subject === subject) &&
      `${item.title} ${item.subject}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  const openLecture = async (lecture) => {
    setActive(lecture);
    try {
      await markLectureWatched(user.uid, lecture.id);
    } catch (error) {
      console.error("Unable to record lesson progress.", error);
      toast.error("Lesson opened, but your progress could not be saved.");
    }
  };

  return (
    <div className="page-stack bp-student-page">
      <PageHeader
        eyebrow="WATCH · UNDERSTAND · GROW"
        title="Video lessons"
        description="Clear, topic-wise lessons to help every idea click."
      />
      <div className="filter-bar lecture-filter bp-filter-bar">
        <div className="filter-copy">
          <strong>Find a lesson</strong>
          <span>Filter by grade, then choose a subject</span>
        </div>
        <GradeSelect
          value={grade}
          onChange={(value) => {
            setGrade(value);
            setSubject("All subjects");
          }}
          label="GRADE"
        />
        <label className="filter-field bp-filter-field">
          <span>SUBJECT</span>
          <select
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          >
            {subjectNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="search-field bp-search-field">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search lessons"
          />
        </label>
      </div>

      {loading ? (
        <LoadingGrid />
      ) : filtered.length ? (
        <div className="lecture-grid">
          {filtered.map((lecture) => (
            <ContentCard
              key={lecture.id}
              type="lecture"
              title={lecture.title}
              subject={lecture.subject}
              grade={lecture.grade}
              imageUrl={
                lecture.thumbnailUrl ||
                getYouTubeThumbnailUrl(lecture.youtubeUrl)
              }
              subtitle={lecture.duration || "Video lesson"}
              onAction={() => openLecture(lecture)}
              actionLabel="Watch lecture"
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CirclePlay}
          title="No lessons found"
          text="Try another grade or subject, or check back later for new lessons."
        />
      )}

      {active && (
        <div
          className="theater-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${active.title} video`}
        >
          <div className="theater-panel bp-modal">
            <div className="theater-top bp-modal-header">
              <div>
                <span className="eyebrow">
                  {active.subject} · GRADE {active.grade}
                </span>
                <h2>{active.title}</h2>
              </div>
              <button
                className="icon-button theater-close"
                onClick={() => setActive(null)}
                aria-label="Close video"
              >
                <X size={21} />
              </button>
            </div>
            <div className="video-frame">
              {getYouTubeEmbedUrl(active.youtubeUrl) ? (
                <iframe
                  src={`${getYouTubeEmbedUrl(active.youtubeUrl)}?rel=0`}
                  title={active.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div className="video-invalid">
                  This lesson doesn’t have a valid YouTube link yet.
                </div>
              )}
            </div>
            <div className="theater-notes">
              <span className="notes-icon">
                <FileText size={17} />
              </span>
              <div>
                <strong>Lesson notes</strong>
                <p>
                  {active.notes ||
                    active.description ||
                    "Follow along with the video and jot down the key ideas that stand out to you."}
                </p>
                {getDrivePreviewUrl(active.notesUrl) && (
                  <a
                    className="notes-download"
                    href={getDrivePreviewUrl(active.notesUrl)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open downloadable notes <ChevronRight size={14} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function QuizRunner({ quiz, onClose }) {
  const { user } = useAuth();
  const [answers, setAnswers] = useState({});
  const [seconds, setSeconds] = useState(
    Math.max(60, Number(quiz.timeLimit || 10) * 60)
  );
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [score, setScore] = useState(0);
  const [correctOptions, setCorrectOptions] = useState([]);
  const [autoSubmitAttempted, setAutoSubmitAttempted] = useState(false);
  const questions = quiz.questions || [];

  useEffect(() => {
    if (submitted || submitting) return undefined;
    const timer = window.setInterval(
      () => setSeconds((value) => (value > 0 ? value - 1 : 0)),
      1000
    );
    return () => window.clearInterval(timer);
  }, [submitted, submitting]);

  const submitQuiz = async () => {
    if (!questions.length || submitted || submitting) return;
    setSubmitting(true);
    try {
      const result = await gradeQuiz(
        quiz.id,
        questions.map((_, index) =>
          answers[index] === undefined ? -1 : Number(answers[index])
        ),
        user
      );
      setScore(Number(result.score));
      setCorrectOptions(result.correctOptions || []);
      setSubmitted(true);
    } catch (error) {
      console.error("Unable to grade this quiz.", error);
      toast.error(
        error.message || "Your answers could not be submitted. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (seconds === 0 && !submitted && !submitting && !autoSubmitAttempted) {
      setAutoSubmitAttempted(true);
      submitQuiz();
    }
  }, [seconds, submitted, submitting, autoSubmitAttempted]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div className="modal-backdrop quiz-backdrop">
      <section
        className="quiz-modal bp-modal"
        role="dialog"
        aria-modal="true"
        aria-label={quiz.title}
      >
        <div className="quiz-modal-top bp-modal-header">
          <div>
            <span className="eyebrow">
              {quiz.subject} · GRADE {quiz.grade}
            </span>
            <h2>{quiz.title}</h2>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close quiz"
          >
            <X size={20} />
          </button>
        </div>

        {!submitted ? (
          <>
            <div className={`quiz-timer ${seconds < 60 ? "timer-warning" : ""}`}>
              <Clock3 size={17} /> Time left{" "}
              <strong>
                {mins}:{secs}
              </strong>
            </div>
            <div className="quiz-progress-track">
              <span
                style={{
                  width: `${
                    questions.length
                      ? (Object.keys(answers).length / questions.length) * 100
                      : 0
                  }%`
                }}
              />
            </div>
            <div className="quiz-questions">
              {questions.map((question, index) => (
                <article
                  className="quiz-question"
                  key={`${index}-${question.question}`}
                >
                  <div className="question-title">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <strong>{question.question}</strong>
                  </div>
                  <div className="quiz-options">
                    {(question.options || []).map((option, optionIndex) => (
                      <button
                        className={`quiz-option ${
                          Number(answers[index]) === optionIndex
                            ? "option-selected bp-option-selected"
                            : ""
                        }`}
                        key={optionIndex}
                        onClick={() =>
                          setAnswers((current) => ({
                            ...current,
                            [index]: optionIndex
                          }))
                        }
                      >
                        <span className="option-letter">
                          {String.fromCharCode(65 + optionIndex)}
                        </span>
                        {option}
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <div className="quiz-footer">
              <span>
                {Object.keys(answers).length} of {questions.length} answered
              </span>
              <button
                className="button-primary bp-btn-yellow"
                disabled={submitting}
                onClick={submitQuiz}
              >
                {submitting ? "Grading…" : "Submit quiz"}{" "}
                {submitting ? (
                  <LoaderCircle size={16} className="spin" />
                ) : (
                  <ArrowRightIcon />
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="quiz-results">
            <span className="result-trophy">
              <Trophy size={30} />
            </span>
            <span className="eyebrow">QUIZ COMPLETE</span>
            <h3>
              {score === questions.length
                ? "Excellent work!"
                : "Look how far you’ve come."}
            </h3>
            <p>
              You got{" "}
              <strong>
                {score} out of {questions.length}
              </strong>{" "}
              correct
            </p>
            <div className="result-score">
              {questions.length ? Math.round((score / questions.length) * 100) : 0}
              <small>%</small>
            </div>
            <div className="answer-review">
              {questions.map((question, index) => (
                <div
                  key={index}
                  className={
                    Number(answers[index]) === Number(correctOptions[index])
                      ? "review-correct"
                      : "review-wrong"
                  }
                >
                  <span>
                    {Number(answers[index]) === Number(correctOptions[index]) ? (
                      <Check size={15} />
                    ) : (
                      <X size={15} />
                    )}
                  </span>
                  <div>
                    <strong>{question.question}</strong>
                    <small>
                      Your answer:{" "}
                      {question.options?.[answers[index]] ?? "Not answered"}
                      {Number(answers[index]) !== Number(correctOptions[index]) &&
                        ` · Correct: ${question.options?.[correctOptions[index]]}`}
                    </small>
                  </div>
                </div>
              ))}
            </div>
            <button
              className="button-primary bp-btn-yellow result-done"
              onClick={onClose}
            >
              Back to quizzes <ArrowRightIcon />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function ArrowRightIcon() {
  return <ChevronRight size={17} />;
}

export function QuizzesPage() {
  const { user } = useAuth();
  const [grade, setGrade] = useState(Number(user?.grade || 1));
  const [subject, setSubject] = useState("All subjects");
  const [active, setActive] = useState(null);
  const { records, loading } = useRecords("quizzes", [["grade", "==", grade]]);
  const subjectNames = useMemo(
    () => [
      "All subjects",
      ...new Set(records.map((item) => item.subject).filter(Boolean))
    ],
    [records]
  );
  const quizzes = records.filter(
    (quiz) => subject === "All subjects" || quiz.subject === subject
  );

  return (
    <div className="page-stack bp-student-page">
      <PageHeader
        eyebrow="PRACTISE MAKES PROGRESS"
        title="Quizzes"
        description="A little practice helps new ideas stay with you."
      />
      <div className="filter-bar bp-filter-bar">
        <div className="filter-copy">
          <strong>Find a quiz</strong>
          <span>Choose your grade and subject</span>
        </div>
        <GradeSelect
          value={grade}
          onChange={(value) => {
            setGrade(value);
            setSubject("All subjects");
          }}
        />
        <label className="filter-field bp-filter-field">
          <span>SUBJECT</span>
          <select
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          >
            {subjectNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <LoadingGrid />
      ) : quizzes.length ? (
        <div className="quiz-grid">
          {quizzes.map((quiz) => (
            <ContentCard
              key={quiz.id}
              type="quiz"
              title={quiz.title}
              subject={quiz.subject}
              grade={quiz.grade}
              imageUrl="/assets/default-cover.svg"
              subtitle={`${quiz.questions?.length || 0} questions · ${
                quiz.timeLimit || 10
              } min`}
              onAction={() => setActive(quiz)}
              actionLabel="Start quiz"
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Target}
          title="No quizzes available just yet"
          text="New practice quizzes will appear here as soon as they’re ready."
        />
      )}

      {active && <QuizRunner quiz={active} onClose={() => setActive(null)} />}
    </div>
  );
}

export function ProfilePage() {
  const { user, updateProfile, updateProfilePhoto, resetPassword } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    fatherName: user?.fatherName || "",
    fatherProfession: user?.fatherProfession || "",
    caste: user?.caste || "",
    city: user?.city || "",
    nationality: user?.nationality || "Pakistani",
    contactNumber: user?.contactNumber || "",
    grade: user?.grade || 1,
    school: user?.school || "",
    photoURL: user?.photoURL || ""
  });
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const photoInput = useRef(null);

  const profileCardText = [
    `Student Full Name: ${form.name || "Not provided"}`,
    `Father's Full Name: ${form.fatherName || "Not provided"}`,
    `Father's Profession: ${form.fatherProfession || "Not provided"}`,
    `Caste: ${form.caste || "Not provided"}`,
    `City: ${form.city || "Not provided"}`,
    `Nationality: ${form.nationality || "Not provided"}`,
    `Contact Number (+92): ${form.contactNumber || "Not provided"}`,
    `Class / Grade: Grade ${form.grade || "—"}`,
    `School Name: ${form.school || "Not provided"}`,
    `Email Address: ${user?.email || "Not provided"}`
  ].join("\n");

  const setField = (field, value) => {
    setSaved(false);
    setForm((current) => ({ ...current, [field]: value }));
  };

  const choosePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    try {
      const photoURL = await withLoadingActivity(
        "Uploading profile photo...",
        async () => {
          const uploadedPhotoURL = await uploadProfileImage(file);
          await updateProfilePhoto(uploadedPhotoURL);
          return uploadedPhotoURL;
        }
      );
      setField("photoURL", photoURL);
      toast.success("Profile photo updated.");
    } catch (error) {
      toast.error(error.message || "Unable to prepare this photo.");
    } finally {
      setPhotoBusy(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const requiredFields = [
      "name",
      "fatherName",
      "fatherProfession",
      "caste",
      "city",
      "nationality",
      "contactNumber",
      "school"
    ];
    if (requiredFields.some((field) => !form[field].trim())) {
      toast.error("Complete all student information fields before saving.");
      return;
    }
    if (!/^\+923\d{9}$/.test(form.contactNumber.replace(/[\s-]/g, ""))) {
      toast.error("Enter a Pakistani mobile number in +92 3XX XXXXXXX format.");
      return;
    }
    setBusy(true);
    try {
      await withLoadingActivity("Saving student profile...", () =>
        updateProfile(form)
      );
      setSaved(true);
      toast.success("Your student profile has been updated.");
    } catch (error) {
      console.error("Could not update profile.", error);
      toast.error(error.message || "Unable to update your profile.");
    } finally {
      setBusy(false);
    }
  };

  const sendReset = async () => {
    try {
      await resetPassword(user.email);
      toast.success(
        "Password reset instructions have been sent to your email."
      );
    } catch (error) {
      toast.error(error.message || "Could not send password reset email.");
    }
  };

  const textField = (field, label, placeholder = "") => (
    <label key={field}>
      {label}
      <input
        required
        value={form[field]}
        onChange={(event) => setField(field, event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );

  return (
    <div className="page-stack bp-student-page">
      <PageHeader
        eyebrow="YOUR ACCOUNT"
        title="My profile"
        description="Complete your student details so your school can support your learning."
      />
      <div className="profile-layout">
        <aside className="profile-summary bp-card">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar-large bp-avatar-ring">
              {form.photoURL ? (
                <img
                  src={form.photoURL}
                  alt={`${form.name || "Student"} profile`}
                  onError={(event) => {
                    event.currentTarget.src = "/assets/default-cover.svg";
                  }}
                />
              ) : (
                <span>{form.name.slice(0, 1).toUpperCase() || "S"}</span>
              )}
            </div>
            <button
              className="photo-upload-button bp-btn-yellow"
              type="button"
              onClick={() => photoInput.current?.click()}
              disabled={photoBusy}
              aria-label={
                photoBusy ? "Uploading profile photo" : "Change profile photo"
              }
              title={photoBusy ? "Uploading photo" : "Change profile photo"}
            >
              {photoBusy ? (
                <LoaderCircle className="spin" size={17} />
              ) : (
                <Camera size={17} />
              )}
            </button>
            <input
              ref={photoInput}
              className="visually-hidden-file"
              type="file"
              accept="image/*"
              onChange={choosePhoto}
              aria-label="Choose a profile photo"
            />
          </div>
          <div className="profile-summary-content">
            <h2>{form.name || "Your name"}</h2>
            <p>
              <Mail size={21} /> {user?.email}
            </p>
            <span className="profile-grade bp-pill">
              <GraduationCap size={19} /> Grade {form.grade} student
            </span>
          </div>
          <div className="profile-qr">
            <QRCodeSVG
              value={profileCardText}
              size={220}
              level="M"
              includeMargin
              bgColor="#ffffff"
              fgColor="#005b0c"
              title="Student profile details QR code"
            />
            <strong>Student profile</strong>
            <small>Scan for student details</small>
          </div>
        </aside>

        <section className="profile-form-card bp-card">
          <div className="profile-form-heading">
            <span className="form-icon bp-icon-badge">
              <UserRound size={19} />
            </span>
            <div>
              <h2>Student information</h2>
              <p>
                Complete each field so your school can identify and contact you.
              </p>
            </div>
          </div>
          <form onSubmit={submit} className="profile-form">
            {textField(
              "name",
              "Student full name",
              "As shown in school records"
            )}
            {textField("fatherName", "Father’s full name")}
            {textField("fatherProfession", "Father’s profession")}
            {textField("caste", "Caste")}
            {textField("city", "City")}
            {textField("nationality", "Nationality", "Pakistani")}
            <label>
              Contact number (+92)
              <input
                required
                type="tel"
                inputMode="tel"
                value={form.contactNumber}
                onChange={(event) => setField("contactNumber", event.target.value)}
                placeholder="+92 300 1234567"
              />
            </label>
            <label>
              Class / grade
              <select
                required
                value={form.grade}
                onChange={(event) => setField("grade", Number(event.target.value))}
              >
                {gradeOptions.map((grade) => (
                  <option key={grade} value={grade}>
                    Grade {grade}
                  </option>
                ))}
              </select>
            </label>
            {textField("school", "School name")}
            <label>
              Email address
              <input value={user?.email || ""} readOnly disabled />
              <small>Your sign-in email can’t be changed here.</small>
            </label>
            <button
              className="button-primary bp-btn-yellow profile-save"
              disabled={busy || photoBusy}
              type="submit"
            >
              {busy ? "Saving…" : saved ? "Changes saved" : "Save student profile"}{" "}
              {saved ? <Check size={17} /> : <ChevronRight size={17} />}
            </button>
          </form>
          <div className="password-reset-row">
            <span className="reset-icon">
              <LockKeyhole size={17} />
            </span>
            <div>
              <strong>Password & security</strong>
              <small>We’ll email you a secure password reset link.</small>
            </div>
            <button onClick={sendReset}>
              Reset password <ChevronRight size={15} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export function SharedStudentProfilePage() {
  const { uid } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setProfile(null);
    setError("");
    if (user.uid !== uid && user.role !== "admin") {
      setError(
        "This private profile can only be viewed by its student or an administrator."
      );
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    getStudentProfile(uid)
      .then((record) => {
        if (!active) return;
        if (!record || record.role !== "student")
          setError("Student profile not found.");
        else setProfile(record);
      })
      .catch((loadError) => {
        console.error("Could not load the private student profile.", loadError);
        if (active)
          setError(
            loadError.message || "Unable to load this private student profile."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid, user.uid, user.role]);

  if (loading)
    return (
      <div className="page-stack bp-student-page">
        <PageHeader
          eyebrow="PRIVATE QR PROFILE"
          title="Loading student profile"
          description="Please wait while the profile is retrieved."
        />
      </div>
    );

  if (error)
    return (
      <div className="page-stack bp-student-page">
        <PageHeader
          eyebrow="PRIVATE QR PROFILE"
          title="Profile unavailable"
          description={error}
        />
        <Link
          className="button-outline qr-profile-back"
          to={user.role === "admin" ? "/admin/students" : "/student/profile"}
        >
          Back to my profile
        </Link>
      </div>
    );

  const fields = [
    ["Student full name", profile.name],
    ["Father’s full name", profile.fatherName],
    ["Father’s profession", profile.fatherProfession],
    ["Caste", profile.caste],
    ["City", profile.city],
    ["Nationality", profile.nationality],
    ["Contact number (+92)", profile.contactNumber],
    ["Class / grade", `Grade ${profile.grade || "—"}`],
    ["School name", profile.school],
    ["Email address", profile.email]
  ];

  return (
    <div className="page-stack bp-student-page">
      <PageHeader
        eyebrow="PRIVATE QR PROFILE"
        title="Student profile"
        description="This record is visible only to this student and authorized administrators."
      />
      <section className="qr-profile-card bp-card">
        <div className="qr-profile-hero">
          <div className="qr-profile-avatar bp-avatar-ring">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={`${profile.name || "Student"} profile`}
                onError={(event) => {
                  event.currentTarget.src = "/assets/default-cover.svg";
                }}
              />
            ) : (
              <span>{(profile.name || "S").slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div>
            <h2>{profile.name || "Student"}</h2>
            <span className="profile-grade bp-pill">
              <GraduationCap size={17} /> Grade {profile.grade || "—"} student
            </span>
          </div>
        </div>
        <div className="qr-profile-fields">
          {fields.map(([label, value]) => (
            <div className="qr-profile-field" key={label}>
              <small>{label}</small>
              <strong>{value || "Not provided"}</strong>
            </div>
          ))}
        </div>
        <Link
          className="button-outline qr-profile-back"
          to={user.role === "admin" ? "/admin/students" : "/student/profile"}
        >
          Back to profile
        </Link>
      </section>
    </div>
  );
}

export function StudentSettingsPage() {
  const { user, updateProfile, resetPassword, logout } = useAuth();

  const [prefs, setPrefs] = useState({
    defaultGrade: Number(user?.grade || 1),
    compactSidebarButtons: user?.preferences?.compactSidebarButtons ?? true,
    collapseSidebarByDefault: user?.preferences?.collapseSidebarByDefault ?? false,
    yellowBorders: user?.preferences?.yellowBorders ?? true,
    lessonReminders: user?.preferences?.lessonReminders ?? true,
    quizTimerAlert: user?.preferences?.quizTimerAlert ?? true,
    showGradeBadges: user?.preferences?.showGradeBadges ?? true
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const applyLiveAppearance = (nextPrefs) => {
    document.body.classList.toggle(
      "bp-compact-buttons",
      Boolean(nextPrefs.compactSidebarButtons)
    );
    document.body.classList.toggle(
      "bp-no-yellow-border",
      !nextPrefs.yellowBorders
    );
    if (typeof nextPrefs.collapseSidebarByDefault === "boolean") {
      document.body.classList.toggle(
        "sidebar-is-collapsed",
        Boolean(nextPrefs.collapseSidebarByDefault)
      );
    }
  };

  const togglePref = (key) => {
    setSaved(false);
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      applyLiveAppearance(next);
      return next;
    });
  };

  const handleGradeChange = (event) => {
    const newGrade = Number(event.target.value);
    setSaved(false);
    setPrefs((prev) => ({ ...prev, defaultGrade: newGrade }));
  };

  const handleSaveSettings = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await withLoadingActivity("Saving student settings...", async () => {
        if (typeof updateProfile === "function") {
          await updateProfile({
            grade: prefs.defaultGrade,
            preferences: {
              compactSidebarButtons: prefs.compactSidebarButtons,
              collapseSidebarByDefault: prefs.collapseSidebarByDefault,
              yellowBorders: prefs.yellowBorders,
              lessonReminders: prefs.lessonReminders,
              quizTimerAlert: prefs.quizTimerAlert,
              showGradeBadges: prefs.showGradeBadges
            }
          });
        }
      });
      applyLiveAppearance(prefs);
      setSaved(true);
      toast.success("Student settings saved.");
    } catch (error) {
      console.error("Unable to save settings.", error);
      toast.error(error.message || "Could not save your settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (!user?.email) {
      toast.error("No email address found for this account.");
      return;
    }
    setResetBusy(true);
    try {
      await resetPassword(user.email);
      toast.success("Password reset email sent.");
    } catch (error) {
      toast.error(error.message || "Could not send password reset email.");
    } finally {
      setResetBusy(false);
    }
  };

  const handleLogoutClick = async () => {
    try {
      if (typeof logout === "function") {
        await logout();
      } else {
        toast("Sign out triggered.");
      }
    } catch (error) {
      toast.error(error.message || "Unable to sign out.");
    }
  };

  return (
    <div className="page-stack bp-student-page bp-settings-page">
      <PageHeader
        eyebrow="STUDENT PREFERENCES"
        title="Student settings"
        description="Manage your learning grade, portal appearance, notifications, and account security."
      />

      <form className="bp-settings-grid" onSubmit={handleSaveSettings}>
        <section className="bp-settings-card">
          <div className="bp-settings-card-head">
            <span className="bp-settings-icon">
              <GraduationCap size={18} />
            </span>
            <div>
              <h2>Learning & grade</h2>
              <p>Set your default grade and study experience.</p>
            </div>
          </div>
          <div className="bp-settings-body">
            <label className="bp-field">
              <span>Default class / grade</span>
              <select value={prefs.defaultGrade} onChange={handleGradeChange}>
                {gradeOptions.map((g) => (
                  <option key={g} value={g}>
                    Grade {g}
                  </option>
                ))}
              </select>
            </label>
            <div className="bp-switch-row">
              <div>
                <strong>Show grade tags on cards</strong>
                <small>
                  Display grade labels on textbooks, lessons, and quizzes.
                </small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showGradeBadges}
                className={`bp-switch ${prefs.showGradeBadges ? "is-on" : ""}`}
                onClick={() => togglePref("showGradeBadges")}
              >
                <span className="bp-switch-thumb" />
              </button>
            </div>
          </div>
        </section>

        <section className="bp-settings-card">
          <div className="bp-settings-card-head">
            <span className="bp-settings-icon">
              <Palette size={18} />
            </span>
            <div>
              <h2>Dashboard & navbar look</h2>
              <p>Match the deep green & yellow admin panel styling.</p>
            </div>
          </div>
          <div className="bp-settings-body">
            <div className="bp-switch-row">
              <div>
                <strong>Compact sidebar buttons</strong>
                <small>Keep navigation buttons neat and compact.</small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.compactSidebarButtons}
                className={`bp-switch ${
                  prefs.compactSidebarButtons ? "is-on" : ""
                }`}
                onClick={() => togglePref("compactSidebarButtons")}
              >
                <span className="bp-switch-thumb" />
              </button>
            </div>
            <div className="bp-switch-row">
              <div>
                <strong>Yellow accent borders</strong>
                <small>
                  Show golden-yellow borders on cards, active items, and sidebar.
                </small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.yellowBorders}
                className={`bp-switch ${prefs.yellowBorders ? "is-on" : ""}`}
                onClick={() => togglePref("yellowBorders")}
              >
                <span className="bp-switch-thumb" />
              </button>
            </div>
            <div className="bp-switch-row">
              <div>
                <strong>Collapse sidebar by default</strong>
                <small>Start with icon-only sidebar mode on load.</small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.collapseSidebarByDefault}
                className={`bp-switch ${
                  prefs.collapseSidebarByDefault ? "is-on" : ""
                }`}
                onClick={() => togglePref("collapseSidebarByDefault")}
              >
                <span className="bp-switch-thumb" />
              </button>
            </div>
          </div>
        </section>

        <section className="bp-settings-card">
          <div className="bp-settings-card-head">
            <span className="bp-settings-icon">
              <Bell size={18} />
            </span>
            <div>
              <h2>Notifications & study alerts</h2>
              <p>Control helpful reminders during learning.</p>
            </div>
          </div>
          <div className="bp-settings-body">
            <div className="bp-switch-row">
              <div>
                <strong>New lesson reminders</strong>
                <small>Notify when new video lessons or books are added.</small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.lessonReminders}
                className={`bp-switch ${prefs.lessonReminders ? "is-on" : ""}`}
                onClick={() => togglePref("lessonReminders")}
              >
                <span className="bp-switch-thumb" />
              </button>
            </div>
            <div className="bp-switch-row">
              <div>
                <strong>Quiz 1-minute timer alert</strong>
                <small>
                  Highlight the timer when less than one minute remains.
                </small>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.quizTimerAlert}
                className={`bp-switch ${prefs.quizTimerAlert ? "is-on" : ""}`}
                onClick={() => togglePref("quizTimerAlert")}
              >
                <span className="bp-switch-thumb" />
              </button>
            </div>
          </div>
        </section>

        <section className="bp-settings-card">
          <div className="bp-settings-card-head">
            <span className="bp-settings-icon">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h2>Account & security</h2>
              <p>
                Signed in as <strong>{user?.email || "Student"}</strong>.
              </p>
            </div>
          </div>
          <div className="bp-settings-body">
            <div className="bp-security-row">
              <div>
                <strong>
                  <KeyRound size={15} /> Reset account password
                </strong>
                <small>
                  Receive a password reset link on your registered email.
                </small>
              </div>
              <button
                type="button"
                className="bp-btn-outline-green"
                onClick={handleResetPassword}
                disabled={resetBusy}
              >
                {resetBusy ? "Sending…" : "Send reset link"}{" "}
                <ChevronRight size={15} />
              </button>
            </div>
            <div className="bp-security-row">
              <div>
                <strong>
                  <LockKeyhole size={15} /> Session control
                </strong>
                <small>Sign out of your student portal on this device.</small>
              </div>
              <button
                type="button"
                className="bp-btn-logout"
                onClick={handleLogoutClick}
              >
                <LogOut size={15} /> Logout
              </button>
            </div>
          </div>
        </section>

        <div className="bp-settings-savebar">
          <span className="bp-save-hint">
            <SlidersHorizontal size={15} /> Changes apply to your student account.
          </span>
          <button
            type="submit"
            className="bp-btn-yellow bp-save-btn"
            disabled={saving}
          >
            {saving ? "Saving…" : saved ? "Settings saved" : "Save settings"}
            {saved ? <Check size={17} /> : <ChevronRight size={17} />}
          </button>
        </div>
      </form>
    </div>
  );
}
