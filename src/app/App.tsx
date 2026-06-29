import { useState, useMemo, useRef } from "react";
import {
  CheckCircle2, Circle, Plus, Trash2, LogOut, LayoutDashboard,
  ListTodo, BarChart3, X, Clock, AlertCircle, CheckCheck,
  Search, Tag, ChevronDown, ChevronRight, FileText, GripVertical,
  ShieldCheck, Users, Activity, Settings, Ban, UserCheck,
  MoreVertical, Mail, KeyRound, TrendingUp, Server, Zap, Download, FileCheck,
} from "lucide-react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, LineChart, Line, Area, AreaChart,
} from "recharts";

// ── Types ──────────────────────────────────────────────────────────────────
type Priority = "low" | "medium" | "high";
type Filter = "all" | "active" | "completed";
type NavPage = "dashboard" | "todos" | "analytics" | "admin";
type UserRole = "admin" | "member" | "viewer";
type UserStatus = "active" | "suspended" | "invited";
type AdminTab = "users" | "activity" | "system" | "reports" | "settings";

interface Report {
  id: number;
  name: string;
  description: string;
  type: "task_summary" | "user_activity" | "completion_stats" | "performance";
  format: "excel" | "pdf";
  generatedDate: string;
  size: string;
}

interface AppUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  tasks: number;
  joined: string;
  lastActive: string;
  avatar: string;
}

interface ActivityLog {
  id: number;
  user: string;
  action: string;
  target: string;
  time: string;
  type: "create" | "complete" | "delete" | "login" | "settings";
}

interface Subtask {
  id: number;
  text: string;
  completed: boolean;
}

interface Todo {
  id: number;
  text: string;
  completed: boolean;
  priority: Priority;
  tags: string[];
  notes: string;
  subtasks: Subtask[];
  createdAt: Date;
  dueDate?: string;
}

// ── Seed data ──────────────────────────────────────────────────────────────
const SEED_TODOS: Todo[] = [
  {
    id: 1, text: "Review Q2 product roadmap with engineering leads",
    completed: false, priority: "high", tags: ["product", "planning"],
    notes: "Focus on infra scaling and auth redesign. Bring the capacity chart.",
    subtasks: [
      { id: 11, text: "Gather capacity metrics", completed: true },
      { id: 12, text: "Draft timeline slide", completed: false },
    ],
    createdAt: new Date("2026-06-10"), dueDate: "2026-06-17",
  },
  {
    id: 2, text: "Prepare investor update deck",
    completed: false, priority: "high", tags: ["finance", "exec"],
    notes: "Use Q1 actuals. Sarah has the latest ARR breakdown.",
    subtasks: [
      { id: 21, text: "Pull MRR numbers", completed: false },
      { id: 22, text: "Write exec summary", completed: false },
    ],
    createdAt: new Date("2026-06-11"), dueDate: "2026-06-20",
  },
  {
    id: 3, text: "Finalize onboarding copy for v3 release",
    completed: true, priority: "medium", tags: ["design", "copy"],
    notes: "",
    subtasks: [{ id: 31, text: "Review with content team", completed: true }],
    createdAt: new Date("2026-06-09"), dueDate: "2026-06-14",
  },
  {
    id: 4, text: "Schedule 1-on-1s with new team members",
    completed: false, priority: "medium", tags: ["people"],
    notes: "Prioritize: Maya, Tom, and Leila. Check availability on Notion.",
    subtasks: [],
    createdAt: new Date("2026-06-12"),
  },
  {
    id: 5, text: "Set up staging environment for beta testers",
    completed: true, priority: "high", tags: ["engineering"],
    notes: "",
    subtasks: [
      { id: 51, text: "Provision EC2 instance", completed: true },
      { id: 52, text: "Configure env vars", completed: true },
      { id: 53, text: "Add beta users to allowlist", completed: true },
    ],
    createdAt: new Date("2026-06-08"), dueDate: "2026-06-13",
  },
  {
    id: 6, text: "Update privacy policy for GDPR compliance",
    completed: false, priority: "high", tags: ["legal"],
    notes: "Legal team reviewed draft v2. Need sign-off from CPO.",
    subtasks: [{ id: 61, text: "Get CPO sign-off", completed: false }],
    createdAt: new Date("2026-06-13"), dueDate: "2026-06-15",
  },
  {
    id: 7, text: "Write changelog for June release",
    completed: false, priority: "low", tags: ["product", "copy"],
    notes: "",
    subtasks: [],
    createdAt: new Date("2026-06-14"),
  },
  {
    id: 8, text: "Archive completed sprint board",
    completed: true, priority: "low", tags: ["engineering"],
    notes: "",
    subtasks: [],
    createdAt: new Date("2026-06-07"),
  },
];

const ALL_TAGS = ["product", "engineering", "design", "copy", "finance", "exec", "people", "legal", "planning"];

// ── Admin seed data ────────────────────────────────────────────────────────
const SEED_USERS: AppUser[] = [
  { id: 1, name: "Alex Morgan", email: "alex@company.com", role: "admin", status: "active", tasks: 24, joined: "2025-01-12", lastActive: "2026-06-16", avatar: "AM" },
  { id: 2, name: "Sarah Kim", email: "sarah@company.com", role: "member", status: "active", tasks: 18, joined: "2025-03-04", lastActive: "2026-06-15", avatar: "SK" },
  { id: 3, name: "James Okafor", email: "james@company.com", role: "member", status: "active", tasks: 31, joined: "2025-02-20", lastActive: "2026-06-14", avatar: "JO" },
  { id: 4, name: "Priya Nair", email: "priya@company.com", role: "viewer", status: "invited", tasks: 0, joined: "2026-06-10", lastActive: "—", avatar: "PN" },
  { id: 5, name: "Tom Reyes", email: "tom@company.com", role: "member", status: "suspended", tasks: 7, joined: "2025-06-01", lastActive: "2026-05-28", avatar: "TR" },
  { id: 6, name: "Leila Hassan", email: "leila@company.com", role: "member", status: "active", tasks: 12, joined: "2025-09-15", lastActive: "2026-06-16", avatar: "LH" },
];

const SEED_ACTIVITY: ActivityLog[] = [
  { id: 1, user: "Alex Morgan", action: "completed", target: "Set up staging environment", time: "2 min ago", type: "complete" },
  { id: 2, user: "Sarah Kim", action: "created", target: "Update privacy policy for GDPR compliance", time: "14 min ago", type: "create" },
  { id: 3, user: "James Okafor", action: "deleted", target: "Archive sprint board", time: "1 hr ago", type: "delete" },
  { id: 4, user: "Leila Hassan", action: "logged in", target: "", time: "2 hr ago", type: "login" },
  { id: 5, user: "Alex Morgan", action: "created", target: "Prepare investor update deck", time: "3 hr ago", type: "create" },
  { id: 6, user: "Tom Reyes", action: "completed", target: "Write changelog for June release", time: "Yesterday", type: "complete" },
  { id: 7, user: "Sarah Kim", action: "changed settings", target: "Notification preferences", time: "Yesterday", type: "settings" },
  { id: 8, user: "James Okafor", action: "created", target: "Schedule 1-on-1s with new team members", time: "2 days ago", type: "create" },
];

const GROWTH_DATA = [
  { week: "W1", tasks: 12, users: 3 },
  { week: "W2", tasks: 19, users: 3 },
  { week: "W3", tasks: 24, users: 4 },
  { week: "W4", tasks: 31, users: 5 },
  { week: "W5", tasks: 44, users: 5 },
  { week: "W6", tasks: 52, users: 6 },
  { week: "W7", tasks: 61, users: 6 },
  { week: "W8", tasks: 92, users: 6 },
];
const TODAY = "2026-06-16";
const isOverdue = (t: Todo) => !t.completed && !!t.dueDate && t.dueDate < TODAY;

