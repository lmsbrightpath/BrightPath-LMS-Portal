import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AlignLeft, BookOpen, ChevronRight, LayoutDashboard,
  LogOut, Moon, PlayCircle, Settings2, ShieldCheck, Sun, Users, X, ClipboardList, UserRound,
  Trophy, CreditCard
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const studentLinks = [
  { to: "/student/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/student/books", label: "My textbooks", icon: BookOpen },
  { to: "/student/lectures", label: "Video lessons", icon: PlayCircle },
  { to: "/student/quizzes", label: "Quizzes", icon: ClipboardList },
  { to: "/student/results", label: "Results", icon: Trophy },
  { to: "/student/payments", label: "Payments", icon: CreditCard },
  { to: "/student/profile", label: "My profile", icon: Settings2 }
];
const adminLinks = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/books", label: "Manage books", icon: BookOpen },
  { to: "/admin/lectures", label: "Video lessons", icon: PlayCircle },
  { to: "/admin/quizzes", label: "Quiz library", icon: ClipboardList },
  { to: "/admin/results", label: "Results management", icon: Trophy },
  { to: "/admin/payments", label: "Payment management", icon: CreditCard },
  { to: "/admin/students", label: "Profile management", icon: Users }
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));
  const [adminSidebarCollapsed, setAdminSidebarCollapsed] = useState(() => localStorage.getItem("brightpath-admin-sidebar") === "collapsed");
  const [studentSidebarCollapsed, setStudentSidebarCollapsed] = useState(() => localStorage.getItem("brightpath-student-sidebar") === "collapsed");
  const admin = user?.role === "admin";
  const links = admin ? adminLinks : studentLinks;
  const pageTitle = links.find((item) => location.pathname === item.to)?.label ||
    (location.pathname.startsWith("/student/profile-card/") ? "Student profile" : "Learning space");

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!profileMenuRef.current?.contains(event.target)) setProfileMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        profileMenuRef.current?.querySelector(".profile-chip")?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileMenuOpen]);

  const toggleTheme = () => {
    const enabled = !dark;
    document.documentElement.classList.toggle("dark", enabled);
    localStorage.setItem("brightpath-theme", enabled ? "dark" : "light");
    setDark(enabled);
  };
  const signOut = async () => {
    try { await logout(); navigate("/login"); }
    catch (error) { toast.error(error.message || "Unable to log out."); }
  };
  const toggleAdminSidebar = () => {
    const collapsed = !adminSidebarCollapsed;
    localStorage.setItem("brightpath-admin-sidebar", collapsed ? "collapsed" : "expanded");
    setAdminSidebarCollapsed(collapsed);
  };
  const toggleStudentSidebar = () => {
    const collapsed = !studentSidebarCollapsed;
    localStorage.setItem("brightpath-student-sidebar", collapsed ? "collapsed" : "expanded");
    setStudentSidebarCollapsed(collapsed);
  };

  return (
    <div className={`app-shell ${admin ? "admin-shell" : "student-shell"} ${admin && adminSidebarCollapsed ? "admin-shell-collapsed" : ""} ${!admin && studentSidebarCollapsed ? "student-shell-collapsed" : ""}`}>
      {drawerOpen && <button className="drawer-scrim" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />}
      <aside className={`sidebar ${drawerOpen ? "sidebar-open" : ""}`}>
        {admin && <button type="button" className="admin-sidebar-toggle" onClick={toggleAdminSidebar} aria-label={adminSidebarCollapsed ? "Expand admin sidebar" : "Collapse admin sidebar"} aria-expanded={!adminSidebarCollapsed} title={adminSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} />}
        {!admin && <button type="button" className="student-sidebar-toggle" onClick={toggleStudentSidebar} aria-label={studentSidebarCollapsed ? "Expand student sidebar" : "Collapse student sidebar"} aria-expanded={!studentSidebarCollapsed} title={studentSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} />}
        <Link to={admin ? "/admin" : "/student/dashboard"} className="brand-lockup" onClick={() => setDrawerOpen(false)}>
          <img className="sidebar-brand-logo" src="/assets/logo1.png" alt="BrightPath LMS logo" />
          <span><strong>BrightPath LMS</strong>{admin && <small>Admin Panel</small>}</span>
          <button type="button" className="drawer-close" aria-label="Close menu" onClick={(event) => { event.preventDefault(); setDrawerOpen(false); }}><X size={20} /></button>
        </Link>
        <div className="sidebar-label">{admin ? "ADMIN" : "STUDENT"}</div>
        <nav className="side-nav">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setDrawerOpen(false)} aria-label={admin || (!admin && studentSidebarCollapsed) ? label : undefined} title={admin && adminSidebarCollapsed ? label : undefined} data-tooltip={label} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
              <Icon size={19} strokeWidth={1.9} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-sparkle">✦</div>
            <strong>{admin ? "Keep learning accessible" : "Little steps, big progress"}</strong>
            <p>{admin ? "Curate quality lessons for every learner." : "Your next great idea is one lesson away."}</p>
            {!admin && <Link to="/student/lectures" className="help-link">Explore lessons <ChevronRight size={14} /></Link>}
          </div>
          <div className="sidebar-footer"><ShieldCheck size={14} /> BrightPath learning curriculum</div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setDrawerOpen(true)}><AlignLeft size={21} /></button>
            <div className="breadcrumb"><span>{admin ? "Administration" : "Learning space"}</span><ChevronRight size={14} /><strong>{pageTitle}</strong></div>
          </div>
          <div className="topbar-actions">
            {admin && <span className="admin-topbar-badge">BrightPath Admin</span>}
            <button className="icon-button theme-toggle" aria-label="Toggle dark mode" onClick={toggleTheme}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <div className="profile-menu-wrap" ref={profileMenuRef}>
              <button
                type="button"
                className="profile-chip"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-controls="profile-account-menu"
                aria-label={`Account options for ${user?.name || (admin ? "Admin" : "Student")}`}
                title="Open account options"
              >
                <span className="avatar">{admin ? <img className="admin-avatar-image" src="/assets/admin-logo.jpg" alt="" /> : <>{(user?.name || "S").slice(0, 1).toUpperCase()}{user?.photoURL && <img src={user.photoURL} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />}</>}</span>
                <span className="profile-chip-text"><strong>{user?.name || (admin ? "Admin" : "Student")}</strong><small>{admin ? "Administrator" : `Grade ${user?.grade || 1} student`}</small></span>
              </button>
              {profileMenuOpen && (
                <div id="profile-account-menu" className="profile-menu" role="menu" aria-label="Account options">
                  <Link
                    to={admin ? "/admin" : "/student/profile"}
                    className="profile-menu-item"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                  >
                    <UserRound size={17} /> Profile
                  </Link>
                  <button
                    type="button"
                    className="profile-menu-item"
                    role="menuitem"
                    onClick={() => { setProfileMenuOpen(false); signOut(); }}
                  >
                    <LogOut size={17} /> Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="content-area"><Outlet /></div>
      </main>
    </div>
  );
}
