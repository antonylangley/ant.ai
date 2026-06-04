// ============================================================
// Ant.AI — Dashboard Dark
// Components: AppShell, TodayDashboard, AskCard, AgendaCard,
//   UpcomingCard, GoalsCard, FocusCard, InsightsCard,
//   ChatThread + EventSlip, CalendarView, TasksView, DocsView, MemoryView
// ============================================================

const { useState, useEffect, useRef, useMemo, useLayoutEffect } = React;
const DOCS_API_BASE = "http://localhost:8000";

// ------------------------------------------------------------
// Icon — minimal stroke set
// ------------------------------------------------------------
function Icon({ name, size = 16, stroke = 1.7, ...rest }) {
  const p = {
    width: size, height: size, viewBox: "0 0 24 24",
    fill: "none", stroke: "currentColor",
    strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round",
    ...rest,
  };
  switch (name) {
    case "home":     return (<svg {...p}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>);
    case "calendar": return (<svg {...p}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg>);
    case "tasks":    return (<svg {...p}><path d="M9 11l3 3 7-7"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>);
    case "docs":     return (<svg {...p}><path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>);
    case "memory":   return (<svg {...p}><path d="M12 3a4 4 0 0 0-4 4v1a3 3 0 0 0-2 5.7A3 3 0 0 0 8 19a3 3 0 0 0 4 1.5A3 3 0 0 0 16 19a3 3 0 0 0 2-5.3A3 3 0 0 0 16 8V7a4 4 0 0 0-4-4z"/></svg>);
    case "settings": return (<svg {...p}><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4.9a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.5a7 7 0 0 0-2 1.2l-2.4-.9-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-.9a7 7 0 0 0 2 1.2L10 21h4l.5-2.5a7 7 0 0 0 2-1.2l2.4.9 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/></svg>);
    case "bell":     return (<svg {...p}><path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 3h16zM10 19a2 2 0 0 0 4 0"/></svg>);
    case "search":   return (<svg {...p}><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>);
    case "plus":     return (<svg {...p}><path d="M12 5v14M5 12h14"/></svg>);
    case "upload":   return (<svg {...p}><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>);
    case "code":     return (<svg {...p}><path d="M8 9l-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/></svg>);
    case "database": return (<svg {...p}><ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v7c0 1.7 3.1 3 7 3s7-1.3 7-3V5"/><path d="M5 12v7c0 1.7 3.1 3 7 3s7-1.3 7-3v-7"/></svg>);
    case "link":     return (<svg {...p}><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/></svg>);
    case "send":     return (<svg {...p}><path d="M12 19V5M5 12l7-7 7 7"/></svg>);
    case "spark":    return (<svg {...p}><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z"/><path d="M19 14l.7 2 2 .7-2 .7L19 19.4l-.7-2-2-.7 2-.7z"/></svg>);
    case "mic":      return (<svg {...p}><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>);
    case "book":     return (<svg {...p}><path d="M4 4v16a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V7l-3-3H5a1 1 0 0 0-1 0z"/><path d="M9 13h6M9 17h4"/></svg>);
    case "users":    return (<svg {...p}><circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><circle cx="17" cy="9" r="3"/><path d="M16 20a6 6 0 0 1 6-6"/></svg>);
    case "flag":     return (<svg {...p}><path d="M5 21V4M5 4h12l-2 4 2 4H5"/></svg>);
    case "target":   return (<svg {...p}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>);
    case "leaf":     return (<svg {...p}><path d="M3 21c0-10 5-15 18-15-2 13-8 18-18 15z"/><path d="M3 21l9-9"/></svg>);
    case "dumbbell": return (<svg {...p}><path d="M3 12h2M19 12h2M7 8v8M9 6v12M15 6v12M17 8v8"/></svg>);
    case "more":     return (<svg {...p}><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>);
    default: return null;
  }
}

// ------------------------------------------------------------
// AppShell
// ------------------------------------------------------------
function AppShell({ children, activeNav, onNav, headerTitle, headerSub, dateLabel, onAskClick }) {
  const navItems = [
    { id: "today",    label: "Today",    icon: "home",     kb: "T" },
    { id: "calendar", label: "Calendar", icon: "calendar", kb: "C" },
    { id: "tasks",    label: "Tasks",    icon: "tasks",    kb: "K", badge: 4 },
    { id: "docs",     label: "Docs",     icon: "docs",     kb: "D" },
    { id: "memory",   label: "Memory",   icon: "memory",   kb: "M" },
    { id: "workspaces", label: "Workspaces", icon: "book", kb: "W" },
  ];

  return (
    <div className="app">
      <aside className="rail">
        <div className="rail-brand">
          <div className="brand-mark">A</div>
          <div className="brand-text">Ant<span className="dot">.</span><span className="ai">AI</span></div>
        </div>

        <button className="rail-search">
          <Icon name="search" size={14} />
          <span>Search anything…</span>
          <span className="kbd">⌘K</span>
        </button>

        <nav className="rail-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`rail-nav-item ${activeNav === item.id ? "active" : ""}`}
              onClick={() => onNav(item.id)}
            >
              <span className="ico"><Icon name={item.icon} size={15} /></span>
              <span>{item.label}</span>
              {item.badge ? <span className="badge">{item.badge}</span> : <span className="kb">⌘{item.kb}</span>}
            </button>
          ))}
        </nav>

        <div className="rail-section">Workspace</div>
        <nav className="rail-nav">
          <button className="rail-nav-item">
            <span className="ico"><Icon name="bell" size={15} /></span>
            <span>Notifications</span>
            <span className="badge">2</span>
          </button>
          <button className="rail-nav-item">
            <span className="ico"><Icon name="settings" size={15} /></span>
            <span>Settings</span>
            <span className="kb">⌘,</span>
          </button>
        </nav>

        <div className="rail-spacer" />

        <div className="rail-upgrade">
          <h4>Connect your calendar</h4>
          <p>Plug in Google Calendar so I can read and write events directly.</p>
          <button className="btn-up">Connect →</button>
        </div>

        <button className="rail-user">
          <div className="rail-avatar">AY</div>
          <div style={{minWidth:0}}>
            <div className="rail-user-name">Antony Yang</div>
            <div className="rail-user-meta">FREE · 18 LEFT</div>
          </div>
          <Icon name="more" size={16} className="more" />
        </button>
      </aside>

      <main className="main">
        <header className="header">
          <h1>{headerTitle}</h1>
          <div className="header-actions">
            <button className="ask-pill" onClick={onAskClick}>
              <Icon name="spark" size={14} />
              <span>Ask Ant.AI</span>
            </button>
            <div className="date-chip">
              <Icon name="calendar" size={13} />
              <span>{dateLabel}</span>
            </div>
          </div>
        </header>

        <div className="view">
          {children}
        </div>
      </main>
    </div>
  );
}

// ------------------------------------------------------------
// AskCard — gradient hero card with composer + suggested chips
// ------------------------------------------------------------
function AskCard({ value, onChange, onSubmit, suggestions, modelChoice, modelOptions, onModelChange }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }, [value]);

  const submit = () => { if (value.trim()) onSubmit(value); };
  const handleKey = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } };

  return (
    <div className="ask-card">
      <div className="ask-card-head">
        <span className="ask-card-eye">— Ant.AI / command</span>
      </div>
      <h2 className="ask-card-title">
        What's the<br/>plan, Antony?
      </h2>
      <div className="composer">
        <textarea
          ref={ref}
          rows={1}
          placeholder="Add a deadline, plan a week, ask about tomorrow…"
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKey}
        />
        <button
          className="send"
          onClick={submit}
          disabled={!value.trim()}
          aria-label="Send"
        >↑</button>
      </div>
      {modelOptions?.length > 0 && (
        <div className="ask-card-meta">
          <label className="model-picker">
            <span>Model</span>
            <select value={modelChoice} onChange={e => onModelChange?.(e.target.value)}>
              {modelOptions.map(option => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      <div className="ask-card-pills">
        {suggestions.slice(0, 4).map((s, i) => (
          <button key={i} className="ask-card-pill" onClick={() => onSubmit(s.full || s.short || s)}>
            {s.short}
          </button>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// AgendaCard — today's schedule (big left card, like "Balance")
// ------------------------------------------------------------
function AgendaCard() {
  const items = [
    { t: "08:30", title: "Morning walk",                            tag: "focus", italic: "30 min · with notebook" },
    { t: "10:30", title: "COMS 4995 — Diffusion models",            tag: "class", italic: "Mudd 633" },
    { t: "12:45", title: "Lunch with Maya",                          italic: "Atla, 110th & Bway" },
    { t: "14:00", title: "Deep work — thesis chapter 3",            tag: "focus", italic: "draft outline, lit review" },
    { t: "16:00", title: "Internship standup",                       italic: "Anthropic · #applied-research" },
  ];
  return (
    <div className="agenda-card">
      <div className="agenda-head">
        <span className="meta">— Today / Friday, May 22</span>
        <span className="meta" style={{color:"var(--lime)"}}>5 events</span>
      </div>
      <div className="agenda-count">
        <span className="num">5</span>
        <span className="unit">events today</span>
      </div>
      <p className="agenda-blurb">
        Two protected blocks for deep work. Nothing scheduled after 5:30 — your evening is open.
      </p>
      <div className="agenda-blocks">
        {items.map((it, i) => (
          <div className="agenda-row" key={i}>
            <span className="t">{it.t}</span>
            <span className="ti">
              {it.title}
              {it.italic && <em>{it.italic}</em>}
            </span>
            {it.tag && <span className={`pill ${it.tag}`}>{it.tag}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// UpcomingCard — next few days events list
// ------------------------------------------------------------
function UpcomingCard() {
  const items = [
    { icon: "dumbbell", color: "lime",   title: "Squash with Daniel",     sub: "30 MIN",   when: "TOMORROW", day: "9:00 AM" },
    { icon: "users",    color: "blue",   title: "1:1 with Sarah",          sub: "ANTHROPIC", when: "WED",      day: "1:00 PM" },
    { icon: "book",     color: "pink",   title: "PSet 4 due — diffusion", sub: "COMS 4995", when: "WED",      day: "11:59 PM" },
    { icon: "flag",     color: "violet", title: "Columbia AI deadline",   sub: "GRAD APP",  when: "DEC 15",   day: "23:59" },
  ];
  return (
    <div className="upcoming">
      <div className="upcoming-head">
        <h3>Coming up</h3>
        <span className="meta">— 4 items</span>
      </div>
      {items.map((it, i) => (
        <div className="up-row" key={i}>
          <div className={`ic ${it.color}`}>
            <Icon name={it.icon} size={16} />
          </div>
          <div>
            <div className="ti">{it.title}</div>
            <em>{it.sub}</em>
          </div>
          <div className="when">
            {it.when}
            <span className="day">{it.day}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------
// GoalsCard — habits/goals with progress bars
// ------------------------------------------------------------
function GoalsCard() {
  const goals = [
    { name: "Thesis writing",       pct: 62, color: "blue",  icon: "book" },
    { name: "Daily walk · 30 days", pct: 80, color: "lime",  icon: "leaf" },
    { name: "Inbox to zero",        pct: 35, color: "pink",  icon: "target" },
    { name: "Reading · 20 books",   pct: 55, color: "violet",icon: "book" },
  ];
  return (
    <div className="goals">
      <div className="upcoming-head">
        <h3>Goals · this quarter</h3>
        <span className="meta">— 4 active</span>
      </div>
      {goals.map((g, i) => (
        <div className="goal" key={i}>
          <div className={`ic ${g.color}`}><Icon name={g.icon} size={14} /></div>
          <div className="goal-info">
            <div className="row1">
              <span className="name">{g.name}</span>
              <span className="pct">{g.pct}%</span>
            </div>
            <div className={`goal-bar ${g.color === "lime" ? "" : g.color}`}>
              <i style={{ width: g.pct + "%" }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------
// FocusCard — focus time chart (like Cash Flow)
// ------------------------------------------------------------
function FocusCard() {
  // Mock sparkline values
  const pts = [12, 18, 26, 22, 34, 30, 38, 42, 36, 44, 50, 46];
  const w = 280, h = 60, pad = 6;
  const max = Math.max(...pts);
  const path = pts.map((v, i) => {
    const x = pad + (i / (pts.length - 1)) * (w - pad * 2);
    const y = h - pad - (v / max) * (h - pad * 2);
    return `${i === 0 ? "M" : "L"}${x},${y}`;
  }).join(" ");

  return (
    <div className="focus-card">
      <div className="upcoming-head">
        <h3>Focus this week</h3>
        <span className="meta">— hrs / day</span>
      </div>
      <div className="focus-stats">
        <div className="focus-stat">
          <span className="lbl">Deep work</span>
          <span className="v">14.5<span style={{fontSize:14,color:"var(--ink-mute)",fontWeight:400}}> hrs</span></span>
        </div>
        <div className="focus-stat">
          <span className="lbl">Meetings</span>
          <span className="v dim">6.2<span style={{fontSize:14,color:"var(--ink-mute)",fontWeight:400}}> hrs</span></span>
        </div>
        <span className="focus-delta">+2.3 hrs vs last wk</span>
      </div>
      <div className="focus-chart">
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="focus-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"  stopColor="oklch(0.88 0.12 215)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="oklch(0.88 0.12 215)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${path} L${w-6},${h-6} L${6},${h-6} Z`} fill="url(#focus-grad)" />
          <path d={path} stroke="oklch(0.88 0.12 215)" strokeWidth="1.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// InsightsCard — blue/violet gradient AI insights
// ------------------------------------------------------------
function InsightsCard({ onAccept }) {
  return (
    <div className="insights">
      <div className="insights-head">
        <h3>Ant.AI · insights</h3>
        <span className="live"><span className="pulse" />LIVE</span>
      </div>
      <div className="insight">
        <span className="lbl">Pattern</span>
        <div className="body">
          You're <strong>most productive</strong> between <strong>1:30 — 3:30 PM</strong>. Last week you spent 4 of those hours in meetings — only 2 protected.
        </div>
      </div>
      <div className="insight">
        <span className="lbl">Suggestion</span>
        <div className="body">
          Auto-block <strong>1:30–3:30 PM</strong> as "deep work" Mon–Thu. I'll quietly decline lower-priority meetings and reschedule them around it.
        </div>
      </div>
      <button className="insights-apply" onClick={onAccept}>
        <Icon name="spark" size={14} /> Apply recommendation
      </button>
    </div>
  );
}

// ------------------------------------------------------------
// TodayDashboard — composes all the cards
// ------------------------------------------------------------
function TodayDashboard({ value, onChange, onSubmit, suggestions, onAcceptInsight, modelChoice, modelOptions, onModelChange }) {
  return (
    <div className="dash">
      <div className="dash-col">
        <AgendaCard />
        <div className="dash-row">
          <GoalsCard />
          <FocusCard />
        </div>
      </div>
      <div className="dash-col">
        <AskCard
          value={value} onChange={onChange} onSubmit={onSubmit}
          suggestions={suggestions}
          modelChoice={modelChoice}
          modelOptions={modelOptions}
          onModelChange={onModelChange}
        />
        <UpcomingCard />
        <InsightsCard onAccept={onAcceptInsight} />
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// EventSlip — calendar event card (in chat)
// ------------------------------------------------------------
function toDateInputValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function toTimeInputValue(date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function eventToForm(event) {
  const date = new Date(event.start);
  return {
    title: event.title || "",
    date: toDateInputValue(date),
    time: event.allDay ? "09:00" : toTimeInputValue(date),
    duration: event.duration || "1 hr",
    description: event.description || "",
    location: event.location || "",
    attendees: event.attendees || "",
    allDay: Boolean(event.allDay),
  };
}

function formToEvent(form, fallback) {
  const [year, month, day] = form.date.split("-").map(Number);
  const [hours, minutes] = form.time.split(":").map(Number);
  const start = new Date(year, month - 1, day, form.allDay ? 23 : hours, form.allDay ? 59 : minutes, 0, 0);
  return {
    ...fallback,
    title: form.title.trim() || fallback.title,
    start: start.toISOString(),
    duration: form.duration.trim() || fallback.duration,
    description: form.description.trim(),
    location: form.location.trim() || null,
    attendees: form.attendees.trim() || null,
    allDay: form.allDay,
  };
}

function EventSlip({ event, status, onAdd, onEdit, onCancel }) {
  const [state, setState] = useState("draft");
  const [editableEvent, setEditableEvent] = useState(event);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(() => eventToForm(event));
  const formRef = useRef(form);
  const currentState = status || state;

  useEffect(() => {
    const nextForm = eventToForm(event);
    setEditableEvent(event);
    formRef.current = nextForm;
    setForm(nextForm);
  }, [event]);

  const updateForm = (edits) => {
    formRef.current = { ...formRef.current, ...edits };
    setForm(formRef.current);
  };

  const date = new Date(editableEvent.start);
  const mon = date.toLocaleString("en-US", { month: "short" }).toUpperCase();
  const day = date.getDate();
  const wday = date.toLocaleString("en-US", { weekday: "long" });
  const time = editableEvent.allDay
    ? "All day"
    : date.toLocaleString("en-US", { hour: "numeric", minute: "2-digit" });

  const isAdded = currentState === "added";
  const isDismissed = currentState === "dismissed";

  const commitEdit = () => {
    const nextEvent = formToEvent(formRef.current, editableEvent);
    setEditableEvent(nextEvent);
    setIsEditing(false);
    onEdit?.(nextEvent);
    return nextEvent;
  };

  return (
    <div className="event-slip">
      <div className="slip-top">
        <div className="slip-date">
          <span className="mon">{mon}</span>
          <span className="day">{day}</span>
          <span className="wday">{wday}</span>
        </div>
        <div className="slip-info">
          <div className="slip-eyebrow">
            <span>Calendar action</span>
            <span className={`badge ${isAdded ? "added" : ""}`}>
              {isAdded ? "Added" : isDismissed ? "Dismissed" : "Draft"}
            </span>
          </div>
          <div className="slip-title">{editableEvent.title}</div>
          <div className="slip-meta">
            <span>{time}{editableEvent.duration ? ` · ${editableEvent.duration}` : ""}</span>
            {editableEvent.location && <span>{editableEvent.location}</span>}
            {editableEvent.attendees && <span>{editableEvent.attendees}</span>}
          </div>
          {editableEvent.description && <div className="slip-desc">{editableEvent.description}</div>}
          {editableEvent.sourceUrl && (
            <button
              className="slip-source"
              onClick={() => {
                const opened = window.open(editableEvent.sourceUrl, "_blank", "noopener,noreferrer");
                if (!opened) window.location.href = editableEvent.sourceUrl;
              }}
            >
              Open source: {editableEvent.sourceTitle || editableEvent.sourceUrl}
            </button>
          )}
        </div>
      </div>
      {isEditing && !isAdded && !isDismissed && (
        <div className="slip-edit">
          <label className="slip-edit-field wide">
            <span>Title</span>
            <input
              value={form.title}
              onInput={e => updateForm({ title: e.target.value })}
              onChange={e => updateForm({ title: e.target.value })}
            />
          </label>
          <label className="slip-edit-field">
            <span>Date</span>
            <input
              type="date"
              value={form.date}
              onInput={e => updateForm({ date: e.target.value })}
              onChange={e => updateForm({ date: e.target.value })}
            />
          </label>
          <label className="slip-edit-field">
            <span>Time</span>
            <input
              type="time"
              value={form.time}
              disabled={form.allDay}
              onInput={e => updateForm({ time: e.target.value })}
              onChange={e => updateForm({ time: e.target.value })}
            />
          </label>
          <label className="slip-edit-field">
            <span>Duration</span>
            <input
              value={form.duration}
              onInput={e => updateForm({ duration: e.target.value })}
              onChange={e => updateForm({ duration: e.target.value })}
            />
          </label>
          <label className="slip-edit-check">
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={e => updateForm({ allDay: e.target.checked })}
            />
            <span>All day</span>
          </label>
          <label className="slip-edit-field wide">
            <span>Description</span>
            <textarea
              rows={2}
              value={form.description}
              onInput={e => updateForm({ description: e.target.value })}
              onChange={e => updateForm({ description: e.target.value })}
            />
          </label>
          <div className="slip-edit-actions">
            <button
              onClick={commitEdit}
            >
              Apply changes
            </button>
            <button
              className="ghost"
              onClick={() => {
                const nextForm = eventToForm(editableEvent);
                formRef.current = nextForm;
                setForm(nextForm);
                setIsEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      <div className="slip-actions">
        {isDismissed ? (
          <span className="slip-action added">Dismissed</span>
        ) : !isAdded ? (
          <>
            <button className="slip-action primary" onClick={() => {
              const nextEvent = isEditing ? commitEdit() : editableEvent;
              setState("added");
              onAdd?.(nextEvent);
            }}>
              ↗ Add to calendar
            </button>
            <button className="slip-action" onClick={() => setIsEditing(v => !v)}>Edit</button>
            <button className="slip-action" onClick={() => { setState("dismissed"); onCancel?.("dismiss"); }}>Dismiss</button>
          </>
        ) : (
          <button className="slip-action added" onClick={() => { setState("draft"); onCancel?.("undo"); }}>
            ✓ Added to calendar — undo
          </button>
        )}
      </div>
    </div>
  );
}

function FileSlip({ file, action, note, onEdit }) {
  return (
    <div className="file-slip">
      <div className="file-slip-body">
        <div className="file-slip-header">
          <div className="file-slip-icon">📄</div>
          <div>
            <div className="file-slip-title">{file.name}</div>
            <div className="file-slip-meta">{action === "created" ? "File created" : "File updated"}</div>
          </div>
        </div>
        {note && <div className="file-slip-note">{note}</div>}
      </div>
      <div className="file-slip-actions">
        <button className="slip-action primary" onClick={onEdit}>Edit in workspaces</button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// Chat thread
// ------------------------------------------------------------
function ChatThread({ messages, isTyping, onAddEvent, onEditEvent, onCancelEvent, onOpenWorkspaceFile }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  return (
    <div className="thread-wrap" ref={ref}>
      <div className="thread">
        {messages.map(m => (
          <div key={m.id} className={`turn ${m.role}`}>
            <div className={`turn-who ${m.role}`}>
              <div className="avatar">{m.role === "user" ? "AY" : "A"}</div>
              <span className="name">{m.role === "user" ? "Antony" : "Ant.AI"}</span>
              <span className="time">· {m.time}</span>
            </div>
            <div className="turn-body">
              {m.kind === "text" && <p>{m.content}</p>}
              {m.kind === "calendar" && (
                <>
                  {m.content && <p>{m.content}</p>}
                  <EventSlip
                    event={m.event}
                    status={m.status}
                    onAdd={(updatedEvent) => onAddEvent?.(m.id, updatedEvent)}
                    onEdit={(updatedEvent) => onEditEvent?.(m.id, updatedEvent)}
                    onCancel={(action) => onCancelEvent?.(m.id, action)}
                  />
                </>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="turn assistant">
            <div className="turn-who assistant">
              <div className="avatar">A</div>
              <span className="name">Ant.AI</span>
              <span className="time">· thinking</span>
            </div>
            <div className="turn-body">
              <span className="typing-mark"><span className="dot"/><span className="dot"/><span className="dot"/></span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// Calendar view — month grid
// ============================================================
const MONTH_EVENTS = {
  // Keys are YYYY-MM-DD; values are arrays of { t, ti, tag }
  // Built dynamically below to align with `today`
};

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function buildMonthEvents(today) {
  const map = {};
  const set = (offset, evts) => {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    const k = dateKey(d);
    map[k] = evts;
  };
  set(0,  [{ t: "10:30", ti: "Diffusion models lecture", tag: "class" }, { t: "14:00", ti: "Deep work — thesis", tag: "focus" }, { t: "16:00", ti: "Standup", tag: "" }]);
  set(1,  [{ t: "09:00", ti: "Squash w/ Daniel", tag: "focus" }, { t: "11:00", ti: "Learning theory", tag: "class" }]);
  set(2,  [{ t: "10:30", ti: "Diffusion models lecture", tag: "class" }, { t: "13:00", ti: "1:1 Sarah", tag: "" }, { t: "23:59", ti: "PSet 4 due", tag: "pink" }]);
  set(3,  [{ t: "all", ti: "Spring break ↗", tag: "focus" }]);
  set(5,  [{ t: "13:00", ti: "Flight LGA→SFO", tag: "focus" }, { t: "19:30", ti: "Dinner w/ parents", tag: "" }]);
  set(6,  [{ t: "09:00", ti: "Hike Mt. Tam", tag: "focus" }]);
  set(8,  [{ t: "10:30", ti: "Lecture 13", tag: "class" }, { t: "15:00", ti: "Office hours", tag: "" }]);
  set(9,  [{ t: "11:00", ti: "Learning theory", tag: "class" }]);
  set(10, [{ t: "10:30", ti: "Lecture 14", tag: "class" }, { t: "23:59", ti: "PSet 5 due", tag: "pink" }]);
  set(15, [{ t: "all", ti: "Midterm — 4995", tag: "pink" }]);
  set(17, [{ t: "12:00", ti: "Coffee w/ Joon", tag: "" }]);
  set(20, [{ t: "19:00", ti: "Anthropic team dinner", tag: "" }]);
  return map;
}

function CalendarView({ today, addedEvents = [], focusDate = null, onDeleteEvent }) {
  const [monthCursor, setMonthCursor] = useState(() => new Date(today));
  const [selected, setSelected] = useState(dateKey(today));
  const events = useMemo(() => {
    const map = {};
    (addedEvents || []).forEach(event => {
      const date = new Date(event.start);
      const key = dateKey(date);
      const time = event.allDay
        ? "all"
        : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
      map[key] = [
        ...(map[key] || []),
        { t: time, ti: event.title, tag: "lime", source: event.source || "calendar", id: event.id },
      ];
    });
    return map;
  }, [addedEvents]);

  useEffect(() => {
    if (!focusDate) return;
    const date = new Date(focusDate);
    if (Number.isNaN(date.getTime())) return;
    setMonthCursor(new Date(date.getFullYear(), date.getMonth(), 1));
    setSelected(dateKey(date));
  }, [focusDate]);

  // Build month grid
  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const first = new Date(year, month, 1);
  const startWeekday = first.getDay(); // Sun=0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells = [];
  // Leading days from prev month
  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const dt = new Date(year, month - 1, d);
    cells.push({ dt, muted: true });
  }
  // This month
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month, d);
    cells.push({ dt, muted: false });
  }
  // Trailing
  while (cells.length % 7 !== 0 || cells.length < 35) {
    const last = cells[cells.length - 1].dt;
    const dt = new Date(last);
    dt.setDate(last.getDate() + 1);
    cells.push({ dt, muted: dt.getMonth() !== month });
  }

  const todayKey = dateKey(today);
  const monthName = monthCursor.toLocaleString("en-US", { month: "long" });

  const selectedDate = dateFromKey(selected);
  const selectedEvents = events[selected] || [];

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <>
      <div className="cal-head">
        <h2>{monthName} <span className="year">{year}</span></h2>
        <div className="cal-head-nav">
          <button onClick={() => setMonthCursor(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>← Prev</button>
          <button
            className="today"
            onClick={() => {
              setMonthCursor(new Date(today));
              setSelected(todayKey);
            }}
          >
            Today
          </button>
          <button onClick={() => setMonthCursor(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>Next →</button>
        </div>
      </div>

      <div className="cal-weekdays">
        {weekdays.map(w => <div key={w} className="cal-weekday">{w}</div>)}
      </div>

      <div className="cal-grid">
        {cells.map((c, i) => {
          const k = dateKey(c.dt);
          const evts = events[k] || [];
          const isToday = k === todayKey;
          const isSelected = k === selected;
          return (
            <button
              key={i}
              className={`cal-cell ${c.muted ? "muted" : ""} ${isToday ? "today" : ""} ${isSelected ? "selected" : ""}`}
              onClick={() => setSelected(k)}
            >
              <span className="cal-cell-num">{c.dt.getDate()}</span>
              <div className="cal-evts">
                {evts.slice(0, 3).map((e, j) => (
                  <div key={j} className={`cal-evt-chip ${e.tag}`}>
                    <span className="t">{e.t === "all" ? "—" : e.t}</span>
                    <span className="ti">{e.ti}</span>
                  </div>
                ))}
                {evts.length > 3 && <div className="cal-more">+{evts.length - 3} more</div>}
              </div>
            </button>
          );
        })}
      </div>

      <div className="cal-detail">
        <div className="cal-detail-head">
          <div className="when">
            {selectedDate.toLocaleString("en-US", { weekday: "long" })}
            <em> · {selectedDate.toLocaleString("en-US", { month: "long", day: "numeric" })}</em>
          </div>
          <div className="stamp">{selectedEvents.length} event{selectedEvents.length === 1 ? "" : "s"}</div>
        </div>
        <div className="cal-detail-list">
          {selectedEvents.length === 0 ? (
            <div className="cal-empty">— nothing scheduled, a clean day —</div>
          ) : (
            selectedEvents.map((e, j) => (
              <div className="cal-detail-row" key={j}>
                <span className="t">{e.t === "all" ? "All day" : e.t}</span>
                <span className="ti">{e.ti}</span>
                {e.tag && <span className={`pill ${e.tag === "focus" ? "focus" : ""}`}>{e.tag || "—"}</span>}
                {e.id && onDeleteEvent && (
                  <button
                    type="button"
                    className="calendar-event-delete"
                    onClick={(ev) => { ev.stopPropagation(); onDeleteEvent?.(e.id); }}
                  >
                    Delete
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

// ============================================================
// Tasks view — 3-column kanban-ish
// ============================================================
const INITIAL_TASKS = [
  { id: "t1", section: "today", label: "Email Prof. Kim — LoR talking points", italic: "draft is in Docs / Letters", due: "5pm",     dueClass: "warn" },
  { id: "t2", section: "today", label: "Submit problem set 4 — diffusion",     italic: "1 question left", due: "11:59pm",          dueClass: "warn" },
  { id: "t3", section: "today", label: "Pay rent",                              due: "Today",  dueClass: "" },
  { id: "t4", section: "today", label: "Reply to Sarah re: Friday PR",         done: true },

  { id: "t5", section: "week",  label: "Finish thesis chapter 3 — first draft", italic: "8 pages estimated", due: "Fri",   dueClass: "lime" },
  { id: "t6", section: "week",  label: "Book flight home for spring break",     due: "Wed",   dueClass: "" },
  { id: "t7", section: "week",  label: "Renew library books",                    due: "Thu",   dueClass: "" },
  { id: "t8", section: "week",  label: "Schedule eye exam",                      due: "" },

  { id: "t9", section: "later", label: "Apply to NeurIPS workshop",             italic: "4-pager, mid-June" },
  { id: "t10",section: "later", label: "Read \"Designing Calm Technology\"" },
  { id: "t11",section: "later", label: "Set up automatic backup for journal/" },
  { id: "t12",section: "later", label: "Plan summer travel (Tokyo?)" },
];

function TasksView({ onAskAntony }) {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [draft, setDraft] = useState({ today: "", week: "", later: "" });

  const toggle = (id) => setTasks(ts => ts.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const add = (section) => {
    const text = draft[section].trim();
    if (!text) return;
    setTasks(ts => [...ts, { id: "n_" + Date.now(), section, label: text }]);
    setDraft(d => ({ ...d, [section]: "" }));
  };

  const sections = [
    { id: "today", title: "Today",      blurb: "the day's work" },
    { id: "week",  title: "This week",  blurb: "thru Sunday" },
    { id: "later", title: "Eventually", blurb: "no rush" },
  ];

  const totalOpen = tasks.filter(t => !t.done).length;
  const dueToday  = tasks.filter(t => t.section === "today" && !t.done).length;

  return (
    <>
      <div className="page-head">
        <h2>Tasks</h2>
        <div className="stats">
          <span><strong>{totalOpen}</strong> OPEN</span>
          <span><strong>{dueToday}</strong> DUE TODAY</span>
          <span><strong>{tasks.length - totalOpen}</strong> DONE</span>
        </div>
      </div>

      <div className="task-grid">
        {sections.map(s => {
          const items = tasks.filter(t => t.section === s.id);
          const remaining = items.filter(t => !t.done).length;
          return (
            <div className="task-col" key={s.id}>
              <div className="task-col-head">
                <h3>{s.title} <span className="blurb">{s.blurb}</span></h3>
                <span className="count">{remaining}/{items.length}</span>
              </div>
              {items.map(t => (
                <div key={t.id} className={`task-row ${t.done ? "done" : ""}`}>
                  <button className="box" onClick={() => toggle(t.id)}>✓</button>
                  <div className="label">
                    {t.label}
                    {t.italic && <em>{t.italic}</em>}
                    {t.due && <span className={`due ${t.dueClass || ""}`}>{t.due}</span>}
                  </div>
                </div>
              ))}
              <div className="task-add">
                <span className="plus">+</span>
                <input
                  placeholder={`add to ${s.title.toLowerCase()}…`}
                  value={draft[s.id]}
                  onChange={e => setDraft(d => ({ ...d, [s.id]: e.target.value }))}
                  onKeyDown={e => { if (e.key === "Enter") add(s.id); }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ============================================================
// Docs view
// ============================================================
const DOCS = [
  { title: "Columbia MS AI — Statement of Purpose", kind: "writing", preview: "Draft v3. The narrative through-line is finally working — pulled the diffusion anecdote into the opening graf.", edited: "an hour ago", size: "1,840 words" },
  { title: "Thesis — Chapter 3: Methodology",        kind: "writing", preview: "Outline complete. Lit review needs three more references; pending Kim's edits on §3.2.",                  edited: "yesterday",   size: "5,210 words" },
  { title: "Letters / Kim_LoR.md",                   kind: "note",    preview: "Talking points draft for Prof. Kim. Three projects mentioned — pick two before sending.",                  edited: "yesterday",   size: "320 words" },
  { title: "Internship · Weekly notes",              kind: "journal", preview: "Standups, PR feedback, and design discussions from the applied research team. Indexed by date.",          edited: "today",       size: "12 entries" },
  { title: "COMS 4995 — Syllabus + lecture notes",   kind: "course",  preview: "All 22 lectures, problem sets, and the final project brief. Ant.AI ingested this on Aug 28.",             edited: "3 days ago",  size: "48 pages" },
  { title: "Reading log",                             kind: "journal", preview: "Books I've read since 2024 with one-paragraph summaries. Latest: Calm Technology, Adler.",                edited: "5 days ago",  size: "63 entries" },
  { title: "Ideas / longshots.md",                    kind: "note",    preview: "A scratchpad for half-formed thoughts. Some embarrassing, some maybe not.",                                edited: "a week ago",  size: "1,210 words" },
  { title: "COMS 4252 — Notes",                       kind: "course",  preview: "Lecture notes for computational learning theory. Heavy on VC dimension, growth functions.",              edited: "2 weeks ago", size: "31 pages" },
];

function DocsView({ onOpenChat }) {
  const [uploads, setUploads] = useState([]);
  const [backendDocs, setBackendDocs] = useState([]);
  const [portalOpen, setPortalOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [selectedDocLoading, setSelectedDocLoading] = useState(false);
  const [selectedDocError, setSelectedDocError] = useState("");
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const fileRef = useRef(null);

  const getFileKind = (name) => {
    return (name || "file").split(".").pop()?.toLowerCase() || "file";
  };

  const uploadFileToBackend = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${DOCS_API_BASE}/documents/upload`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || data.error || "Upload failed.");
    }

    return data;
  };

  const addFiles = async (files) => {
    const fileList = Array.from(files || []);

    const incoming = fileList.map((file, index) => ({
      id: `${Date.now()}_${index}`,
      file,
      title: file.name,
      kind: file.name.split(".").pop()?.toLowerCase() || "file",
      preview: "Uploading to Ant.AI RAG backend...",
      edited: "just now",
      size: file.size > 1000000
        ? `${(file.size / 1000000).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1000))} KB`,
      status: "uploading",
    }));

    setUploads(items => [...incoming, ...items]);

    if (incoming.length) {
      setPortalOpen(true);
    }

    for (const item of incoming) {
      try {
        const result = await uploadFileToBackend(item.file);
        await loadBackendDocs();

        setUploads(items => items.map(upload => (
          upload.id === item.id
            ? {
                ...upload,
                preview: `Indexed successfully. ${result.chunks_saved} chunk${result.chunks_saved === 1 ? "" : "s"} saved to Supabase.`,
                status: "indexed",
                documentId: result.document_id,
              }
            : upload
        )));
      } catch (error) {
        setUploads(items => items.map(upload => (
          upload.id === item.id
            ? {
                ...upload,
                preview: error.message || "Upload failed. Check backend terminal.",
                status: "error",
              }
            : upload
        )));
      }
    }
  };

  const loadBackendDocs = async () => {
    try {
      const response = await fetch(`${DOCS_API_BASE}/documents`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || "Could not load documents.");
      }

      setBackendDocs(data.documents || []);
    } catch (error) {
      console.error("Could not load backend docs:", error);
    }
  };

  useEffect(() => {
    loadBackendDocs();
  }, []);

  const openDocument = async (doc) => {
    if (!doc?.id) return;

    setSelectedDocLoading(true);
    setSelectedDocError("");
    setSelectedDoc(null);

    try {
      const response = await fetch(`${DOCS_API_BASE}/documents/${doc.id}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || "Could not load document.");
      }

      setSelectedDoc(data);
    } catch (error) {
      setSelectedDocError(error.message || "Could not load document.");
    } finally {
      setSelectedDocLoading(false);
    }
  };

  const deleteDocument = async (documentId) => {
    if (!documentId) return;

    const ok = window.confirm("Delete this document and all of its indexed chunks?");
    if (!ok) return;

    setDeleteBusyId(documentId);

    try {
      const response = await fetch(`${DOCS_API_BASE}/documents/${documentId}`, {
        method: "DELETE",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || data.error || "Could not delete document.");
      }

      setSelectedDoc(null);
      setUploads(items => items.filter(item => item.documentId !== documentId));
      await loadBackendDocs();
    } catch (error) {
      alert(error.message || "Delete failed.");
    } finally {
      setDeleteBusyId(null);
    }
  };

  const indexedDocs = backendDocs.map(doc => ({
    id: doc.id,
    title: doc.title || doc.file_name,
    kind: (doc.file_name || doc.title || "file").split(".").pop()?.toLowerCase() || "file",
    preview: "Indexed in Supabase and available for RAG retrieval.",
    edited: doc.created_at ? new Date(doc.created_at).toLocaleString() : "recently",
    size: "indexed",
    status: "indexed",
  }));

  const uploadCards = uploads
    .filter(item => item.status !== "indexed")
    .map(item => ({
      ...item,
      source: "upload",
    }));

  const docs = [...uploadCards, ...indexedDocs];

  const queuedCount = uploads.filter(item => item.status === "uploading").length;

  const totalQueuedSize = uploads.reduce((sum, item) => {
    const match = String(item.size || "").match(/([\d.]+)\s*(KB|MB)/i);
    if (!match) return sum;
    const value = Number(match[1]);
    return sum + (match[2].toUpperCase() === "MB" ? value * 1000 : value);
  }, 0);
  const portalStats = [
    { label: "Queued", value: queuedCount },
    { label: "Indexed", value: backendDocs.length },
    { label: "Approx KB", value: Math.round(totalQueuedSize) },
  ];

  return (
    <>
      <div className="page-head">
        <h2>Docs</h2>
        <div className="stats">
          <span><strong>{backendDocs.length}</strong> INDEXED</span>
          <span><strong>{queuedCount}</strong> QUEUED</span>
          <button className="page-head-action" onClick={() => setPortalOpen(true)}>
            <Icon name="upload" size={13} />
            Upload
          </button>
        </div>
      </div>

      {portalOpen && (
        <div className="doc-portal">
          <div className="doc-portal-head">
            <div>
              <div className="rag-kicker"><Icon name="database" size={14} /> Source portal</div>
              <h3>Drop knowledge into Ant.AI.</h3>
              <p>Upload source documents into the RAG pipeline. Ant.AI will parse, chunk, embed, and index them for retrieval.</p>
            </div>
            <button className="portal-close" onClick={() => setPortalOpen(false)}>Close</button>
          </div>

          <div className="portal-grid">
            <div
              className={`drop-zone ${dragging ? "dragging" : ""}`}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => {
                e.preventDefault();
                setDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              onClick={() => fileRef.current?.click()}
            >
              <div className="drop-orbit">
                <Icon name="upload" size={28} />
              </div>
              <h4>Drag files here</h4>
              <p>PDFs, text, and markdown files. Click anywhere in this area to browse.</p>
              <div className="drop-formats">
                <span>PDF</span><span>MD</span><span>TXT</span>
              </div>
            </div>

            <div className="portal-side">
              <div className="portal-stat-grid">
                {portalStats.map(stat => (
                  <div className="portal-stat" key={stat.label}>
                    <strong>{stat.value}</strong>
                    <span>{stat.label}</span>
                  </div>
                ))}
              </div>

              <div className="portal-pipeline-card">
                <span>Pipeline</span>
                <div className="rag-pipeline">
                  <span>Upload</span>
                  <span>Parse</span>
                  <span>Chunk</span>
                  <span>Embed</span>
                  <span>Retrieve</span>
                </div>
              </div>

              <div className="source-types">
                <div><Icon name="docs" size={15} /><span>PDFs + notes</span></div>
                <div><Icon name="database" size={15} /><span>Supabase storage</span></div>
                <div><Icon name="spark" size={15} /><span>RAG-ready context</span></div>
              </div>
            </div>
          </div>

          <div className="portal-queue">
            <div className="portal-queue-head">
              <span>Upload queue</span>
              <button onClick={() => setUploads([])} disabled={!uploads.length}>Clear queue</button>
            </div>

            {uploads.length ? (
              <div className="queue-list">
                {uploads.map(item => (
                  <div className="queue-row" key={item.id}>
                    <span className={`doc-kind ${item.kind}`}>{item.kind}</span>
                    <div>
                      <strong>{item.title}</strong>
                      <em>{item.preview}</em>
                    </div>
                    <span>{item.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="queue-empty">No files queued yet. Drop something in and it will appear here.</div>
            )}
          </div>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        multiple
        accept=".pdf,.txt,.md"
        onChange={e => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
        hidden
      />

      <div className="doc-grid">
        {docs.length ? (
          docs.map((d, i) => (
            <div
              className={`doc-card ${d.status === "error" ? "error" : ""} ${d.id ? "clickable" : ""}`}
              key={d.id || d.documentId || d.title || i}
              role={d.id ? "button" : undefined}
              tabIndex={d.id ? 0 : undefined}
              onClick={() => {
                console.log("Clicked doc card:", d);
                if (d.id) {
                  openDocument(d);
                }
              }}
              onKeyDown={e => {
                if ((e.key === "Enter" || e.key === " ") && d.id) {
                  e.preventDefault();
                  openDocument(d);
                }
              }}
            >
              <div className="doc-card-head">
                <span className={`doc-kind ${d.kind}`}>{d.kind}</span>
                <span className="doc-size">{d.status || d.size}</span>
              </div>

              <h3 className="doc-title">{d.title}</h3>
              <p className="doc-preview">{d.preview}</p>

              <div className="doc-meta">
                <span>Edited <strong>{d.edited}</strong></span>
              </div>

              {d.id && (
                <div className="doc-card-actions">
                  <button
                    className="doc-card-manage"
                    onClick={e => {
                      e.stopPropagation();
                      console.log("Manage clicked:", d);
                      openDocument(d);
                    }}
                  >
                    Manage
                  </button>

                  <button
                    className="doc-card-delete"
                    onClick={e => {
                      e.stopPropagation();
                      deleteDocument(d.id);
                    }}
                    disabled={deleteBusyId === d.id}
                  >
                    {deleteBusyId === d.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="docs-empty-state">
            <Icon name="docs" size={22} />
            <h3>No indexed documents yet.</h3>
            <p>Upload a PDF, text file, or markdown note to start building Ant.AI’s source library.</p>
            <button onClick={() => setPortalOpen(true)}>
              <Icon name="upload" size={14} />
              Upload document
            </button>
          </div>
        )}
      </div>

      {(selectedDoc || selectedDocLoading || selectedDocError) && (
        <div className="doc-detail-backdrop" onClick={() => {
          setSelectedDoc(null);
          setSelectedDocError("");
        }}>
          <div className="doc-detail-panel" onClick={e => e.stopPropagation()}>
            <div className="doc-detail-head">
              <div>
                <div className="rag-kicker">
                  <Icon name="database" size={14} />
                  Document detail
                </div>
                <h3>
                  {selectedDoc?.document?.file_name || selectedDoc?.document?.title || "Loading document..."}
                </h3>
              </div>

              <button
                className="portal-close"
                onClick={() => {
                  setSelectedDoc(null);
                  setSelectedDocError("");
                }}
              >
                Close
              </button>
            </div>

            {selectedDocLoading && (
              <div className="doc-detail-loading">Loading document metadata...</div>
            )}

            {selectedDocError && (
              <div className="doc-detail-error">{selectedDocError}</div>
            )}

            {selectedDoc && (
              <>
                <div className="doc-detail-stats">
                  <div>
                    <strong>{selectedDoc.document.chunk_count}</strong>
                    <span>Chunks</span>
                  </div>
                  <div>
                    <strong>{getFileKind(selectedDoc.document.file_name || selectedDoc.document.title).toUpperCase()}</strong>
                    <span>Type</span>
                  </div>
                  <div>
                    <strong>{selectedDoc.document.created_at ? new Date(selectedDoc.document.created_at).toLocaleDateString() : "Recent"}</strong>
                    <span>Indexed</span>
                  </div>
                </div>

                <div className="doc-detail-preview">
                  <span>Extracted preview</span>
                  <p>{selectedDoc.document.preview || "No preview extracted."}</p>
                </div>

                <div className="doc-chunk-section">
                  <div className="doc-chunk-head">
                    <span>Chunks</span>
                    <em>{selectedDoc.chunks.length} total</em>
                  </div>

                  <div className="doc-chunk-list">
                    {selectedDoc.chunks.map(chunk => (
                      <div className="doc-chunk-card" key={chunk.id}>
                        <div className="doc-chunk-top">
                          <span>Chunk {chunk.chunk_index}</span>
                          <em>{chunk.content.length} chars</em>
                        </div>
                        <p>{chunk.content}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="doc-detail-actions">
                  <button
                    className="danger"
                    onClick={() => deleteDocument(selectedDoc.document.id)}
                    disabled={deleteBusyId === selectedDoc.document.id}
                  >
                    {deleteBusyId === selectedDoc.document.id ? "Deleting..." : "Delete document"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ============================================================
// Memory view
// ============================================================
const MEMORY = [
  {
    title: "Identity",
    facts: [
      { fact: "Goes by <strong>Antony</strong> — not Tony, not Anthony.", src: "you said, Apr 2" },
      { fact: "Master's student in <strong>Applied AI</strong> at Columbia, year 2.", src: "profile" },
      { fact: "Research interest: <strong>diffusion models</strong> for sequence generation.", src: "you said, May 1" },
    ],
  },
  {
    title: "Routines",
    facts: [
      { fact: "Mornings begin with a <strong>30-minute walk</strong> and a notebook.", src: "observed, 14 days" },
      { fact: "Deep work happens <strong>1:30 – 3:30 PM</strong>. Nothing scheduled in that window.", src: "calendar pattern" },
      { fact: "Squash with Daniel <strong>most Tuesdays</strong>.", src: "calendar pattern" },
      { fact: "No meetings on <strong>Wednesdays</strong> if it can be helped.", src: "you said, Jan 18" },
    ],
  },
  {
    title: "Relationships",
    facts: [
      { fact: "<strong>Prof. Kim</strong> — thesis advisor. Slow email replies; in person works better.", src: "you said, Apr 22" },
      { fact: "<strong>Maya</strong> — close friend near Riverside. Lunch most Mondays.", src: "calendar pattern" },
      { fact: "<strong>Sarah</strong> — internship manager at Anthropic. 1:1s on Wednesdays.", src: "calendar pattern" },
    ],
  },
  {
    title: "Preferences",
    facts: [
      { fact: "Prefers <strong>calm, plain interfaces</strong> over busy ones.", src: "you said, May 22" },
      { fact: "<strong>No notifications</strong> after 9 PM. Ant.AI stays quiet.", src: "you said, Jan 4" },
      { fact: "Reads <strong>physical books</strong>. Don't suggest e-books.", src: "you said, Feb 11" },
    ],
  },
];

function MemoryView() {
  return (
    <>
      <div className="page-head">
        <h2>Memory</h2>
        <div className="stats">
          <span><strong>{MEMORY.reduce((n, g) => n + g.facts.length, 0)}</strong> FACTS</span>
          <span><strong>{MEMORY.length}</strong> CATEGORIES</span>
        </div>
      </div>
      <p className="mem-intro">
        What Ant.AI knows about you, Antony. Only what you've told me — or what's already there in your calendar and docs. Everything below is editable. Forget any of it whenever you like.
      </p>
      <div className="mem-grid">
        {MEMORY.map((g, i) => (
          <div className="mem-card" key={i}>
            <div className="mem-card-head">
              <h3>{g.title}</h3>
              <span className="count">{g.facts.length} {g.facts.length === 1 ? "fact" : "facts"}</span>
            </div>
            {g.facts.map((f, j) => (
              <div className="mem-row" key={j}>
                <div className="mem-fact" dangerouslySetInnerHTML={{ __html: f.fact }} />
                <div className="mem-source">{f.src}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

// ------------------------------------------------------------
// Chat thread — no avatars, speaker labels only
// ------------------------------------------------------------
function ChatTurn({ role, name, time, children }) {
  return (
    <div className={`chat-turn ${role}`}>
      <div className="speaker">
        {name}<span className="when">{time}</span>
      </div>
      <div className="body">{children}</div>
    </div>
  );
}

// ============================================================
// WORKSPACE VIEW — Edit files and work on essays, notes, etc.
// ============================================================
function WorkspacesView({ onAskClick, openFileId, onFileOpened }) {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [newFileName, setNewFileName] = useState("");
  const [creatingFile, setCreatingFile] = useState(false);
  const fileInputRef = useRef(null);

  const loadFiles = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${DOCS_API_BASE}/workspace/files`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || "Could not load files.");
      }

      setFiles(data.files || []);
    } catch (err) {
      setError(err.message || "Failed to load files.");
      console.error("Could not load workspace files:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();

    const onWorkspaceChanged = () => loadFiles();
    window.addEventListener("workspace-changed", onWorkspaceChanged);

    return () => window.removeEventListener("workspace-changed", onWorkspaceChanged);
  }, []);

  useEffect(() => {
    if (!openFileId) return;
    if (selectedFile?.id === openFileId) {
      onFileOpened?.();
      return;
    }

    openFile({ id: openFileId });
    onFileOpened?.();
  }, [openFileId]);

  const getFileExtension = (name) => {
    const parts = String(name || "").split(".");
    return parts.length > 1 ? parts.pop().toLowerCase() : "file";
  };

  const getFileIcon = (name) => {
    const ext = getFileExtension(name);
    if (["md", "txt", "json", "csv", "js", "ts", "jsx", "py", "java", "rb", "html", "css"].includes(ext)) {
      return "code";
    }
    return "book";
  };

  const getFileKind = (name) => {
    const ext = getFileExtension(name);
    return ext === "file" ? "Text" : ext.toUpperCase();
  };

  const openFile = async (file) => {
    if (!file?.id) return;

    try {
      const response = await fetch(`${DOCS_API_BASE}/workspace/files/${file.id}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || "Could not load file.");
      }

      setSelectedFile(data.file);
    } catch (err) {
      setError(err.message || "Could not load file.");
      console.error("Failed to open file:", err);
    }
  };

  const saveFileContent = async (fileId, content) => {
    try {
      const response = await fetch(`${DOCS_API_BASE}/workspace/files/${fileId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || "Could not save file.");
      }

      setSelectedFile(data.file);
      await loadFiles();
    } catch (err) {
      setError(err.message || "Failed to save file.");
      console.error("Failed to save file:", err);
    }
  };

  const deleteFile = async (fileId) => {
    const ok = window.confirm("Delete this file?");
    if (!ok) return;

    try {
      const response = await fetch(`${DOCS_API_BASE}/workspace/files/${fileId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Could not delete file.");
      }

      setSelectedFile(null);
      await loadFiles();
    } catch (err) {
      setError(err.message || "Failed to delete file.");
      console.error("Failed to delete file:", err);
    }
  };

  const createNewFile = async () => {
    if (!newFileName.trim()) {
      setError("File name cannot be empty.");
      return;
    }

    setCreatingFile(true);
    setError("");

    try {
      const response = await fetch(`${DOCS_API_BASE}/workspace/files`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newFileName,
          content: "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || data.error || "Could not create file.");
      }

      setNewFileName("");
      setSelectedFile(data.file);
      await loadFiles();
    } catch (err) {
      setError(err.message || "Failed to create file.");
    } finally {
      setCreatingFile(false);
    }
  };

  const uploadFiles = async (fileList) => {
    const fileArray = Array.from(fileList || []);

    for (const file of fileArray) {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch(`${DOCS_API_BASE}/workspace/files/upload`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || data.error || "Upload failed.");
        }

        setSelectedFile(data.file);
      } catch (err) {
        setError(err.message || "Upload failed.");
        console.error("Upload failed:", err);
      }
    }

    await loadFiles();
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "recently";
    try {
      return new Date(dateStr).toLocaleDateString([], {
        month: "short",
        day: "numeric",
      });
    } catch {
      return "recently";
    }
  };

  return (
    <>
      <div className="page-head workspace-head">
        <div>
          <h2>Workspaces</h2>
          <p className="workspace-intro">Draft essays, notes, and local workspace files with a cleaner editor view.</p>
        </div>
        <div className="workspace-head-actions">
          <button className="page-head-action" onClick={() => setCreatingFile(true)}>
            <Icon name="plus" size={13} />
            New file
          </button>
          <button className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
            <Icon name="upload" size={13} />
            Upload
          </button>
        </div>
      </div>

      {creatingFile && (
        <div className="workspace-create-panel card">
          <div className="workspace-create-form">
            <div>
              <label>File name</label>
              <input
                type="text"
                value={newFileName}
                onChange={e => setNewFileName(e.target.value)}
                placeholder="essay.md, notes.txt, etc."
                autoFocus
                onKeyDown={e => {
                  if (e.key === "Enter") createNewFile();
                  if (e.key === "Escape") {
                    setCreatingFile(false);
                    setNewFileName("");
                  }
                }}
              />
            </div>
            <div className="workspace-create-actions">
              <button
                className="btn-primary"
                onClick={createNewFile}
                disabled={creatingFile || !newFileName.trim()}
              >
                {creatingFile ? "Creating..." : "Create"}
              </button>
              <button className="btn-secondary" onClick={() => {
                setCreatingFile(false);
                setNewFileName("");
              }}>
                Cancel
              </button>
            </div>
          </div>

          <div className="workspace-upload-hint">
            <p>Or <button className="text-link" onClick={() => fileInputRef.current?.click()}>upload files</button> from your computer.</p>
          </div>
        </div>
      )}

      {error && (
        <div className="workspace-error card">
          <span>{error}</span>
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={e => {
          uploadFiles(e.target.files);
          e.target.value = "";
        }}
        hidden
      />

      <div className="workspace-shell">
        <aside className="workspace-sidebar card">
          <div className="workspace-sidebar-head">
            <div>
              <p className="workspace-sidebar-label">Workspace files</p>
              <h3>{files.length} {files.length === 1 ? "file" : "files"}</h3>
            </div>
            <button className="btn-secondary" onClick={() => setCreatingFile(true)}>
              <Icon name="plus" size={12} />
              New
            </button>
          </div>

          <div className="workspace-files-list">
            {files.map(file => (
              <button
                key={file.id}
                className={`workspace-file-item ${selectedFile?.id === file.id ? "active" : ""}`}
                onClick={() => openFile(file)}
              >
                <div className="workspace-file-icon">
                  <Icon name={getFileIcon(file.name)} size={16} />
                </div>
                <div className="workspace-file-summary">
                  <div className="workspace-file-name">{file.name}</div>
                  <div className="workspace-file-meta">
                    <span>{getFileKind(file.name)}</span>
                    <span>{formatFileSize(file.size)}</span>
                    <span>{formatDate(file.updated_at)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <main className="workspace-main">
          {loading ? (
            <div className="workspace-loading">Loading files...</div>
          ) : files.length === 0 ? (
            <div className="workspace-empty-panel card">
              <Icon name="book" size={32} />
              <h3>No files yet</h3>
              <p>Create a new file or upload one to start working in your workspace.</p>
              <div className="workspace-empty-actions">
                <button className="btn-primary" onClick={() => setCreatingFile(true)}>
                  <Icon name="plus" size={14} />
                  Create file
                </button>
                <button className="btn-secondary" onClick={() => fileInputRef.current?.click()}>
                  <Icon name="upload" size={14} />
                  Upload
                </button>
              </div>
            </div>
          ) : selectedFile ? (
            <div className="workspace-file-panel card">
              <div className="workspace-file-header">
                <div>
                  <h3>{selectedFile.name}</h3>
                  <p className="workspace-file-meta">
                    {getFileKind(selectedFile.name)} · {formatFileSize(selectedFile.size)} · Edited {formatDate(selectedFile.updated_at)}
                  </p>
                </div>
                <div className="workspace-file-actions">
                  <button className="btn-secondary" onClick={() => deleteFile(selectedFile.id)}>
                    Delete
                  </button>
                </div>
              </div>

              <textarea
                className="workspace-textarea"
                value={selectedFile.content || ""}
                onChange={e => setSelectedFile({ ...selectedFile, content: e.target.value })}
                placeholder="Start typing..."
              />

              <div className="workspace-file-footer">
                <button className="btn-primary" onClick={() => saveFileContent(selectedFile.id, selectedFile.content)}>
                  Save changes
                </button>
                <button className="btn-secondary" onClick={() => setSelectedFile(null)}>
                  Close
                </button>
              </div>
            </div>
          ) : (
            <div className="workspace-empty-panel card">
              <Icon name="book" size={32} />
              <h3>Select a file to preview it</h3>
              <p>Your workspace files appear on the left. Open one to edit content, save drafts, or delete it.</p>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatChatText(text) {
  const normalized = String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/([.!?])\s+(\d+\)\s+)/g, "$1\n$2")
    .replace(/\s+(\d+\)\s+\*\*)/g, "\n$1")
    .replace(/\s+([-*]\s+\*\*)/g, "\n$1")
    .replace(/\n{3,}/g, "\n\n");

  return normalized.split(/\n{2,}/).flatMap((block, blockIndex) => {
    const lines = block.split("\n").map(line => line.trim()).filter(Boolean);
    if (!lines.length) return [];

    const allList = lines.every(line => /^(\d+\)|[-*])\s+/.test(line));
    if (allList) {
      const ordered = lines.every(line => /^\d+\)\s+/.test(line));
      const tag = ordered ? "ol" : "ul";
      const items = lines.map(line => {
        const body = line.replace(/^(\d+\)|[-*])\s+/, "");
        return `<li>${escapeHtml(body).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")}</li>`;
      }).join("");
      return [{ key: `list_${blockIndex}`, html: `<${tag}>${items}</${tag}>`, list: true }];
    }

    return lines.map((line, lineIndex) => ({
      key: `p_${blockIndex}_${lineIndex}`,
      html: escapeHtml(line).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"),
      list: false,
    }));
  });
}

function TypewriterText({ text, animate = false }) {
  const [visible, setVisible] = useState(() => animate ? "" : text);

  useEffect(() => {
    if (!animate || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      setVisible(text);
      return;
    }

    setVisible("");
    let index = 0;
    const step = () => {
      index = Math.min(index + Math.max(1, Math.round(text.length / 90)), text.length);
      setVisible(text.slice(0, index));
      if (index < text.length) {
        timer = window.setTimeout(step, 14 + Math.random() * 18);
      }
    };
    let timer = window.setTimeout(step, 120);
    return () => window.clearTimeout(timer);
  }, [text, animate]);

  const done = visible.length >= text.length;
  const parts = formatChatText(visible);
  return (
    <>
      {parts.map(part => part.list ? (
        <div
          key={part.key}
          className="chat-md-list"
          dangerouslySetInnerHTML={{ __html: part.html }}
        />
      ) : (
        <p key={part.key} dangerouslySetInnerHTML={{ __html: part.html }} />
      ))}
      {animate && !done && <span className="type-cursor" aria-hidden="true" />}
    </>
  );
}

function SourceLogPill({ sources = [] }) {
  if (!sources.length) return null;

  const formatSimilarity = (value) => {
    if (typeof value !== "number") return "N/A";
    return value.toFixed(3);
  };

  const getStrength = (value) => {
    if (typeof value !== "number") return "unknown";
    if (value >= 0.75) return "strong";
    if (value >= 0.35) return "medium";
    return "weak";
  };

  const getFileName = (source) => {
    return source.file_name || source.title || "Unknown source";
  };

  const getRetrievalLabel = (source) => {
    if (source.retrieval_type === "filename_match") return "Filename match";
    if (source.rerank_score !== null && source.rerank_score !== undefined) return "Reranked";
    return "Vector search";
  };

  const bestSource = sources[0];

  return (
    <div className="source-log">
      <button className="source-log-trigger">
        <span className="source-log-dot" />
        <span className="source-log-main">
          <span className="source-log-label">Sources</span>
          <span className="source-log-file-preview">
            {getFileName(bestSource)}
          </span>
        </span>
        <span className="source-log-count">{sources.length}</span>
      </button>

      <div className="source-log-popover">
        <div className="source-log-head">
          <div>
            <span className="source-log-kicker">Retrieval log</span>
            <h4>Source context</h4>
          </div>
          <em>{sources.length} matched</em>
        </div>

        <div className="source-log-list">
          {sources.map((source, index) => {
            const similarity = formatSimilarity(source.similarity);
            const strength = getStrength(source.similarity);
            const fileName = getFileName(source);

            return (
              <div className="source-log-item" key={source.chunk_id || index}>
                <div className="source-log-item-top">
                  <div>
                    <span className="source-index">Source {index + 1}</span>
                    <strong className="source-file-name">{fileName}</strong>
                  </div>

                  <div className={`source-score ${strength}`}>
                    <span>{similarity}</span>
                    <em>{strength}</em>
                  </div>
                </div>

                <div className="source-meta-row">
                  <span>{getRetrievalLabel(source)}</span>
                  {source.rerank_score !== null && source.rerank_score !== undefined && (
                    <span>Rerank {Number(source.rerank_score).toFixed(3)}</span>
                  )}
                </div>

                <p>{source.preview || "No preview available."}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ChatTyping() {
  return (
    <div className="chat-turn assistant">
      <div className="speaker">Ant.AI<span className="when">thinking</span></div>
      <div className="body">
        <span className="chat-typing"><span className="dot"/><span className="dot"/><span className="dot"/></span>
      </div>
    </div>
  );
}

// Reusable composer (used both in empty state and chat dock)
function PillComposer({ value, onChange, onSubmit, placeholder, autoFocus = false, onVoiceClick }) {
  const ref = useRef(null);
  useEffect(() => { if (autoFocus) ref.current?.focus(); }, [autoFocus]);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [value]);

  const submit = () => { if (value.trim()) onSubmit(value); };
  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
  };
  const ready = value.trim().length > 0;

  return (
    <div className="pill-composer">
      <button className="pill-attach" title="Attach">
        <Icon name="plus" size={16} />
      </button>
      <textarea
        ref={ref}
        rows={1}
        className="pill-input"
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleKey}
      />
      <div className="pill-right">
        <button className="pill-tool" title="Voice" onClick={onVoiceClick}>
          <Icon name="mic" size={14} />
        </button>
        <button
          className={`pill-send ${ready ? "ready" : ""}`}
          onClick={submit}
          disabled={!ready}
          aria-label="Send"
        >↑</button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// ChatShell — fullscreen chat-first view (the landing screen)
// ------------------------------------------------------------
function JarvisVoiceWindow({ open, onClose, onSubmit }) {
  const [phase, setPhase] = useState("idle");
  const [transcript, setTranscript] = useState("");
  const [supportMessage, setSupportMessage] = useState("");
  const recognitionRef = useRef(null);
  const speakingTimer = useRef(null);
  const silenceTimer = useRef(null);

  const clearSilenceTimer = () => {
    window.clearTimeout(silenceTimer.current);
    silenceTimer.current = null;
  };

  const scheduleSilenceStop = () => {
    clearSilenceTimer();
    silenceTimer.current = window.setTimeout(() => {
      recognitionRef.current?.stop?.();
      setPhase("idle");
    }, 2000);
  };

  useEffect(() => {
    if (!open) return;
    return () => {
      recognitionRef.current?.stop?.();
      window.clearTimeout(speakingTimer.current);
      clearSilenceTimer();
    };
  }, [open]);

  if (!open) return null;

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSupportMessage("");
    if (!SpeechRecognition) {
      setPhase("listening");
      setSupportMessage("Browser voice capture is not available here yet. Type a command below or wire your speech backend into this panel.");
      return;
    }

    recognitionRef.current?.stop?.();
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onstart = () => {
      setPhase("listening");
      scheduleSilenceStop();
    };
    recognition.onerror = () => {
      setPhase("idle");
      setSupportMessage("Mic capture could not start. Check browser permission, then try again.");
      clearSilenceTimer();
    };
    recognition.onresult = (event) => {
      const text = Array.from(event.results)
        .map(result => result[0]?.transcript || "")
        .join(" ")
        .trim();
      setTranscript(text);
      scheduleSilenceStop();
    };
    recognition.onspeechend = () => {
      scheduleSilenceStop();
    };
    recognition.onend = () => {
      clearSilenceTimer();
      setPhase(current => current === "listening" ? "idle" : current);
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop?.();
    setPhase("idle");
    clearSilenceTimer();
  };

  const previewResponse = () => {
    setPhase("speaking");
    window.clearTimeout(speakingTimer.current);
    speakingTimer.current = window.setTimeout(() => setPhase("idle"), 2400);
  };

  const sendTranscript = () => {
    const text = transcript.trim();
    if (!text) return;
    onSubmit?.(text);
    onClose?.();
  };

  const phaseLabel = {
    idle: "Standing by",
    listening: "Listening",
    thinking: "Processing",
    speaking: "Speaking",
  }[phase];

  return (
    <div className="jarvis-overlay" role="dialog" aria-modal="true" aria-label="Voice console">
      <div className="jarvis-window">
        <div className="jarvis-grid" />
        <header className="jarvis-head">
          <div>
            <span className="jarvis-kicker">Voice console</span>
            <h2>Ant.AI speech mode</h2>
          </div>
          <button className="jarvis-close" onClick={onClose} aria-label="Close">x</button>
        </header>

        <div className={`jarvis-orb phase-${phase}`}>
          <span className="jarvis-wave wave-a" />
          <span className="jarvis-wave wave-b" />
          <span className="jarvis-ring" />
          <span className="jarvis-core" />
        </div>

        <div className="jarvis-status">
          <span className={`jarvis-status-dot phase-${phase}`} />
          <span>{phaseLabel}</span>
        </div>

        <div className="jarvis-transcript">
          <label>Command</label>
          <textarea
            value={transcript}
            onChange={e => setTranscript(e.target.value)}
            placeholder="Speak or type a command for Ant.AI..."
          />
          {supportMessage && <p>{supportMessage}</p>}
        </div>

        <div className="jarvis-controls">
          {phase === "listening" ? (
            <button className="jarvis-primary" onClick={stopListening}>
              <Icon name="mic" size={14} />
              Stop
            </button>
          ) : (
            <button className="jarvis-primary" onClick={startListening}>
              <Icon name="mic" size={14} />
              Listen
            </button>
          )}
          <button onClick={sendTranscript} disabled={!transcript.trim()}>
            <Icon name="send" size={14} />
            Send to chat
          </button>
          <button onClick={previewResponse}>
            <Icon name="spark" size={14} />
            Demo pulse
          </button>
        </div>
      </div>
    </div>
  );
}

function ChatShell({
  greeting,
  messages,
  isTyping,
  mode = "planner",
  onModeChange,
  modelChoice = "balanced",
  modelOptions = [],
  onModelChange,
  draft,
  onChangeDraft,
  onSubmit,
  onOpenDashboard,
  onOpenWorkspaces,
  onOpenWorkspaceFile,
  onNewChat,
  starters,
  apiKeyConfigured,
  onConfigureKey,
  eventStatuses = {},
  onAddEvent,
  onEditEvent,
  onCancelEvent,
  conversations = [],
  activeConversationId = null,
  onLoadConversation,
  onRefreshConversations,
}) {
  const isEmpty = messages.length === 0;
  const isDeveloper = mode === "developer";
  const threadRef = useRef(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const recentConversations = conversations.slice(0, 8);

  const activeConversation = conversations.find(c => c.id === activeConversationId);

  const formatConversationDate = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString([], {
      month: "short",
      day: "numeric",
    });
  };
  useEffect(() => {
    const el = threadRef.current; if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  return (
    <div className={`chat-shell ${isDeveloper ? "developer-mode" : "planner-mode"}`}>
      <div className="chat-topbar">
        <div className="chat-brand">
          <span className="mk">A</span>
          <span>Ant<span className="dot">.</span><span className="ai">AI</span></span>
          <span className={`mode-tag ${isDeveloper ? "developer" : ""}`}>
            {isDeveloper ? "Developer mode" : "Planner mode"}
          </span>
        </div>
        <div className="chat-top-actions">
          <div className="mode-switch" aria-label="Mode">
            <button className={!isDeveloper ? "active" : ""} onClick={() => onModeChange?.("planner")}>
              <Icon name="calendar" size={13} />
              <span>Planner</span>
            </button>
            <button className={isDeveloper ? "active" : ""} onClick={() => onModeChange?.("developer")}>
              <Icon name="code" size={13} />
              <span>Developer</span>
            </button>
          </div>

          {!isEmpty && (
            <button className="chat-iconbtn" onClick={onNewChat} title="New chat">
              <Icon name="plus" size={14} />
              <span>New chat</span>
            </button>
          )}
          <button className="chat-iconbtn" onClick={onOpenWorkspaces} title="Open workspaces">
            <Icon name="book" size={14} />
            <span>Workspaces</span>
          </button>
          <button className="chat-iconbtn dash" onClick={onOpenDashboard} title="Open dashboard">
            <Icon name="home" size={14} />
            <span>Dashboard</span>
          </button>
        </div>
      </div>

      {isEmpty ? (
        <div className="chat-empty" key={mode}>
          <h1 className="chat-empty-greet">
            {greeting}, Antony. <span className="muted">What can I do?</span>
          </h1>
          <div className="mode-brief">
            {isDeveloper
              ? "Developer mode: project ideas, code plans, architecture, UI critique, and build decisions."
              : "Planner mode is for deadlines, calendar moves, school, tasks, and source-backed docs."}
          </div>
          <PillComposer
            value={draft}
            onChange={onChangeDraft}
            onSubmit={onSubmit}
            placeholder={isDeveloper ? "Brainstorm, design, or debug..." : "Message Ant.AI"}
            onVoiceClick={() => setVoiceOpen(true)}
            autoFocus
          />
          <div className="chat-starters">
            {starters.map((s, i) => (
              <button key={i} className="chat-starter" onClick={() => onSubmit(s.full)}>
                {s.short}
              </button>
            ))}
          </div>
          <div className="chat-empty-controls">
            <label className="model-picker">
              <span>Model</span>
              <select value={modelChoice} onChange={e => onModelChange?.(e.target.value)}>
                {modelOptions.map(option => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </label>
            <button className={`chat-iconbtn gpt ${apiKeyConfigured ? "connected" : ""}`} onClick={onConfigureKey}>
              <Icon name="spark" size={14} />
              <span>{apiKeyConfigured ? "GPT connected" : "Configure GPT"}</span>
            </button>
            <button className="chat-iconbtn" onClick={onOpenWorkspaces}>
              <Icon name="book" size={14} />
              <span>Workspaces</span>
            </button>
          </div>
          <p className="chat-tip">
            {isDeveloper
              ? "Use Code or Deep for harder planning. Docs/RAG can feed source context once the workflow is connected."
              : "Connected to your calendar, docs, and tasks. Nothing leaves this thread unless you ask."}
          </p>
        </div>
      ) : (
        <>
          <div className="chat-thread-wrap" ref={threadRef}>
            <div className="chat-thread">
              {messages.map(m => (
                <ChatTurn key={m.id} role={m.role} name={m.role === "user" ? "Antony" : "Ant.AI"} time={m.time}>
                  {m.kind === "text" && (
                    <>
                      <TypewriterText text={m.content} animate={m.role === "assistant"} />
                      {m.role === "assistant" && (
                        <SourceLogPill sources={m.sources || []} />
                      )}
                    </>
                  )}
                  {m.kind === "calendar" && (
                    <>
                      {m.content && <TypewriterText text={m.content} animate={false} />}
                      <EventSlip
                        event={m.event}
                        status={eventStatuses[m.id]}
                        onAdd={(updatedEvent) => onAddEvent?.(m.id, updatedEvent)}
                        onEdit={(updatedEvent) => onEditEvent?.(m.id, updatedEvent)}
                        onCancel={(action) => onCancelEvent?.(m.id, action)}
                      />
                    </>
                  )}
                  {m.kind === "file" && (
                    <>
                      {m.note && <TypewriterText text={m.note} animate={false} />}
                      <FileSlip
                        file={m.file}
                        action={m.action}
                        note={m.note}
                        onEdit={() => onOpenWorkspaceFile?.(m.file.id)}
                      />
                    </>
                  )}
                </ChatTurn>
              ))}
              {isTyping && <ChatTyping />}
            </div>
          </div>
          <div className="chat-dock">
            <PillComposer
              value={draft}
              onChange={onChangeDraft}
              onSubmit={onSubmit}
              onVoiceClick={() => setVoiceOpen(true)}
              placeholder={isDeveloper ? "Reply, paste code, or describe the project..." : "Reply…"}
            />
            <div className="chat-dock-controls">
              <label className="model-picker-dock">
                <span>Model</span>
                <select value={modelChoice} onChange={e => onModelChange?.(e.target.value)}>
                  {modelOptions.map(option => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </label>
              <button className={`chat-dock-gpt ${apiKeyConfigured ? "connected" : ""}`} onClick={onConfigureKey} title="Connect GPT">
                <Icon name="spark" size={13} />
                <span>{apiKeyConfigured ? "Connected" : "Configure"}</span>
              </button>
            </div>
            <div className="chat-dock-meta">
              <span>Ant.AI can make mistakes. Confirm calendar changes before adding.</span>
              <button onClick={onNewChat}>New chat</button>
            </div>
          </div>
        </>
      )}
      <JarvisVoiceWindow open={voiceOpen} onClose={() => setVoiceOpen(false)} onSubmit={onSubmit} />
    </div>
  );
}

// Export to global
Object.assign(window, {
  Icon, AppShell, AskCard, AgendaCard, UpcomingCard, GoalsCard, FocusCard, InsightsCard,
  TodayDashboard, EventSlip, ChatThread, CalendarView, TasksView, DocsView, MemoryView,
  ChatTurn, ChatTyping, PillComposer, JarvisVoiceWindow, ChatShell, SourceLogPill,
});