const PRIORITY_STYLE: Record<Priority, string> = {
  high: "text-red-400 bg-red-400/10 border-red-400/20",
  medium: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  low: "text-sky-400 bg-sky-400/10 border-sky-400/20",
};

const TAG_COLORS = [
  "bg-violet-400/10 text-violet-400 border-violet-400/20",
  "bg-cyan-400/10 text-cyan-400 border-cyan-400/20",
  "bg-rose-400/10 text-rose-400 border-rose-400/20",
  "bg-emerald-400/10 text-emerald-400 border-emerald-400/20",
  "bg-orange-400/10 text-orange-400 border-orange-400/20",
  "bg-fuchsia-400/10 text-fuchsia-400 border-fuchsia-400/20",
  "bg-teal-400/10 text-teal-400 border-teal-400/20",
  "bg-indigo-400/10 text-indigo-400 border-indigo-400/20",
  "bg-lime-400/10 text-lime-400 border-lime-400/20",
];

function tagColor(tag: string) {
  const idx = ALL_TAGS.indexOf(tag) % TAG_COLORS.length;
  return TAG_COLORS[idx >= 0 ? idx : 0];
}

// ── Login Page ─────────────────────────────────────────────────────────────
function LoginPage({
  onLogin,
  onCreateAccount,
  onVerifyLogin,
  hasExistingAccounts,
}: {
  onLogin: (name: string) => void;
  onCreateAccount: (email: string, password: string) => void;
  onVerifyLogin: (email: string, password: string) => boolean;
  hasExistingAccounts: boolean;
}) {
  const [isSignUp, setIsSignUp] = useState(!hasExistingAccounts);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError("Please fill in all fields."); return; }
    if (password.length < 4) { setError("Password must be at least 4 characters."); return; }
    
    if (!onVerifyLogin(email, password)) {
      setError("Email or password incorrect. Please check your credentials or create an account.");
      return;
    }

    const name = email.split("@")[0].replace(/[._]/g, " ");
    onLogin(name.charAt(0).toUpperCase() + name.slice(1));
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !confirmPassword) { setError("Please fill in all fields."); return; }
    if (password.length < 4) { setError("Password must be at least 4 characters."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    
    // Check if account already exists
    if (hasExistingAccounts) {
      const testVerify = onVerifyLogin(email, password);
      if (testVerify) { setError("This email is already registered. Please sign in instead."); return; }
    }

    onCreateAccount(email, password);
    const name = email.split("@")[0].replace(/[._]/g, " ");
    onLogin(name.charAt(0).toUpperCase() + name.slice(1));
  };

  return (
    <div className="min-h-screen bg-background flex">
      <div className="hidden lg:flex flex-col justify-between w-[480px] bg-primary/5 border-r border-border p-12">
        <span className="text-primary font-bold text-xl tracking-tight" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>TASKFLOW</span>
        <div>
          <p className="text-4xl font-bold leading-tight text-foreground" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>
            CLARITY<br />THROUGH<br />FOCUS.
          </p>
          <p className="mt-4 text-muted-foreground text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Manage your work with precision. Every task tracked, every deadline met.
          </p>
        </div>
        <p className="text-xs text-muted-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>© 2026 TaskFlow. All rights reserved.</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-10">
            <span className="text-primary font-bold text-xl tracking-tight" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>TASKFLOW</span>
          </div>
          
          {/* Tab Toggle - Only show if accounts exist */}
          {hasExistingAccounts && (
            <div className="flex gap-2 mb-8 bg-muted p-1 rounded">
              <button
                type="button"
                onClick={() => { setIsSignUp(false); setError(""); setConfirmPassword(""); }}
                className={`flex-1 py-2 rounded text-sm font-semibold transition-colors ${
                  !isSignUp
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                style={{ fontFamily: "'Barlow', sans-serif" }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setIsSignUp(true); setError(""); setConfirmPassword(""); }}
                className={`flex-1 py-2 rounded text-sm font-semibold transition-colors ${
                  isSignUp
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                style={{ fontFamily: "'Barlow', sans-serif" }}
              >
                Create Account
              </button>
            </div>
          )}

          <h1 className="text-2xl font-bold text-foreground mb-1" style={{ fontFamily: "'Barlow', sans-serif" }}>
            {!hasExistingAccounts ? "Create your account" : isSignUp ? "Create your account" : "Sign in"}
          </h1>
          <p className="text-muted-foreground text-sm mb-8" style={{ fontFamily: "'DM Sans', sans-serif" }}>
            {!hasExistingAccounts
              ? "Get started with TaskFlow. Create an account to begin."
              : isSignUp
              ? "Get started with TaskFlow today."
              : "Welcome back. Enter your credentials to continue."}
          </p>
          
          <form onSubmit={isSignUp || !hasExistingAccounts ? handleSignUp : handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Email</label>
              <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }}
                placeholder="you@company.com"
                className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-colors"
                style={{ fontFamily: "'DM Sans', sans-serif" }} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Password</label>
              <input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }}
                placeholder="••••••••"
                className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-colors"
                style={{ fontFamily: "'DM Sans', sans-serif" }} />
            </div>
            {(isSignUp || !hasExistingAccounts) && (
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Confirm Password</label>
                <input type="password" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
                  placeholder="••••••••"
                  className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-colors"
                  style={{ fontFamily: "'DM Sans', sans-serif" }} />
              </div>
            )}
            {error && <p className="text-red-400 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>{error}</p>}
            <button type="submit" className="w-full bg-primary text-primary-foreground font-semibold py-2.5 rounded hover:bg-primary/90 active:scale-[0.99] transition-all" style={{ fontFamily: "'Barlow', sans-serif" }}>
              {!hasExistingAccounts ? "Create Account" : isSignUp ? "Create Account" : "Sign in"}
            </button>
          </form>
          <p className="mt-6 text-xs text-muted-foreground text-center" style={{ fontFamily: "'DM Sans', sans-serif" }}>Password must be at least 4 characters</p>
        </div>
      </div>
    </div>
  );
}

