import { useEffect, useMemo, useState } from "react";
import {
  Activity, BriefcaseBusiness, Building2, ChartNoAxesCombined, CheckCircle2,
  ChevronRight, CircleUserRound, FileText, GraduationCap, LayoutDashboard,
  LogOut, Menu, Plus, Search, Settings, ShieldCheck, Users, X, Upload,
  MapPin, CalendarDays, IndianRupee, Clock3, Bell, ArrowUpRight
} from "lucide-react";
import { api, assetUrl } from "./api";

const statuses = ["Applied", "Under Review", "Shortlisted", "Interview", "Selected", "Rejected"];
const emptyJob = {
  title: "", company: "", location: "", description: "", requirements: "",
  eligibleDepartments: "", minCgpa: "0", graduationYear: "",
  packageLpa: "0", employmentType: "Full-time", deadline: ""
};

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("placement_token"));
  const [authMode, setAuthMode] = useState("login");
  const [page, setPage] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(Boolean(token));
  const [toast, setToast] = useState("");
  const [profile, setProfile] = useState({});
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [search, setSearch] = useState("");
  const [jobModal, setJobModal] = useState(false);
  const [jobForm, setJobForm] = useState(emptyJob);
  const [saving, setSaving] = useState(false);

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  };

  const logout = () => {
    localStorage.removeItem("placement_token");
    setToken(null); setUser(null); setPage("overview");
  };

  async function loadData(currentUser = user) {
    if (!currentUser) return;
    try {
      const profileData = await api("/users/profile");
      setProfile(profileData.user);
      if (currentUser.role === "student") {
        const [jobData, appData] = await Promise.all([api("/jobs"), api("/applications/mine")]);
        setJobs(jobData.jobs); setApplications(appData.applications);
      } else {
        const [jobData, appData] = await Promise.all([api("/jobs?status=all"), api("/applications/managed")]);
        setJobs(jobData.jobs); setApplications(appData.applications);
        if (currentUser.role === "admin") {
          const [statsData, userData] = await Promise.all([api("/admin/stats"), api("/users")]);
          setStats(statsData.stats); setUsers(userData.users);
        }
      }
    } catch (error) { notify(error.message); }
  }

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    api("/auth/me").then(({ user: current }) => {
      setUser(current);
      return loadData(current);
    }).catch(() => logout()).finally(() => setLoading(false));
  }, [token]);

  const navItems = useMemo(() => {
    if (!user) return [];
    const common = [{ id: "overview", label: "Overview", icon: LayoutDashboard }];
    if (user.role === "student") return [
      ...common,
      { id: "jobs", label: "Find opportunities", icon: BriefcaseBusiness },
      { id: "applications", label: "My applications", icon: FileText },
      { id: "profile", label: "My profile", icon: CircleUserRound }
    ];
    if (user.role === "recruiter") return [
      ...common,
      { id: "jobs", label: "My job posts", icon: BriefcaseBusiness },
      { id: "applicants", label: "Applicants", icon: Users },
      { id: "profile", label: "Company profile", icon: Building2 }
    ];
    return [
      ...common,
      { id: "jobs", label: "All job posts", icon: BriefcaseBusiness },
      { id: "applicants", label: "Applications", icon: Users },
      { id: "users", label: "Manage users", icon: ShieldCheck }
    ];
  }, [user]);

  if (loading) return <div className="loading-screen"><div className="loader" /><p>Preparing your workspace...</p></div>;
  if (!user) return <AuthScreen mode={authMode} setMode={setAuthMode} onSuccess={(result) => {
    localStorage.setItem("placement_token", result.token);
    setToken(result.token); setUser(result.user);
    notify("Welcome to CampusBridge!");
  }} />;

  const isStudent = user.role === "student";
  const isRecruiter = user.role === "recruiter";
  const title = navItems.find(item => item.id === page)?.label || "Overview";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={22} /></div>
          <div><strong>CampusBridge</strong><span>PLACEMENT PORTAL</span></div>
          <button className="icon-btn mobile-close" onClick={() => setSidebarOpen(false)}><X size={18}/></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {navItems.map(item => {
            const Icon = item.icon;
            return <button key={item.id} className={`nav-link ${page === item.id ? "active" : ""}`}
              onClick={() => { setPage(item.id); setSidebarOpen(false); }}>
              <Icon size={18}/><span>{item.label}</span>{page === item.id && <ChevronRight size={15} className="nav-chevron"/>}
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><Activity size={17}/></div>
            <strong>Need assistance?</strong>
            <p>Contact your placement cell for support.</p>
          </div>
          <div className="sidebar-user">
            <div className="avatar">{initials(user.name)}</div>
            <div className="sidebar-user-info"><strong>{user.name}</strong><span>{capitalize(user.role)}</span></div>
            <button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn mobile-menu" onClick={() => setSidebarOpen(true)}><Menu size={20}/></button>
            <div><div className="breadcrumb">Workspace <span>/</span> {title}</div><h1>{title}</h1></div>
          </div>
          <div className="topbar-right">
            <div className="session-chip"><span className="online-dot"/> Academic workspace</div>
            <button className="notification-btn" title="Notifications"><Bell size={18}/><i/></button>
            <div className="avatar avatar-small">{initials(user.name)}</div>
          </div>
        </header>

        <div className="content">
          {page === "overview" && <Overview user={user} jobs={jobs} applications={applications} stats={stats} onNavigate={setPage} />}
          {page === "jobs" && <JobsPage user={user} jobs={jobs} search={search} setSearch={setSearch}
            onApply={async id => { try { await api(`/applications/${id}`, { method: "POST" }); notify("Application submitted successfully."); await loadData(); } catch(e) { notify(e.message); } }}
            onCreate={() => { setJobForm(emptyJob); setJobModal(true); }}
            onRefresh={loadData} notify={notify}/>}
          {page === "applications" && <ApplicationsPage applications={applications} />}
          {page === "applicants" && <ApplicantsPage applications={applications} onStatus={async (id, status) => {
            try { await api(`/applications/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); notify("Application status updated."); await loadData(); }
            catch(e) { notify(e.message); }
          }} />}
          {page === "profile" && <ProfilePage profile={profile} setProfile={setProfile} notify={notify} onSaved={loadData} />}
          {page === "users" && <UsersPage users={users} onRole={async (id, role) => {
            try { await api(`/admin/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }); notify("User role updated."); await loadData(); }
            catch(e) { notify(e.message); }
          }} />}
        </div>
      </main>

      {jobModal && <JobModal form={jobForm} setForm={setJobForm} onClose={() => setJobModal(false)}
        onSave={async () => {
          setSaving(true);
          try {
            const payload = {
              ...jobForm,
              minCgpa: Number(jobForm.minCgpa || 0),
              graduationYear: jobForm.graduationYear ? Number(jobForm.graduationYear) : undefined,
              packageLpa: Number(jobForm.packageLpa || 0),
              requirements: jobForm.requirements.split(",").map(s => s.trim()).filter(Boolean),
              eligibleDepartments: jobForm.eligibleDepartments.split(",").map(s => s.trim()).filter(Boolean)
            };
            await api("/jobs", { method: "POST", body: JSON.stringify(payload) });
            setJobModal(false); notify("Job published successfully."); await loadData();
          } catch(e) { notify(e.message); }
          finally { setSaving(false); }
        }} saving={saving}/>}
      {toast && <div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
    </div>
  );
}

function AuthScreen({ mode, setMode, onSuccess }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const result = await api(mode === "login" ? "/auth/login" : "/auth/register", {
        method: "POST", body: JSON.stringify(form)
      });
      onSuccess(result);
    } catch(err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return <div className="auth-layout">
    <section className="auth-visual">
      <div className="auth-brand"><div className="brand-mark"><GraduationCap size={22}/></div><strong>CampusBridge</strong></div>
      <div className="auth-message">
        <span className="eyebrow light-eyebrow">YOUR CAREER STARTS HERE</span>
        <h1>Connect your<br/>potential to<br/><em>opportunity.</em></h1>
        <p>A single space for students, recruiters, and placement teams to make career journeys simpler.</p>
        <div className="visual-stats"><div><strong>01</strong><span>Discover</span></div><div><strong>02</strong><span>Connect</span></div><div><strong>03</strong><span>Grow</span></div></div>
      </div>
      <div className="auth-visual-footer">A smarter campus-to-career experience.</div>
    </section>
    <section className="auth-form-side">
      <div className="auth-form-wrap">
        <span className="eyebrow">WELCOME TO CAMPUSBRIDGE</span>
        <h2>{mode === "login" ? "Sign in to your account" : "Create your student account"}</h2>
        <p className="muted">{mode === "login" ? "Enter your details to access your workspace." : "Register to explore opportunities and manage applications."}</p>
        <form onSubmit={submit} className="form-stack">
          {mode === "register" && <Field label="Full name"><input required value={form.name} onChange={e => setForm({...form, name:e.target.value})} placeholder="Your full name"/></Field>}
          <Field label="Email address"><input type="email" required value={form.email} onChange={e => setForm({...form, email:e.target.value})} placeholder="name@example.com"/></Field>
          <Field label="Password"><input type="password" minLength="8" required value={form.password} onChange={e => setForm({...form, password:e.target.value})} placeholder="At least 8 characters"/></Field>
          {error && <div className="form-error">{error}</div>}
          <button className="btn btn-primary btn-full" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"} <ChevronRight size={17}/></button>
        </form>
        <div className="auth-switch">{mode === "login" ? "New to CampusBridge?" : "Already have an account?"}
          <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </div>
        <div className="auth-note"><ShieldCheck size={16}/> Secure role-based access for your campus community.</div>
      </div>
    </section>
  </div>;
}

function Overview({ user, jobs, applications, stats, onNavigate }) {
  const student = user.role === "student";
  const recruiter = user.role === "recruiter";
  const cards = student ? [
    { label: "Open opportunities", value: jobs.filter(j => j.status === "open").length, icon: BriefcaseBusiness, tone: "blue", note: "Available to explore" },
    { label: "Applications sent", value: applications.length, icon: FileText, tone: "purple", note: "Your submitted applications" },
    { label: "Shortlisted", value: applications.filter(a => a.status === "Shortlisted" || a.status === "Interview").length, icon: CheckCircle2, tone: "green", note: "Moving to the next stage" }
  ] : recruiter ? [
    { label: "My job posts", value: jobs.length, icon: BriefcaseBusiness, tone: "blue", note: "Roles published" },
    { label: "Applicants", value: applications.length, icon: Users, tone: "purple", note: "Applications received" },
    { label: "Shortlisted", value: applications.filter(a => a.status === "Shortlisted").length, icon: CheckCircle2, tone: "green", note: "Candidates shortlisted" }
  ] : [
    { label: "Students", value: stats.students ?? 0, icon: GraduationCap, tone: "blue", note: "Registered student accounts" },
    { label: "Recruiters", value: stats.recruiters ?? 0, icon: Building2, tone: "purple", note: "Recruiter accounts" },
    { label: "Job posts", value: stats.jobs ?? 0, icon: BriefcaseBusiness, tone: "orange", note: "Published opportunities" },
    { label: "Applications", value: stats.applications ?? 0, icon: FileText, tone: "green", note: `${stats.selected ?? 0} selected` }
  ];
  const recent = student ? applications.slice(0, 5) : applications.slice(0, 5);
  return <div className="page-stack">
    <div className="welcome-banner">
      <div><span className="eyebrow light-eyebrow">YOUR PLACEMENT WORKSPACE</span>
        <h2>Hello, {user.name.split(" ")[0]} <span>✦</span></h2>
        <p>{student ? "Explore opportunities that match your skills and take the next step in your career." : recruiter ? "Manage your openings and connect with promising campus talent." : "Here is an overview of your campus placement activity."}</p>
      </div>
      <div className="banner-art"><div className="art-circle"><GraduationCap size={62}/></div><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/></div>
    </div>
    <div className={`stats-grid ${cards.length === 4 ? "four" : ""}`}>
      {cards.map((card) => { const Icon = card.icon; return <div className="stat-card" key={card.label}>
        <div className={`stat-icon ${card.tone}`}><Icon size={20}/></div>
        <div className="stat-label">{card.label}</div><div className="stat-value">{card.value}</div><div className="stat-note">{card.note}</div>
      </div>; })}
    </div>
    <div className="section-heading"><div><h3>{student ? "Recommended opportunities" : "Recent applications"}</h3><p>{student ? "A few openings to get you started." : "Keep track of candidate progress."}</p></div>
      <button className="text-btn" onClick={() => onNavigate(student ? "jobs" : "applicants")}>View all <ArrowUpRight size={15}/></button>
    </div>
    {student ? <div className="job-grid">{jobs.slice(0, 3).map(job => <JobCard key={job._id} job={job} compact/>)}
      {!jobs.length && <EmptyState title="No opportunities yet" text="New job posts will appear here when recruiters publish them."/>}</div>
    : <ApplicationsTable applications={recent} compact/>}
    <div className="tip-strip"><div className="tip-icon"><Activity size={19}/></div><div><strong>{student ? "Make your profile stand out" : "Keep application statuses up to date"}</strong><p>{student ? "Add your department, CGPA, graduation year, and resume to check job eligibility." : "Timely status updates help applicants understand their progress."}</p></div></div>
  </div>;
}

function JobsPage({ user, jobs, search, setSearch, onApply, onCreate, onRefresh, notify }) {
  const student = user.role === "student";
  const visible = jobs.filter(job => {
    const text = `${job.title} ${job.company} ${job.location}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (student ? job.status === "open" : user.role === "admin" || String(job.postedBy?._id || job.postedBy) === user._id);
  });
  return <div className="page-stack">
    <div className="toolbar">
      <div className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by role, company, or location..."/></div>
      {!student && <button className="btn btn-primary" onClick={onCreate}><Plus size={17}/> Post a job</button>}
    </div>
    <div className="results-line"><span>{visible.length} {visible.length === 1 ? "opportunity" : "opportunities"}</span><span>Updated placement listings</span></div>
    <div className="job-grid">{visible.map(job => <JobCard key={job._id} job={job} student={student} onApply={onApply} notify={notify}/>)}
      {!visible.length && <EmptyState title="Nothing to show" text={student ? "Try another search or check back later for new opportunities." : "Create your first job post to get started."}/>}
    </div>
  </div>;
}

function JobCard({ job, student = false, onApply, compact = false }) {
  const expired = new Date(job.deadline) < new Date();
  return <article className="job-card">
    <div className="job-card-top"><div className="company-logo">{(job.company || "C").slice(0,1).toUpperCase()}</div>
      <span className={`status-pill ${job.status === "open" && !expired ? "status-open" : "status-closed"}`}>{expired ? "Expired" : capitalize(job.status)}</span></div>
    <h3>{job.title}</h3><div className="company-name">{job.company}</div>
    <div className="job-meta"><span><MapPin size={14}/>{job.location}</span><span><BriefcaseBusiness size={14}/>{job.employmentType}</span></div>
    <p className="job-description">{job.description}</p>
    <div className="job-tags">{(job.eligibleDepartments || []).slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}
      <span>Min CGPA {job.minCgpa}</span></div>
    <div className="job-footer"><div className="package"><IndianRupee size={15}/>{job.packageLpa ? `${job.packageLpa} LPA` : "Not disclosed"}</div>
      {student && <button className="btn btn-primary btn-sm" disabled={expired || job.status !== "open"} onClick={() => onApply(job._id)}>Apply now <ChevronRight size={15}/></button>}
    </div>
    {!compact && <div className="deadline"><CalendarDays size={14}/> Apply by {new Date(job.deadline).toLocaleDateString()}</div>}
  </article>;
}

function ApplicationsPage({ applications }) {
  return <div className="page-stack">
    <div className="section-heading"><div><h3>Application history</h3><p>Follow the progress of every opportunity you applied for.</p></div></div>
    <ApplicationsTable applications={applications}/>
  </div>;
}

function ApplicantsPage({ applications, onStatus }) {
  return <div className="page-stack">
    <div className="section-heading"><div><h3>Candidate applications</h3><p>Review applicants and update their application stage.</p></div></div>
    <div className="table-card"><ApplicationsTable applications={applications} managed onStatus={onStatus}/></div>
  </div>;
}

function ApplicationsTable({ applications, managed = false, onStatus, compact = false }) {
  if (!applications.length) return <EmptyState title="No applications yet" text="Application records will appear here as students apply." />;
  return <div className="table-card"><div className="table-scroll"><table><thead><tr>
    <th>{managed ? "Student" : "Opportunity"}</th><th>{managed ? "Job role" : "Company"}</th><th>Date</th><th>Status</th>{managed && <th>Update status</th>}
  </tr></thead><tbody>{applications.slice(0, compact ? 5 : undefined).map(app => <tr key={app._id}>
    <td><div className="table-primary">{managed ? app.student?.name : app.job?.title}</div><div className="table-secondary">{managed ? app.student?.email : app.job?.location}</div></td>
    <td>{managed ? app.job?.title : app.job?.company}</td>
    <td>{new Date(app.createdAt).toLocaleDateString()}</td>
    <td><span className={`status-pill status-${(app.status || "Applied").toLowerCase().replaceAll(" ", "-")}`}>{app.status}</span></td>
    {managed && <td><select className="status-select" value={app.status} onChange={e => onStatus(app._id, e.target.value)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></td>}
  </tr>)}</tbody></table></div></div>;
}

function ProfilePage({ profile, setProfile, notify, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const student = profile.role === "student";
  const save = async e => {
    e.preventDefault(); setBusy(true);
    try {
      const payload = { ...profile, skills: typeof profile.skills === "string" ? profile.skills.split(",").map(s => s.trim()).filter(Boolean) : profile.skills };
      const { user } = await api("/users/profile", { method: "PUT", body: JSON.stringify(payload) });
      setProfile(user); notify("Profile saved successfully."); onSaved();
    } catch(err) { notify(err.message); } finally { setBusy(false); }
  };
  const upload = async e => {
    e.preventDefault(); if (!file) return notify("Choose a resume file first.");
    const data = new FormData(); data.append("resume", file);
    try { await api("/users/resume", { method: "POST", body: data }); notify("Resume uploaded successfully."); onSaved(); }
    catch(err) { notify(err.message); }
  };
  const set = (key, value) => setProfile(p => ({ ...p, [key]: value }));
  return <div className="profile-layout">
    <div className="profile-card"><div className="profile-cover"><div className="profile-avatar">{initials(profile.name)}</div></div>
      <h3>{profile.name}</h3><p>{profile.email}</p><span className="role-tag">{capitalize(profile.role)}</span>
      <div className="profile-completion"><div><span>Profile details</span><strong>{student && profile.cgpa != null ? "In progress" : "Keep it updated"}</strong></div></div>
    </div>
    <div className="panel-card"><div className="panel-heading"><div><h3>Personal information</h3><p>Keep your details current and accurate.</p></div></div>
      <form onSubmit={save} className="profile-form">
        <Field label="Full name"><input value={profile.name || ""} onChange={e => set("name", e.target.value)} required/></Field>
        <Field label="Email address"><input value={profile.email || ""} disabled/></Field>
        <Field label="Phone number"><input value={profile.phone || ""} onChange={e => set("phone", e.target.value)} placeholder="Your contact number"/></Field>
        {student ? <>
          <Field label="Department"><input value={profile.department || ""} onChange={e => set("department", e.target.value)} placeholder="e.g. Computer Science"/></Field>
          <Field label="Graduation year"><input type="number" min="2000" max="2100" value={profile.graduationYear || ""} onChange={e => set("graduationYear", e.target.value)} placeholder="2027"/></Field>
          <Field label="CGPA (out of 10)"><input type="number" min="0" max="10" step="0.01" value={profile.cgpa ?? ""} onChange={e => set("cgpa", e.target.value)} placeholder="8.50"/></Field>
          <Field label="Skills (comma separated)" wide><input value={Array.isArray(profile.skills) ? profile.skills.join(", ") : profile.skills || ""} onChange={e => set("skills", e.target.value)} placeholder="Python, Java, SQL, React"/></Field>
        </> : <Field label="Company name" wide><input value={profile.company || ""} onChange={e => set("company", e.target.value)}/></Field>}
        <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Save changes"}</button></div>
      </form>
    </div>
    {student && <div className="panel-card resume-panel"><div className="panel-heading"><div><h3>Resume</h3><p>Upload a current PDF, DOC, or DOCX file (maximum 5 MB).</p></div><FileText size={21}/></div>
      {profile.resumePath && <div className="resume-current"><FileText size={18}/> Resume uploaded <a href={assetUrl(profile.resumePath)} target="_blank" rel="noreferrer">Download</a></div>}
      <form onSubmit={upload} className="upload-row"><label className="file-picker"><Upload size={17}/><span>{file ? file.name : "Choose resume file"}</span><input type="file" accept=".pdf,.doc,.docx" onChange={e => setFile(e.target.files[0])}/></label><button className="btn btn-outline">Upload resume</button></form>
    </div>}
  </div>;
}

function UsersPage({ users, onRole }) {
  return <div className="page-stack"><div className="section-heading"><div><h3>Campus accounts</h3><p>Review registered users and manage their access roles.</p></div></div>
    <div className="table-card"><div className="table-scroll"><table><thead><tr><th>User</th><th>Email</th><th>Department / Company</th><th>Role</th></tr></thead><tbody>
      {users.map(person => <tr key={person._id}><td><div className="table-primary">{person.name}</div><div className="table-secondary">{new Date(person.createdAt).toLocaleDateString()}</div></td>
        <td>{person.email}</td><td>{person.department || person.company || "—"}</td><td><select className="status-select" value={person.role} onChange={e => onRole(person._id, e.target.value)}><option value="student">Student</option><option value="recruiter">Recruiter</option><option value="admin">Admin</option></select></td>
      </tr>)}
    </tbody></table></div></div>
  </div>;
}

function JobModal({ form, setForm, onClose, onSave, saving }) {
  const update = (key, value) => setForm(f => ({ ...f, [key]: value }));
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="modal-card"><div className="modal-header"><div><h2>Publish a job</h2><p>Share a new opportunity with eligible students.</p></div><button className="icon-btn" onClick={onClose}><X size={20}/></button></div>
      <form className="modal-form" onSubmit={e => { e.preventDefault(); onSave(); }}>
        <div className="form-grid">
          <Field label="Job title"><input required value={form.title} onChange={e => update("title", e.target.value)} placeholder="Software Engineer"/></Field>
          <Field label="Company"><input required value={form.company} onChange={e => update("company", e.target.value)} placeholder="Company name"/></Field>
          <Field label="Location"><input required value={form.location} onChange={e => update("location", e.target.value)} placeholder="Bhubaneswar / Remote"/></Field>
          <Field label="Employment type"><select value={form.employmentType} onChange={e => update("employmentType", e.target.value)}><option>Full-time</option><option>Internship</option><option>Part-time</option></select></Field>
          <Field label="Minimum CGPA"><input type="number" min="0" max="10" step=".01" value={form.minCgpa} onChange={e => update("minCgpa", e.target.value)}/></Field>
          <Field label="Graduation year (optional)"><input type="number" min="2000" max="2100" value={form.graduationYear} onChange={e => update("graduationYear", e.target.value)}/></Field>
          <Field label="Package (LPA)"><input type="number" min="0" step=".1" value={form.packageLpa} onChange={e => update("packageLpa", e.target.value)}/></Field>
          <Field label="Application deadline"><input type="date" required min={new Date().toISOString().slice(0,10)} value={form.deadline} onChange={e => update("deadline", e.target.value)}/></Field>
          <Field label="Eligible departments (comma separated)" wide><input value={form.eligibleDepartments} onChange={e => update("eligibleDepartments", e.target.value)} placeholder="Computer Science, Information Technology"/></Field>
          <Field label="Requirements (comma separated)" wide><input value={form.requirements} onChange={e => update("requirements", e.target.value)} placeholder="Python, Communication, Problem solving"/></Field>
          <Field label="Job description" wide><textarea rows="4" required value={form.description} onChange={e => update("description", e.target.value)} placeholder="Describe the role, responsibilities, and selection process..."/></Field>
        </div>
        <div className="modal-actions"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={saving}>{saving ? "Publishing..." : "Publish job"} <ArrowUpRight size={16}/></button></div>
      </form>
    </div>
  </div>;
}

function Field({ label, children, wide = false }) {
  return <label className={`field ${wide ? "field-wide" : ""}`}><span>{label}</span>{children}</label>;
}
function EmptyState({ title, text }) {
  return <div className="empty-state"><div className="empty-icon"><BriefcaseBusiness size={22}/></div><strong>{title}</strong><p>{text}</p></div>;
}
function initials(name = "") { return name.split(" ").filter(Boolean).slice(0,2).map(s => s[0]).join("").toUpperCase() || "U"; }
function capitalize(value = "") { return value.charAt(0).toUpperCase() + value.slice(1); }