// ── Stat card ──────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-card border border-border rounded p-5 flex items-center gap-4">
      <div className={`w-10 h-10 rounded flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground leading-none" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{value}</p>
        <p className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wider" style={{ fontFamily: "'Barlow', sans-serif" }}>{label}</p>
      </div>
    </div>
  );
}

// ── Subtask row ────────────────────────────────────────────────────────────
function SubtaskRow({ sub, onToggle, onDelete }: { sub: Subtask; onToggle: () => void; onDelete: () => void }) {
  return (
    <div className="group flex items-center gap-2 py-1">
      <button onClick={onToggle} className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0">
        {sub.completed ? <CheckCircle2 size={14} className="text-primary" /> : <Circle size={14} />}
      </button>
      <span className={`text-xs flex-1 ${sub.completed ? "line-through text-muted-foreground" : "text-foreground"}`} style={{ fontFamily: "'DM Sans', sans-serif" }}>
        {sub.text}
      </span>
      <button onClick={onDelete} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-400 transition-all">
        <X size={11} />
      </button>
    </div>
  );
}

// ── Todo item ──────────────────────────────────────────────────────────────
function TodoItem({
  todo, onToggle, onDelete, onUpdate, dragHandleProps, isDragging,
}: {
  todo: Todo;
  onToggle: () => void;
  onDelete: () => void;
  onUpdate: (updated: Partial<Todo>) => void;
  dragHandleProps: React.HTMLAttributes<HTMLDivElement>;
  isDragging: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [newSubtext, setNewSubtext] = useState("");
  const [editingNotes, setEditingNotes] = useState(false);
  const [noteDraft, setNoteDraft] = useState(todo.notes);
  const overdue = isOverdue(todo);

  const addSubtask = () => {
    if (!newSubtext.trim()) return;
    onUpdate({
      subtasks: [...todo.subtasks, { id: Date.now(), text: newSubtext.trim(), completed: false }],
    });
    setNewSubtext("");
  };

  const toggleSub = (id: number) =>
    onUpdate({ subtasks: todo.subtasks.map((s) => s.id === id ? { ...s, completed: !s.completed } : s) });

  const deleteSub = (id: number) =>
    onUpdate({ subtasks: todo.subtasks.filter((s) => s.id !== id) });

  const saveNotes = () => {
    onUpdate({ notes: noteDraft });
    setEditingNotes(false);
  };

  const subDone = todo.subtasks.filter((s) => s.completed).length;

  return (
    <div className={`border-b border-border last:border-b-0 transition-all ${isDragging ? "opacity-40" : ""} ${todo.completed ? "opacity-60" : ""}`}>
      <div className="flex items-start gap-2 p-4 hover:bg-secondary/20 transition-colors">
        {/* Drag handle */}
        <div {...dragHandleProps} className="mt-0.5 flex-shrink-0 cursor-grab text-muted-foreground/30 hover:text-muted-foreground transition-colors">
          <GripVertical size={16} />
        </div>

        {/* Check */}
        <button onClick={onToggle} className="mt-0.5 flex-shrink-0 text-muted-foreground hover:text-primary transition-colors">
          {todo.completed ? <CheckCircle2 size={18} className="text-primary" /> : <Circle size={18} />}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={`text-sm leading-snug ${todo.completed ? "line-through text-muted-foreground" : "text-foreground"}`} style={{ fontFamily: "'DM Sans', sans-serif" }}>
            {todo.text}
          </p>

          {/* Meta row */}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className={`text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded border ${PRIORITY_STYLE[todo.priority]}`} style={{ fontFamily: "'Barlow', sans-serif" }}>
              {todo.priority}
            </span>
            {todo.dueDate && (
              <span className={`text-[10px] flex items-center gap-1 ${overdue ? "text-red-400" : "text-muted-foreground"}`} style={{ fontFamily: "'DM Sans', sans-serif" }}>
                <Clock size={10} />{overdue ? "Overdue · " : ""}{todo.dueDate}
              </span>
            )}
            {todo.tags.map((tag) => (
              <span key={tag} className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${tagColor(tag)}`} style={{ fontFamily: "'Barlow', sans-serif" }}>
                {tag}
              </span>
            ))}
            {todo.subtasks.length > 0 && (
              <span className="text-[10px] text-muted-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                {subDone}/{todo.subtasks.length} subtasks
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          <button onClick={onDelete} className="text-muted-foreground hover:text-red-400 transition-colors p-1">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Expanded panel */}
      {expanded && (
        <div className="bg-secondary/20 border-t border-border px-5 py-4 space-y-4">
          {/* Subtasks */}
          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2" style={{ fontFamily: "'Barlow', sans-serif" }}>
              Subtasks
            </p>
            {todo.subtasks.map((sub) => (
              <SubtaskRow key={sub.id} sub={sub} onToggle={() => toggleSub(sub.id)} onDelete={() => deleteSub(sub.id)} />
            ))}
            <div className="flex items-center gap-2 mt-2">
              <input
                value={newSubtext}
                onChange={(e) => setNewSubtext(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addSubtask()}
                placeholder="Add subtask…"
                className="flex-1 bg-input-background border border-border rounded px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              />
              <button onClick={addSubtask} className="text-primary hover:text-primary/70 transition-colors">
                <Plus size={14} />
              </button>
            </div>
          </div>

          {/* Notes */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily: "'Barlow', sans-serif" }}>
                Notes
              </p>
              {!editingNotes && (
                <button onClick={() => { setEditingNotes(true); setNoteDraft(todo.notes); }} className="text-[10px] text-primary hover:text-primary/70 transition-colors" style={{ fontFamily: "'Barlow', sans-serif" }}>
                  Edit
                </button>
              )}
            </div>
            {editingNotes ? (
              <div className="space-y-2">
                <textarea
                  autoFocus
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  rows={3}
                  className="w-full bg-input-background border border-border rounded px-2.5 py-2 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                />
                <div className="flex gap-2">
                  <button onClick={saveNotes} className="text-[10px] font-semibold bg-primary text-primary-foreground px-2.5 py-1 rounded hover:bg-primary/90 transition-colors" style={{ fontFamily: "'Barlow', sans-serif" }}>Save</button>
                  <button onClick={() => setEditingNotes(false)} className="text-[10px] text-muted-foreground hover:text-foreground transition-colors" style={{ fontFamily: "'Barlow', sans-serif" }}>Cancel</button>
                </div>
              </div>
            ) : (
              <p className={`text-xs leading-relaxed ${todo.notes ? "text-foreground/80" : "text-muted-foreground/50 italic"}`} style={{ fontFamily: "'DM Sans', sans-serif" }}>
                {todo.notes || "No notes yet. Click Edit to add one."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Add Todo Modal ─────────────────────────────────────────────────────────
function AddTodoModal({ onAdd, onClose }: { onAdd: (t: Omit<Todo, "id" | "createdAt" | "subtasks">) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd({ text: text.trim(), priority, dueDate: dueDate || undefined, notes, tags: selectedTags, completed: false });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-card border border-border rounded-lg w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card">
          <h2 className="font-bold text-foreground" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.1rem", letterSpacing: "0.02em" }}>NEW TASK</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Task</label>
            <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="What needs to be done?" rows={2}
              className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none"
              style={{ fontFamily: "'DM Sans', sans-serif" }} />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                style={{ fontFamily: "'DM Sans', sans-serif" }}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Due date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                style={{ fontFamily: "'DM Sans', sans-serif" }} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2" style={{ fontFamily: "'Barlow', sans-serif" }}>Tags</label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_TAGS.map((tag) => (
                <button key={tag} type="button" onClick={() => toggleTag(tag)}
                  className={`text-[10px] px-2 py-1 rounded border font-medium transition-all ${selectedTags.includes(tag) ? tagColor(tag) : "text-muted-foreground border-border hover:border-foreground/20"}`}
                  style={{ fontFamily: "'Barlow', sans-serif" }}>
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Notes</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional context or details…" rows={2}
              className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none"
              style={{ fontFamily: "'DM Sans', sans-serif" }} />
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 border border-border text-muted-foreground rounded py-2.5 hover:text-foreground hover:border-foreground/20 transition-colors text-sm font-semibold" style={{ fontFamily: "'Barlow', sans-serif" }}>Cancel</button>
            <button type="submit" disabled={!text.trim()} className="flex-1 bg-primary text-primary-foreground rounded py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all" style={{ fontFamily: "'Barlow', sans-serif" }}>Add Task</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Analytics view ─────────────────────────────────────────────────────────
function AnalyticsView({ todos }: { todos: Todo[] }) {
  const completed = todos.filter((t) => t.completed).length;
  const active = todos.filter((t) => !t.completed).length;
  const overdue = todos.filter((t) => isOverdue(t)).length;

  const pieData = [
    { name: "Completed", value: completed },
    { name: "Active", value: active },
    { name: "Overdue", value: overdue },
  ];
  const PIE_COLORS = ["#22d46a", "#f59e0b", "#ef4444"];

  const priorityData = [
    { name: "High", total: todos.filter((t) => t.priority === "high").length, done: todos.filter((t) => t.priority === "high" && t.completed).length },
    { name: "Medium", total: todos.filter((t) => t.priority === "medium").length, done: todos.filter((t) => t.priority === "medium" && t.completed).length },
    { name: "Low", total: todos.filter((t) => t.priority === "low").length, done: todos.filter((t) => t.priority === "low" && t.completed).length },
  ];

  const tagData = ALL_TAGS
    .map((tag) => ({ tag, count: todos.filter((t) => t.tags.includes(tag)).length }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);

  const subtaskStats = todos.reduce((acc, t) => {
    acc.total += t.subtasks.length;
    acc.done += t.subtasks.filter((s) => s.completed).length;
    return acc;
  }, { total: 0, done: 0 });

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }> }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-popover border border-border rounded px-3 py-2 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        {payload.map((p) => (
          <div key={p.name} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}:</span>
            <span className="text-foreground font-medium">{p.value}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      {/* Pie + subtask */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded p-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4" style={{ fontFamily: "'Barlow', sans-serif" }}>Task status breakdown</p>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={120} height={120}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value" strokeWidth={0}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {pieData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i] }} />
                  <span className="text-xs text-muted-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>{d.name}</span>
                  <span className="text-xs font-bold text-foreground ml-auto pl-4" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded p-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4" style={{ fontFamily: "'Barlow', sans-serif" }}>Subtask progress</p>
          <div className="flex items-end gap-4">
            <div>
              <p className="text-4xl font-bold text-foreground" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>
                {subtaskStats.total > 0 ? Math.round((subtaskStats.done / subtaskStats.total) * 100) : 0}%
              </p>
              <p className="text-xs text-muted-foreground mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                {subtaskStats.done} of {subtaskStats.total} subtasks done
              </p>
            </div>
          </div>
          <div className="mt-4 w-full h-1.5 bg-secondary rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${subtaskStats.total > 0 ? (subtaskStats.done / subtaskStats.total) * 100 : 0}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              { label: "With subtasks", value: todos.filter((t) => t.subtasks.length > 0).length },
              { label: "With notes", value: todos.filter((t) => t.notes.length > 0).length },
            ].map(({ label, value }) => (
              <div key={label} className="bg-secondary/40 rounded p-3">
                <p className="text-lg font-bold text-foreground" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{value}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider" style={{ fontFamily: "'Barlow', sans-serif" }}>{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Priority bar chart */}
      <div className="bg-card border border-border rounded p-5">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4" style={{ fontFamily: "'Barlow', sans-serif" }}>Tasks by priority</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={priorityData} barSize={28} barGap={4}>
            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="name" tick={{ fill: "#6b7280", fontSize: 11, fontFamily: "'Barlow', sans-serif" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#6b7280", fontSize: 11, fontFamily: "'Barlow', sans-serif" }} axisLine={false} tickLine={false} width={24} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
            <Bar dataKey="total" name="Total" fill="rgba(255,255,255,0.08)" radius={[3, 3, 0, 0]} />
            <Bar dataKey="done" name="Completed" fill="#22d46a" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Tag distribution */}
      <div className="bg-card border border-border rounded p-5">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4" style={{ fontFamily: "'Barlow', sans-serif" }}>Tasks by tag</p>
        <div className="space-y-2">
          {tagData.map(({ tag, count }) => (
            <div key={tag} className="flex items-center gap-3">
              <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium w-20 text-center flex-shrink-0 ${tagColor(tag)}`} style={{ fontFamily: "'Barlow', sans-serif" }}>{tag}</span>
              <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary/50 rounded-full" style={{ width: `${(count / todos.length) * 100}%` }} />
              </div>
              <span className="text-xs text-muted-foreground w-4 text-right flex-shrink-0" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Admin Panel ────────────────────────────────────────────────────────────
const ROLE_STYLE: Record<UserRole, string> = {
  admin: "text-primary bg-primary/10 border-primary/20",
  member: "text-sky-400 bg-sky-400/10 border-sky-400/20",
  viewer: "text-muted-foreground bg-muted border-border",
};
const STATUS_STYLE: Record<UserStatus, string> = {
  active: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  suspended: "text-red-400 bg-red-400/10 border-red-400/20",
  invited: "text-amber-400 bg-amber-400/10 border-amber-400/20",
};
const ACTIVITY_ICON: Record<ActivityLog["type"], React.ElementType> = {
  create: Plus, complete: CheckCircle2, delete: Trash2, login: KeyRound, settings: Settings,
};
const ACTIVITY_COLOR: Record<ActivityLog["type"], string> = {
  create: "text-sky-400 bg-sky-400/10",
  complete: "text-primary bg-primary/10",
  delete: "text-red-400 bg-red-400/10",
  login: "text-amber-400 bg-amber-400/10",
  settings: "text-violet-400 bg-violet-400/10",
};

const SYSTEM_NAMES = [
  "TASKFLOW",
  "Task Manager",
  "Task Tracker",
  "Action Items",
  "Task List",
  "Work Queue",
  "Task Dashboard",
  "Task Hub",
  "Focus List",
  "Daily Tasks",
  "Task Center",
  "Action Board",
  "Productivity Planner",
  "Goal & Task Tracker",
  "Priority Manager",
  "Execution Dashboard",
  "Work Planner",
  "Smart Task Manager",
  "Intelligent To-Do System",
  "Productivity Management Platform",
  "Personal Task Management System",
  "Task Planning & Tracking System",
  "Digital Task Organizer",
];

const SEED_REPORTS: Report[] = [
  {
    id: 1,
    name: "Task Summary Report",
    description: "Comprehensive overview of all tasks and their status",
    type: "task_summary",
    format: "excel",
    generatedDate: "2026-06-16",
    size: "2.4 MB",
  },
  {
    id: 2,
    name: "User Activity Report",
    description: "Detailed activity log of all team members",
    type: "user_activity",
    format: "pdf",
    generatedDate: "2026-06-16",
    size: "1.8 MB",
  },
  {
    id: 3,
    name: "Completion Statistics",
    description: "Performance metrics and completion rates",
    type: "completion_stats",
    format: "excel",
    generatedDate: "2026-06-15",
    size: "1.2 MB",
  },
  {
    id: 4,
    name: "Q2 Performance Analysis",
    description: "Quarterly performance and productivity analysis",
    type: "performance",
    format: "pdf",
    generatedDate: "2026-06-10",
    size: "3.1 MB",
  },
];

function AdminPanel({ todos, systemName, setSystemName }: { todos: { completed: boolean }[]; systemName: string; setSystemName: (name: string) => void }) {
  const [tab, setTab] = useState<AdminTab>("users");
  const [users, setUsers] = useState<AppUser[]>(SEED_USERS);
  const [activity] = useState<ActivityLog[]>(SEED_ACTIVITY);
  const [reports, setReports] = useState<Report[]>(SEED_REPORTS);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("member");
  const [searchUser, setSearchUser] = useState("");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [twoFactor, setTwoFactor] = useState(false);
  const [showGenerateReport, setShowGenerateReport] = useState(false);
  const [reportName, setReportName] = useState("");
  const [reportType, setReportType] = useState<Report["type"]>("task_summary");
  const [reportFormat, setReportFormat] = useState<"excel" | "pdf">("excel");

  const totalTasks = todos.length;
  const completedTasks = todos.filter((t) => t.completed).length;

  const filteredUsers = users.filter(
    (u) => u.name.toLowerCase().includes(searchUser.toLowerCase()) || u.email.toLowerCase().includes(searchUser.toLowerCase())
  );

  const changeRole = (id: number, role: UserRole) => {
    setUsers((p) => p.map((u) => u.id === id ? { ...u, role } : u));
    setOpenMenu(null);
  };
  const toggleStatus = (id: number) => {
    setUsers((p) => p.map((u) => u.id === id ? { ...u, status: u.status === "active" ? "suspended" : "active" } : u));
    setOpenMenu(null);
  };
  const removeUser = (id: number) => { setUsers((p) => p.filter((u) => u.id !== id)); setOpenMenu(null); };

  const handleInvite = () => {
    if (!inviteEmail.trim()) return;
    const name = inviteEmail.split("@")[0].replace(/[._]/g, " ");
    setUsers((p) => [...p, {
      id: Date.now(), name: name.charAt(0).toUpperCase() + name.slice(1),
      email: inviteEmail.trim(), role: inviteRole, status: "invited",
      tasks: 0, joined: TODAY, lastActive: "—",
      avatar: name.slice(0, 2).toUpperCase(),
    }]);
    setInviteEmail(""); setShowInvite(false);
  };

  const handleDownloadReport = (reportId: number, reportName: string, format: "excel" | "pdf") => {
    const report = reports.find((r) => r.id === reportId);
    if (!report) return;
    
    const fileName = `${reportName.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.${format === "pdf" ? "pdf" : "xlsx"}`;
    const content = format === "pdf" ? "PDF Report Content" : "XLSX Report Data";
    
    const element = document.createElement("a");
    element.setAttribute("href", `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`);
    element.setAttribute("download", fileName);
    element.style.display = "none";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleGenerateReport = () => {
    if (!reportName.trim()) return;
    
    const newReport: Report = {
      id: Date.now(),
      name: reportName,
      description: `Generated ${reportType.replace(/_/g, " ")} report in ${reportFormat.toUpperCase()} format`,
      type: reportType,
      format: reportFormat,
      generatedDate: new Date().toISOString().split("T")[0],
      size: `${(Math.random() * 3 + 1).toFixed(1)} MB`,
    };
    
    setReports((p) => [newReport, ...p]);
    setReportName("");
    setReportType("task_summary");
    setReportFormat("excel");
    setShowGenerateReport(false);
  };

  const systemStats = [
    { label: "Total Users", value: users.length, icon: Users, color: "text-sky-400 bg-sky-400/10" },
    { label: "Active Users", value: users.filter((u) => u.status === "active").length, icon: UserCheck, color: "text-primary bg-primary/10" },
    { label: "Total Tasks", value: totalTasks, icon: ListTodo, color: "text-amber-400 bg-amber-400/10" },
    { label: "Completion Rate", value: `${totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0}%`, icon: TrendingUp, color: "text-violet-400 bg-violet-400/10" },
  ];

  const TABS: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: "users", label: "Users", icon: Users },
    { id: "activity", label: "Activity", icon: Activity },
    { id: "system", label: "System", icon: Server },
    { id: "reports", label: "Reports", icon: FileText },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const AdminTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }> }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-popover border border-border rounded px-3 py-2 text-xs" style={{ fontFamily: "'DM Sans', sans-serif" }}>
        {payload.map((p) => (
          <div key={p.name} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}:</span>
            <span className="text-foreground font-medium">{p.value}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="p-6 max-w-5xl space-y-6">
      {/* Header badge */}
      <div className="flex items-center gap-2">
        <ShieldCheck size={16} className="text-primary" />
        <span className="text-xs font-semibold text-primary uppercase tracking-widest" style={{ fontFamily: "'Barlow', sans-serif" }}>Admin Panel</span>
      </div>

      {/* System stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {systemStats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card border border-border rounded p-5 flex items-center gap-4">
            <div className={`w-10 h-10 rounded flex items-center justify-center flex-shrink-0 ${color}`}>
              <Icon size={17} />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground leading-none" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{value}</p>
              <p className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wider" style={{ fontFamily: "'Barlow', sans-serif" }}>{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tab bar */}
      <div className="bg-card border border-border rounded overflow-hidden">
        <div className="flex border-b border-border">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-widest transition-colors ${tab === id ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
              style={{ fontFamily: "'Barlow', sans-serif" }}>
              <Icon size={13} />{label}
            </button>
          ))}
        </div>

        {/* Users tab */}
        {tab === "users" && (
          <div>
            <div className="flex items-center gap-3 px-5 py-3 border-b border-border">
              <div className="relative flex-1 max-w-xs">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <input value={searchUser} onChange={(e) => setSearchUser(e.target.value)}
                  placeholder="Search users…"
                  className="w-full bg-input-background border border-border rounded pl-8 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50"
                  style={{ fontFamily: "'DM Sans', sans-serif" }} />
              </div>
              <button onClick={() => setShowInvite(true)}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded text-xs font-semibold hover:bg-primary/90 transition-all ml-auto"
                style={{ fontFamily: "'Barlow', sans-serif" }}>
                <Mail size={13} />Invite User
              </button>
            </div>

            {/* Table header */}
            <div className="grid grid-cols-[1fr_1.5fr_auto_auto_auto_auto] gap-4 px-5 py-2 border-b border-border">
              {["Name", "Email", "Role", "Status", "Tasks", ""].map((h) => (
                <span key={h} className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily: "'Barlow', sans-serif" }}>{h}</span>
              ))}
            </div>

            {filteredUsers.map((user) => (
              <div key={user.id} className="grid grid-cols-[1fr_1.5fr_auto_auto_auto_auto] gap-4 items-center px-5 py-3.5 border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                {/* Avatar + name */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0" style={{ fontFamily: "'Barlow', sans-serif" }}>
                    {user.avatar}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate" style={{ fontFamily: "'DM Sans', sans-serif" }}>{user.name}</p>
                    <p className="text-[10px] text-muted-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>Joined {user.joined}</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground truncate" style={{ fontFamily: "'DM Sans', sans-serif" }}>{user.email}</p>
                <span className={`text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded border ${ROLE_STYLE[user.role]}`} style={{ fontFamily: "'Barlow', sans-serif" }}>
                  {user.role}
                </span>
                <span className={`text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded border ${STATUS_STYLE[user.status]}`} style={{ fontFamily: "'Barlow', sans-serif" }}>
                  {user.status}
                </span>
                <span className="text-xs text-muted-foreground text-center" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{user.tasks}</span>
                {/* Actions menu */}
                <div className="relative flex justify-end">
                  <button onClick={() => setOpenMenu(openMenu === user.id ? null : user.id)}
                    className="text-muted-foreground hover:text-foreground transition-colors p-1">
                    <MoreVertical size={14} />
                  </button>
                  {openMenu === user.id && (
                    <div className="absolute right-0 top-7 bg-popover border border-border rounded shadow-xl z-20 min-w-[160px] py-1" onClick={(e) => e.stopPropagation()}>
                      <p className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily: "'Barlow', sans-serif" }}>Change role</p>
                      {(["admin", "member", "viewer"] as UserRole[]).map((r) => (
                        <button key={r} onClick={() => changeRole(user.id, r)}
                          className={`w-full text-left px-3 py-1.5 text-xs hover:bg-secondary transition-colors ${user.role === r ? "text-primary" : "text-foreground"}`}
                          style={{ fontFamily: "'DM Sans', sans-serif" }}>
                          {r.charAt(0).toUpperCase() + r.slice(1)}
                        </button>
                      ))}
                      <div className="border-t border-border mt-1 pt-1">
                        <button onClick={() => toggleStatus(user.id)}
                          className={`w-full text-left px-3 py-1.5 text-xs hover:bg-secondary transition-colors ${user.status === "suspended" ? "text-primary" : "text-amber-400"}`}
                          style={{ fontFamily: "'DM Sans', sans-serif" }}>
                          {user.status === "suspended" ? "Reactivate" : "Suspend"}
                        </button>
                        <button onClick={() => removeUser(user.id)}
                          className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-secondary transition-colors"
                          style={{ fontFamily: "'DM Sans', sans-serif" }}>
                          Remove user
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Activity tab */}
        {tab === "activity" && (
          <div>
            <div className="px-5 py-3 border-b border-border flex items-center justify-between">
              <p className="text-xs text-muted-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                Showing {activity.length} recent events
              </p>
              <span className="text-[10px] font-semibold text-primary uppercase tracking-widest flex items-center gap-1" style={{ fontFamily: "'Barlow', sans-serif" }}>
                <Zap size={10} />Live
              </span>
            </div>
            {activity.map((log) => {
              const Icon = ACTIVITY_ICON[log.type];
              return (
                <div key={log.id} className="flex items-start gap-4 px-5 py-4 border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                  <div className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 mt-0.5 ${ACTIVITY_COLOR[log.type]}`}>
                    <Icon size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                      <span className="font-medium">{log.user}</span>
                      {" "}{log.action}{log.target ? " " : ""}
                      {log.target && <span className="text-muted-foreground">"{log.target}"</span>}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground flex-shrink-0 mt-0.5" style={{ fontFamily: "'DM Sans', sans-serif" }}>{log.time}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* System tab */}
        {tab === "system" && (
          <div className="p-5 space-y-6">
            {/* Growth chart */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4" style={{ fontFamily: "'Barlow', sans-serif" }}>Task & user growth (8 weeks)</p>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={GROWTH_DATA}>
                  <defs>
                    <linearGradient id="taskGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d46a" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#22d46a" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="week" tick={{ fill: "#6b7280", fontSize: 11, fontFamily: "'Barlow', sans-serif" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#6b7280", fontSize: 11, fontFamily: "'Barlow', sans-serif" }} axisLine={false} tickLine={false} width={24} />
                  <Tooltip content={<AdminTooltip />} cursor={{ stroke: "rgba(255,255,255,0.06)", strokeWidth: 1 }} />
                  <Area type="monotone" dataKey="tasks" name="Tasks" stroke="#22d46a" strokeWidth={1.5} fill="url(#taskGrad)" dot={false} />
                  <Area type="monotone" dataKey="users" name="Users" stroke="#38bdf8" strokeWidth={1.5} fill="url(#userGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Resource meters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: "CPU Usage", value: 23, color: "bg-primary" },
                { label: "Memory", value: 61, color: "bg-sky-400" },
                { label: "Storage", value: 38, color: "bg-amber-400" },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-secondary/30 rounded p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground uppercase tracking-widest" style={{ fontFamily: "'Barlow', sans-serif" }}>{label}</span>
                    <span className="text-sm font-bold text-foreground" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{value}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Status indicators */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "API", status: "Operational" },
                { label: "Database", status: "Operational" },
                { label: "Auth", status: "Operational" },
                { label: "Storage", status: "Degraded" },
              ].map(({ label, status }) => (
                <div key={label} className="bg-secondary/30 rounded p-3 flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${status === "Operational" ? "bg-primary" : "bg-amber-400"}`} />
                  <div>
                    <p className="text-xs font-medium text-foreground" style={{ fontFamily: "'Barlow', sans-serif" }}>{label}</p>
                    <p className={`text-[10px] ${status === "Operational" ? "text-primary" : "text-amber-400"}`} style={{ fontFamily: "'DM Sans', sans-serif" }}>{status}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reports tab */}
        {tab === "reports" && (
          <div className="p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4" style={{ fontFamily: "'Barlow', sans-serif" }}>Generated Reports</p>
              <div className="space-y-3">
                {reports.map((report) => (
                  <div key={report.id} className="bg-card border border-border rounded p-4 hover:bg-secondary/30 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className={`w-10 h-10 rounded flex items-center justify-center flex-shrink-0 ${report.format === "pdf" ? "bg-red-400/10 text-red-400" : "bg-primary/10 text-primary"}`}>
                          {report.format === "pdf" ? <FileText size={18} /> : <FileCheck size={18} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground" style={{ fontFamily: "'Barlow', sans-serif" }}>{report.name}</p>
                          <p className="text-xs text-muted-foreground mt-1" style={{ fontFamily: "'DM Sans', sans-serif" }}>{report.description}</p>
                          <div className="flex items-center gap-3 mt-2 flex-wrap">
                            <span className="text-[10px] text-muted-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>Generated: {report.generatedDate}</span>
                            <span className="text-[10px] text-muted-foreground" style={{ fontFamily: "'DM Sans', sans-serif" }}>Size: {report.size}</span>
                            <span className={`text-[10px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded border ${report.format === "pdf" ? "border-red-400/30 text-red-400" : "border-primary/30 text-primary"}`} style={{ fontFamily: "'Barlow', sans-serif" }}>{report.format.toUpperCase()}</span>
                          </div>
                        </div>
                      </div>
                      <button onClick={() => handleDownloadReport(report.id, report.name, report.format)} className="flex items-center gap-2 bg-primary text-primary-foreground px-3 py-2 rounded text-xs font-semibold hover:bg-primary/90 transition-all flex-shrink-0" style={{ fontFamily: "'Barlow', sans-serif" }}>
                        <Download size={13} />Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <button onClick={() => setShowGenerateReport(true)} className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded text-sm font-semibold hover:bg-primary/90 transition-all" style={{ fontFamily: "'Barlow', sans-serif" }}>
                <Plus size={14} />Generate New Report
              </button>
            </div>

            {/* Generate Report Modal */}
            {showGenerateReport && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-card border border-border rounded-lg p-6 max-w-md w-full mx-4">
                  <h3 className="text-lg font-bold text-foreground mb-4" style={{ fontFamily: "'Barlow', sans-serif" }}>Generate New Report</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Report Name</label>
                      <input type="text" value={reportName} onChange={(e) => setReportName(e.target.value)}
                        placeholder="e.g., Weekly Summary"
                        className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50"
                        style={{ fontFamily: "'DM Sans', sans-serif" }} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Report Type</label>
                      <select value={reportType} onChange={(e) => setReportType(e.target.value as Report["type"])}
                        className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                        style={{ fontFamily: "'DM Sans', sans-serif" }}>
                        <option value="task_summary">Task Summary</option>
                        <option value="user_activity">User Activity</option>
                        <option value="completion_stats">Completion Statistics</option>
                        <option value="performance">Performance Analysis</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Export Format</label>
                      <select value={reportFormat} onChange={(e) => setReportFormat(e.target.value as "excel" | "pdf")}
                        className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                        style={{ fontFamily: "'DM Sans', sans-serif" }}>
                        <option value="excel">Excel (.xlsx)</option>
                        <option value="pdf">PDF (.pdf)</option>
                      </select>
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button onClick={() => setShowGenerateReport(false)} className="flex-1 border border-border text-muted-foreground rounded py-2.5 hover:text-foreground transition-colors text-sm font-semibold" style={{ fontFamily: "'Barlow', sans-serif" }}>Cancel</button>
                      <button onClick={handleGenerateReport} disabled={!reportName.trim()} className="flex-1 bg-primary text-primary-foreground rounded py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 transition-all" style={{ fontFamily: "'Barlow', sans-serif" }}>Generate</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Settings tab */}
        {tab === "settings" && (
          <div className="p-5 space-y-6 max-w-lg">
            {/* System Name Customization */}
            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3" style={{ fontFamily: "'Barlow', sans-serif" }}>System Name</label>
              <select value={systemName} onChange={(e) => setSystemName(e.target.value)}
                className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                {SYSTEM_NAMES.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground mt-2" style={{ fontFamily: "'DM Sans', sans-serif" }}>Customize your application title</p>
            </div>

            <div className="border-t border-border" />
            
            {[
              { label: "Maintenance mode", desc: "Prevents non-admin logins during updates.", value: maintenanceMode, set: setMaintenanceMode, danger: true },
              { label: "Email notifications", desc: "Send email digests to all team members.", value: emailNotifs, set: setEmailNotifs, danger: false },
              { label: "Two-factor authentication", desc: "Require 2FA for all users on next login.", value: twoFactor, set: setTwoFactor, danger: false },
            ].map(({ label, desc, value, set, danger }) => (
              <div key={label} className={`flex items-center justify-between gap-6 p-4 rounded border ${danger && value ? "border-red-400/30 bg-red-400/5" : "border-border bg-card"}`}>
                <div>
                  <p className={`text-sm font-medium ${danger && value ? "text-red-400" : "text-foreground"}`} style={{ fontFamily: "'Barlow', sans-serif" }}>{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5" style={{ fontFamily: "'DM Sans', sans-serif" }}>{desc}</p>
                </div>
                <button onClick={() => set((v: boolean) => !v)}
                  className={`relative w-10 h-5 rounded-full flex-shrink-0 transition-colors ${value ? (danger ? "bg-red-400" : "bg-primary") : "bg-switch-background"}`}>
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${value ? "left-5" : "left-0.5"}`} />
                </button>
              </div>
            ))}

            <div className="pt-2 border-t border-border">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3" style={{ fontFamily: "'Barlow', sans-serif" }}>Danger zone</p>
              <div className="flex gap-3">
                <button className="flex items-center gap-2 border border-red-400/30 text-red-400 px-4 py-2 rounded text-xs font-semibold hover:bg-red-400/10 transition-colors" style={{ fontFamily: "'Barlow', sans-serif" }}>
                  <Ban size={13} />Clear all tasks
                </button>
                <button className="flex items-center gap-2 border border-red-400/30 text-red-400 px-4 py-2 rounded text-xs font-semibold hover:bg-red-400/10 transition-colors" style={{ fontFamily: "'Barlow', sans-serif" }}>
                  <Trash2 size={13} />Reset workspace
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Invite modal */}
      {showInvite && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowInvite(false)}>
          <div className="bg-card border border-border rounded-lg w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="font-bold text-foreground" style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: "1.1rem", letterSpacing: "0.02em" }}>INVITE USER</h2>
              <button onClick={() => setShowInvite(false)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Email address</label>
                <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@company.com" autoFocus
                  className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50"
                  style={{ fontFamily: "'DM Sans', sans-serif" }} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-1.5" style={{ fontFamily: "'Barlow', sans-serif" }}>Role</label>
                <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as UserRole)}
                  className="w-full bg-input-background border border-border rounded px-3.5 py-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}>
                  <option value="viewer">Viewer</option>
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowInvite(false)} className="flex-1 border border-border text-muted-foreground rounded py-2.5 hover:text-foreground transition-colors text-sm font-semibold" style={{ fontFamily: "'Barlow', sans-serif" }}>Cancel</button>
                <button onClick={handleInvite} disabled={!inviteEmail.trim()} className="flex-1 bg-primary text-primary-foreground rounded py-2.5 text-sm font-semibold hover:bg-primary/90 disabled:opacity-40 transition-all" style={{ fontFamily: "'Barlow', sans-serif" }}>Send invite</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Dashboard ──────────────────────────────────────────────────────────────
function Dashboard({ userName, onLogout }: { userName: string; onLogout: () => void }) {
  const [todos, setTodos] = useState<Todo[]>(SEED_TODOS);
  const [filter, setFilter] = useState<Filter>("all");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [activeNav, setActiveNav] = useState<NavPage>("dashboard");
  const [dragId, setDragId] = useState<number | null>(null);
  const [systemName, setSystemName] = useState("TASKFLOW");
  const dragOver = useRef<number | null>(null);

  const stats = useMemo(() => ({
    total: todos.length,
    completed: todos.filter((t) => t.completed).length,
    active: todos.filter((t) => !t.completed).length,
    overdue: todos.filter((t) => isOverdue(t)).length,
  }), [todos]);

  const filtered = useMemo(() => {
    let result = todos;
    if (filter === "active") result = result.filter((t) => !t.completed);
    if (filter === "completed") result = result.filter((t) => t.completed);
    if (activeTag) result = result.filter((t) => t.tags.includes(activeTag));
    if (search.trim()) result = result.filter((t) => t.text.toLowerCase().includes(search.toLowerCase()) || t.notes.toLowerCase().includes(search.toLowerCase()));
    return result;
  }, [todos, filter, activeTag, search]);

  const usedTags = useMemo(() => [...new Set(todos.flatMap((t) => t.tags))], [todos]);

  const toggle = (id: number) => setTodos((p) => p.map((t) => t.id === id ? { ...t, completed: !t.completed } : t));
  const remove = (id: number) => setTodos((p) => p.filter((t) => t.id !== id));
  const update = (id: number, patch: Partial<Todo>) => setTodos((p) => p.map((t) => t.id === id ? { ...t, ...patch } : t));

  const addTodo = (data: Omit<Todo, "id" | "createdAt" | "subtasks">) => {
    setTodos((p) => [{ ...data, id: Date.now(), createdAt: new Date(), subtasks: [] }, ...p]);
  };

  // Drag-to-reorder
  const handleDragStart = (id: number) => setDragId(id);
  const handleDragEnter = (id: number) => { dragOver.current = id; };
  const handleDragEnd = () => {
    if (dragId === null || dragOver.current === null || dragId === dragOver.current) {
      setDragId(null); dragOver.current = null; return;
    }
    setTodos((prev) => {
      const arr = [...prev];
      const fromIdx = arr.findIndex((t) => t.id === dragId);
      const toIdx = arr.findIndex((t) => t.id === dragOver.current);
      const [item] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, item);
      return arr;
    });
    setDragId(null); dragOver.current = null;
  };

  const completionRate = todos.length ? Math.round((stats.completed / todos.length) * 100) : 0;

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "todos", label: "My Tasks", icon: ListTodo },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "admin", label: "Admin", icon: ShieldCheck },
  ] as const;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-card border-r border-border flex-shrink-0">
        <div className="p-5 border-b border-border">
          <span className="text-primary font-bold text-lg tracking-tight" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{systemName}</span>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveNav(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-colors ${activeNav === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"}`}
              style={{ fontFamily: "'Barlow', sans-serif" }}>
              <Icon size={15} />{label}
            </button>
          ))}

          {/* Tag filters */}
          {usedTags.length > 0 && (
            <div className="pt-4">
              <p className="px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2" style={{ fontFamily: "'Barlow', sans-serif" }}>
                <Tag size={9} className="inline mr-1" />Tags
              </p>
              {usedTags.map((tag) => (
                <button key={tag} onClick={() => { setActiveTag(activeTag === tag ? null : tag); setActiveNav("todos"); }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs transition-colors ${activeTag === tag ? "text-foreground bg-secondary" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`}
                  style={{ fontFamily: "'Barlow', sans-serif" }}>
                  <span className={`w-1.5 h-1.5 rounded-full ${tagColor(tag).includes("violet") ? "bg-violet-400" : tagColor(tag).includes("cyan") ? "bg-cyan-400" : "bg-primary"}`} />
                  {tag}
                </button>
              ))}
            </div>
          )}
        </nav>
        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-3 px-3 py-2 mb-1">
            <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0" style={{ fontFamily: "'Barlow', sans-serif" }}>
              {userName.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm text-foreground truncate" style={{ fontFamily: "'DM Sans', sans-serif" }}>{userName}</span>
          </div>
          <button onClick={onLogout} className="w-full flex items-center gap-3 px-3 py-2 rounded text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" style={{ fontFamily: "'Barlow', sans-serif" }}>
            <LogOut size={14} />Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="sticky top-0 bg-background/90 backdrop-blur border-b border-border px-6 py-4 flex items-center justify-between z-10 gap-4">
          <div className="flex-shrink-0">
            <h1 className="text-lg font-bold text-foreground leading-none" style={{ fontFamily: "'Barlow Condensed', sans-serif", letterSpacing: "0.03em" }}>
              {activeNav === "dashboard" ? "DASHBOARD" : activeNav === "todos" ? "MY TASKS" : activeNav === "analytics" ? "ANALYTICS" : "ADMIN PANEL"}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5" style={{ fontFamily: "'DM Sans', sans-serif" }}>{TODAY}</p>
          </div>

          {(activeNav === "todos" || activeNav === "dashboard") && (
            <div className="flex-1 max-w-xs relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); if (activeNav === "dashboard") setActiveNav("todos"); }}
                placeholder="Search tasks…"
                className="w-full bg-input-background border border-border rounded pl-8 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          <button onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded text-sm font-semibold hover:bg-primary/90 active:scale-[0.98] transition-all flex-shrink-0"
            style={{ fontFamily: "'Barlow', sans-serif" }}>
            <Plus size={15} />New Task
          </button>
        </header>

        {/* Dashboard overview */}
        {activeNav === "dashboard" && (
          <div className="p-6 space-y-6 max-w-4xl">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard label="Total" value={stats.total} icon={BarChart3} color="bg-sky-400/10 text-sky-400" />
              <StatCard label="Completed" value={stats.completed} icon={CheckCheck} color="bg-primary/10 text-primary" />
              <StatCard label="Active" value={stats.active} icon={Clock} color="bg-amber-400/10 text-amber-400" />
              <StatCard label="Overdue" value={stats.overdue} icon={AlertCircle} color="bg-red-400/10 text-red-400" />
            </div>
            <div className="bg-card border border-border rounded p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily: "'Barlow', sans-serif" }}>Overall Progress</span>
                <span className="text-sm font-bold text-foreground" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>{completionRate}%</span>
              </div>
              <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${completionRate}%` }} />
              </div>
              <p className="text-xs text-muted-foreground mt-2" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                {stats.completed} of {stats.total} tasks completed
              </p>
            </div>

            {/* Recent tasks preview */}
            <div className="bg-card border border-border rounded overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest" style={{ fontFamily: "'Barlow', sans-serif" }}>Recent Tasks</p>
                <button onClick={() => setActiveNav("todos")} className="text-xs text-primary hover:text-primary/70 transition-colors" style={{ fontFamily: "'Barlow', sans-serif" }}>View all</button>
              </div>
              {todos.slice(0, 4).map((todo) => (
                <div key={todo.id} className="flex items-center gap-3 px-5 py-3 border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                  <button onClick={() => toggle(todo.id)} className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0">
                    {todo.completed ? <CheckCircle2 size={16} className="text-primary" /> : <Circle size={16} />}
                  </button>
                  <span className={`text-sm flex-1 min-w-0 truncate ${todo.completed ? "line-through text-muted-foreground" : "text-foreground"}`} style={{ fontFamily: "'DM Sans', sans-serif" }}>
                    {todo.text}
                  </span>
                  <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded border flex-shrink-0 ${PRIORITY_STYLE[todo.priority]}`} style={{ fontFamily: "'Barlow', sans-serif" }}>
                    {todo.priority}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Todos view */}
        {activeNav === "todos" && (
          <div className="p-6 max-w-4xl">
            <div className="bg-card border border-border rounded overflow-hidden">
              {/* Filters */}
              <div className="flex items-center border-b border-border">
                {(["all", "active", "completed"] as Filter[]).map((f) => (
                  <button key={f} onClick={() => setFilter(f)}
                    className={`px-5 py-3 text-xs font-semibold uppercase tracking-widest transition-colors ${filter === f ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
                    style={{ fontFamily: "'Barlow', sans-serif" }}>
                    {f}
                    <span className="ml-1.5 opacity-50">
                      {f === "all" ? todos.length : f === "active" ? stats.active : stats.completed}
                    </span>
                  </button>
                ))}
                {activeTag && (
                  <div className="ml-auto mr-3 flex items-center gap-1.5">
                    <span className={`text-[10px] px-2 py-0.5 rounded border font-medium ${tagColor(activeTag)}`} style={{ fontFamily: "'Barlow', sans-serif" }}>{activeTag}</span>
                    <button onClick={() => setActiveTag(null)} className="text-muted-foreground hover:text-foreground"><X size={12} /></button>
                  </div>
                )}
              </div>

              {filtered.length === 0 ? (
                <div className="py-16 text-center">
                  <FileText size={28} className="mx-auto text-muted-foreground/20 mb-3" />
                  <p className="text-muted-foreground text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                    {search ? `No tasks match "${search}"` : "No tasks here. Add one above."}
                  </p>
                </div>
              ) : (
                <div>
                  {filtered.map((todo) => (
                    <div key={todo.id}
                      draggable
                      onDragStart={() => handleDragStart(todo.id)}
                      onDragEnter={() => handleDragEnter(todo.id)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) => e.preventDefault()}
                    >
                      <TodoItem
                        todo={todo}
                        onToggle={() => toggle(todo.id)}
                        onDelete={() => remove(todo.id)}
                        onUpdate={(patch) => update(todo.id, patch)}
                        isDragging={dragId === todo.id}
                        dragHandleProps={{}}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-3 text-xs text-muted-foreground text-right" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Drag rows to reorder
            </p>
          </div>
        )}

        {/* Analytics view */}
        {activeNav === "analytics" && <AnalyticsView todos={todos} />}

        {/* Admin panel */}
        {activeNav === "admin" && (
          <div onClick={() => {}} onMouseDown={() => {}}>
            <AdminPanel todos={todos} systemName={systemName} setSystemName={setSystemName} />
          </div>
        )}
      </main>

      {showModal && (
        <AddTodoModal onAdd={addTodo} onClose={() => setShowModal(false)} />
      )}
    </div>
  );
}

// ── Root ───────────────────────────────────────────────────────────────────
export default function App() {
  const [userName, setUserName] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Map<string, string>>(new Map());

  const handleCreateAccount = (email: string, password: string) => {
    setAccounts(new Map(accounts).set(email, password));
  };

  const handleLogin = (email: string, password: string): boolean => {
    const storedPassword = accounts.get(email);
    return storedPassword === password;
  };

  if (!userName) return <LoginPage onLogin={setUserName} onCreateAccount={handleCreateAccount} onVerifyLogin={handleLogin} hasExistingAccounts={accounts.size > 0} />;
  return <Dashboard userName={userName} onLogout={() => setUserName(null)} />;
}
