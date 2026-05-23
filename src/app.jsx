// ============================================================
// Ant.AI — App entry (chat-first)
// Default view: fullscreen ChatGPT-style chat.
// Dashboard is secondary, opened via top-right button.
// ============================================================

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accentHex": "#7AE6FF",
  "greeting": "Evening",
  "landing": "chat"
}/*EDITMODE-END*/;

// ------------------------------------------------------------
// Intent + reply (mock)
// ------------------------------------------------------------
const CAL_TRIGGERS = ["add", "remind", "deadline", "calendar", "meeting", "due", "schedule", "block", "appointment"];
const detectCal = (txt) => {
  const l = txt.toLowerCase();
  return CAL_TRIGGERS.some(t => l.includes(t));
};

function mockEvent(text) {
  const lower = text.toLowerCase();
  const now = new Date();
  const t = new Date(now);
  t.setDate(t.getDate() + 1);
  t.setHours(16, 0, 0, 0);

  let title = "New event", description = "", location = null, attendees = null, duration = "1 hr", allDay = false;

  if (lower.includes("columbia")) {
    title = "Columbia MS AI — application deadline";
    t.setMonth(11, 15); t.setHours(23, 59);
    description = "SOP, transcripts, three letters. ApplyWeb portal.";
    duration = "all day"; allDay = true;
  } else if (lower.includes("kim") || lower.includes("email")) {
    title = "Email Prof. Kim — recommendation letter";
    const fri = new Date(now);
    fri.setDate(now.getDate() + ((5 - now.getDay() + 7) % 7 || 7));
    fri.setHours(9, 0);
    t.setTime(fri.getTime());
    description = "Friday 9am. Draft is in Docs / Letters / Kim_LoR.";
    duration = "15 min"; attendees = "Prof. Kim";
  } else if (lower.includes("syllabus")) {
    title = "COMS 4995 — 14 events drafted";
    description = "Problem sets, midterms, final demo. Review before adding.";
    duration = "term"; attendees = "14 events"; allDay = true;
  } else if (lower.includes("week") || lower.includes("plan")) {
    title = "Weekly plan — May 25 → May 31";
    description = "22 blocks. Classes fixed. Internship Tue/Thu. Thesis time Tue/Thu evenings.";
    duration = "1 week"; attendees = "22 blocks"; allDay = true;
  } else if (lower.includes("meeting") || lower.includes("schedule")) {
    title = "Meeting · " + text.slice(0, 60).replace(/^(schedule|set up|book|add)\s+/i, "");
    description = "Defaults from your last few similar meetings.";
    duration = "45 min"; attendees = "2 people"; location = "Google Meet";
  } else {
    title = text.replace(/^(add|remind me to|schedule|book|put)\s+/i, "").slice(0, 80) || "New event";
    description = "Inferred from your message. Edit before adding.";
  }
  return { title, start: t.toISOString(), duration, description, location, attendees, allDay };
}

function makeDraftEvent(kind, sourceText) {
  const now = new Date();
  const t = new Date(now);

  if (kind === "dinner") {
    t.setDate(now.getDate() + 1);
    t.setHours(19, 0, 0, 0);
    return {
      title: /sam/i.test(sourceText) ? "Dinner with Sam" : "Dinner",
      start: t.toISOString(),
      duration: /90/.test(sourceText) ? "90 min" : "1 hr",
      description: "Drafted from your request. Edit details before adding.",
      location: null,
      attendees: /sam/i.test(sourceText) ? "Sam" : null,
      allDay: false,
    };
  }

  if (kind === "deep-work") {
    const daysUntilTuesday = (2 - now.getDay() + 7) % 7 || 7;
    t.setDate(now.getDate() + daysUntilTuesday);
    t.setHours(13, 30, 0, 0);
    return {
      title: "Deep work block",
      start: t.toISOString(),
      duration: "2 hrs",
      description: "Protected focus time. Lower-priority meetings should move around this.",
      location: null,
      attendees: null,
      allDay: false,
    };
  }

  return mockEvent(sourceText);
}

function mockEvents(text) {
  const lower = text.toLowerCase();
  const events = [];

  if (lower.includes("dinner")) events.push(makeDraftEvent("dinner", text));
  if (lower.includes("columbia")) events.push(mockEvent("Add my Columbia AI deadline to my calendar"));
  if (lower.includes("kim") || lower.includes("email")) events.push(mockEvent("Remind me to email Prof. Kim on Friday"));
  if (lower.includes("deep work") || lower.includes("block")) events.push(makeDraftEvent("deep-work", text));

  if (!events.length) events.push(mockEvent(text));

  const seen = new Set();
  return events.filter(event => {
    const key = `${event.title}|${event.start}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function mockReply(text) {
  const l = text.toLowerCase();
  if (l.includes("tomorrow")) {
    return "Three things tomorrow — diffusion models at 10:30, lunch with Maya at 12:45, internship standup at 4. Open between 1:30 and 3:30. Want me to hold it for writing?";
  }
  if (l.includes("syllabus")) {
    return "Parsed. 14 events drafted — problem sets, two midterms, the final demo. Review and confirm below.";
  }
  if (l.includes("week") || l.includes("plan")) {
    return "Draft week below. Classes stayed put, internship work around them, thesis time on Tue and Thu evenings. Tweak anything in the card.";
  }
  if (CAL_TRIGGERS.some(t => l.includes(t))) {
    return "Drafted. Review and add when you're ready — nothing's pushed yet.";
  }
  return "Got it. Pull this from your calendar and docs, or keep it as a note?";
}

const STARTERS = [
  { short: "What's tomorrow?",     full: "What do I have tomorrow?" },
  { short: "Plan my week",         full: "Plan my week around classes and internship work" },
  { short: "Parse my syllabus",    full: "Turn my syllabus into calendar events" },
  { short: "Add Columbia deadline",full: "Add my Columbia AI deadline to my calendar" },
  { short: "Remind: email Kim",    full: "Remind me to email Prof. Kim on Friday" },
];

const DEV_STARTERS = [
  { short: "Project brief", full: "Help me turn this rough idea into a clean project brief with scope, risks, and next steps." },
  { short: "Architecture",  full: "Design a simple architecture for this app idea and call out the tradeoffs." },
  { short: "Code plan",     full: "Break this feature into implementation steps and tests." },
  { short: "Debug path",    full: "Help me debug a feature that feels stuck. Ask for the smallest useful context first." },
  { short: "UI critique",   full: "Critique this UI idea and suggest cleaner interaction patterns." },
];

const MODEL_OPTIONS = [
  { id: "fast", label: "Fast", detail: "quick chat" },
  { id: "balanced", label: "Balanced", detail: "daily work" },
  { id: "deep", label: "Deep", detail: "hard reasoning" },
  { id: "code", label: "Code", detail: "developer mode" },
];

function friendlyChatError(message) {
  const text = String(message || "");
  if (text.includes("insufficient_quota") || text.toLowerCase().includes("quota")) {
    return "The OpenAI account connected to this key has no available API credits yet. Add API billing/credits, then try again.";
  }
  if (text.includes("WinError 10013") || text.toLowerCase().includes("forbidden by its access permissions")) {
    return "The local server is blocked from reaching OpenAI. Restart it with network permission, then try again.";
  }
  if (text.includes("AbortError") || text.toLowerCase().includes("aborted") || text.toLowerCase().includes("research took too long")) {
    return "Research took too long. Try the exact school, program, campus type, and admissions year so I can search less broadly.";
  }
  return text || "I could not reach GPT yet.";
}

function shouldResearchDeadline(text) {
  const l = text.toLowerCase();
  return (
    (l.includes("deadline") || l.includes("application due") || l.includes("apply by") || l.includes("admission")) &&
    (l.includes("find") || l.includes("research") || l.includes("look up") || l.includes("search") || l.includes("school") ||
      l.includes("university") || l.includes("college") || l.includes("program") || l.includes("deadline for"))
  );
}

// ------------------------------------------------------------
// App
// ------------------------------------------------------------
function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [view, setView] = useState("chat");          // "chat" | "dashboard"
  const [dashTab, setDashTab] = useState("today");   // tab within the dashboard
  const [draft, setDraft] = useState("");
  const [chatMode, setChatMode] = useState("planner");
  const [modelChoice, setModelChoice] = useState("balanced");
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [addedEvents, setAddedEvents] = useState([]);
  const [calendarFocusDate, setCalendarFocusDate] = useState(null);
  const [eventStatuses, setEventStatuses] = useState({});
  const [apiKeyConfigured, setApiKeyConfigured] = useState(false);
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [rememberApiKey, setRememberApiKey] = useState(true);
  const [apiKeySaving, setApiKeySaving] = useState(false);
  const [apiKeyError, setApiKeyError] = useState("");

  const today = useMemo(() => new Date(), []);
  const dateLabel = today.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric" });

  // accent → CSS var
  useEffect(() => {
    const map = {
      "#7AE6FF": { l: 0.88, c: 0.12, h: 215 },
      "#8EA7FF": { l: 0.76, c: 0.13, h: 265 },
      "#6EE7D8": { l: 0.86, c: 0.11, h: 185 },
      "#B7D7FF": { l: 0.88, c: 0.07, h: 240 },
      "#D4F26A": { l: 0.88, c: 0.12, h: 215 },
      "#FFB76A": { l: 0.88, c: 0.12, h: 215 },
      "#FF7AC4": { l: 0.88, c: 0.12, h: 215 },
    };
    const { l, c, h } = map[t.accentHex] || map["#7AE6FF"];
    const root = document.documentElement;
    root.style.setProperty("--lime",      `oklch(${l} ${c} ${h})`);
    root.style.setProperty("--lime-dim",  `oklch(${l} ${c} ${h} / 0.5)`);
    root.style.setProperty("--lime-soft", `oklch(${l} ${c} ${h} / 0.12)`);
  }, [t.accentHex]);

  useEffect(() => {
    fetch("/api/key-status")
      .then(r => r.ok ? r.json() : { configured: false })
      .then(data => {
        setApiKeyConfigured(Boolean(data.configured));
        setShowKeyDialog(!data.configured);
      })
      .catch(() => setShowKeyDialog(true));
  }, []);

  async function saveApiKey() {
    const apiKey = apiKeyInput.trim();
    if (!apiKey) return;
    setApiKeySaving(true);
    setApiKeyError("");
    try {
      const res = await fetch("/api/key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, remember: rememberApiKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save the key.");
      setApiKeyConfigured(true);
      setShowKeyDialog(false);
      setApiKeyInput("");
    } catch (err) {
      setApiKeyError(err.message || "Could not save the key.");
    } finally {
      setApiKeySaving(false);
    }
  }

  async function send(input) {
    let text = (typeof input === "string" ? input : draft).trim();
    if (!text) return;

    // Sending always switches to chat
    if (view !== "chat") setView("chat");

    const uid = `m_${Date.now()}_u`;
    const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const history = messages
      .filter(m => m.kind === "text" || m.kind === "calendar")
      .map(m => ({ role: m.role, content: m.content || "" }));
    setMessages(p => [...p, { id: uid, role: "user", kind: "text", content: text, time }]);
    setDraft("");
    setIsTyping(true);

    let timeoutId = null;
    try {
      const researching = shouldResearchDeadline(text);
      const controller = new AbortController();
      timeoutId = window.setTimeout(() => controller.abort(), researching ? 42000 : 70000);
      const res = await fetch(researching ? "/api/research-deadline" : "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, mode: chatMode, model: modelChoice }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 || data.needsKey) {
        setShowKeyDialog(true);
        throw new Error("Paste your OpenAI API key to connect GPT.");
      }
      if (!res.ok) throw new Error(data.error || "GPT request failed.");

      const isCal = researching ? Boolean(data.event) : (detectCal(text) || Boolean(data.event));
      const reply = data.reply || mockReply(text);
      const rtime = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      if (isCal) {
        const events = data.event ? [data.event] : mockEvents(text);
        setMessages(p => [
          ...p,
          { id: `m_${Date.now()}_a`, role: "assistant", kind: "text", content: reply, time: rtime },
          ...events.map((event, index) => ({
            id: `m_${Date.now()}_cal_${index}`,
            role: "assistant",
            kind: "calendar",
            content: index === 0 ? `${events.length} draft${events.length === 1 ? "" : "s"} ready to review.` : "",
            time: rtime,
            event,
          })),
        ]);
      } else {
        setMessages(p => [...p, { id: `m_${Date.now()}_a`, role: "assistant", kind: "text", content: reply, time: rtime }]);
      }
    } catch (err) {
      const aid = `m_${Date.now()}_err`;
      const rtime = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      setMessages(p => [...p, {
        id: aid,
        role: "assistant",
        kind: "text",
        content: friendlyChatError(err.message),
        time: rtime,
      }]);
    } finally {
      if (timeoutId) window.clearTimeout(timeoutId);
      setIsTyping(false);
    }
  }

  function newChat() {
    setMessages([]);
    setDraft("");
    setEventStatuses({});
    setAddedEvents([]);
    setCalendarFocusDate(null);
  }

  function addAssistantNote(content) {
    const id = `m_${Date.now()}_note`;
    const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    setMessages(p => [...p, { id, role: "assistant", kind: "text", content, time }]);
  }

  function findCalendarMessage(id) {
    return messages.find(m => m.id === id && m.kind === "calendar");
  }

  function patchCalendarMessage(id, event) {
    setMessages(items => items.map(item => (
      item.id === id && item.kind === "calendar"
        ? { ...item, event }
        : item
    )));
  }

  function handleAddEvent(id, updatedEvent) {
    const m = findCalendarMessage(id);
    const event = updatedEvent || m?.event;
    if (event) {
      patchCalendarMessage(id, event);
      setCalendarFocusDate(event.start);
      setEventStatuses(statuses => ({ ...statuses, [id]: "added" }));
      setAddedEvents(events => (
        events.some(event => event.messageId === id)
          ? events
          : [...events, { ...event, messageId: id }]
      ));
    }
    addAssistantNote(event?.title
      ? `Added "${event.title}" to the in-app calendar. Open Calendar to jump to it.`
      : "Added that event to the in-app calendar.");
  }

  function handleEditEvent(id, updatedEvent) {
    const m = findCalendarMessage(id);
    if (updatedEvent) {
      patchCalendarMessage(id, updatedEvent);
      addAssistantNote(`Updated the draft for "${updatedEvent.title}". Review it, then add when ready.`);
      return;
    }
    addAssistantNote("Tell me what to change and I will revise the draft before adding it.");
  }

  function handleCancelEvent(id, action) {
    const m = findCalendarMessage(id);
    const title = m?.event?.title || "that event";
    if (action === "undo") {
      setEventStatuses(statuses => ({ ...statuses, [id]: "draft" }));
      setAddedEvents(events => events.filter(event => event.messageId !== id));
    } else if (action === "dismiss") {
      setEventStatuses(statuses => ({ ...statuses, [id]: "dismissed" }));
    }
    addAssistantNote(action === "undo"
      ? `Removed "${title}" from the in-app calendar.`
      : `Dismissed "${title}".`);
  }

  // Cmd/Ctrl + shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        if (e.key === "/") { e.preventDefault(); setView("chat"); }
        if (e.key === "." || e.key === "k") {
          // ⌘. or ⌘K — toggle dashboard
          e.preventDefault();
          setView(v => v === "chat" ? "dashboard" : "chat");
        }
      }
      if (e.key === "Escape" && view === "dashboard") {
        setView("chat");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  // ------------------------------------------------------------
  // Render
  // ------------------------------------------------------------
  const headerByTab = {
    today:    <>Today<span className="punct">.</span></>,
    calendar: <>Calendar<span className="punct">.</span></>,
    focus:    <>Focus<span className="punct">.</span></>,
    tasks:    <>Tasks<span className="punct">.</span></>,
    docs:     <>Documents<span className="punct">.</span></>,
    memory:   <>Memory<span className="punct">.</span></>,
  };

  return (
    <>
      {view === "chat" && (
        <ChatShell
          greeting={t.greeting || "Hi"}
          messages={messages}
          isTyping={isTyping}
          mode={chatMode}
          onModeChange={setChatMode}
          modelChoice={modelChoice}
          modelOptions={MODEL_OPTIONS}
          onModelChange={setModelChoice}
          draft={draft}
          onChangeDraft={setDraft}
          onSubmit={send}
          onOpenDashboard={() => setView("dashboard")}
          onNewChat={newChat}
          starters={chatMode === "developer" ? DEV_STARTERS : STARTERS}
          apiKeyConfigured={apiKeyConfigured}
          onConfigureKey={() => setShowKeyDialog(true)}
          eventStatuses={eventStatuses}
          onAddEvent={handleAddEvent}
          onEditEvent={handleEditEvent}
          onCancelEvent={handleCancelEvent}
        />
      )}

      {view === "dashboard" && (
        <AppShell
          activeNav={dashTab}
          onNav={setDashTab}
          headerTitle={headerByTab[dashTab]}
          dateLabel={dateLabel}
          onAskClick={() => setView("chat")}
        >
          {/* Override the AppShell topbar's right side via a portal-ish approach
              isn't needed — we just keep both buttons available. The "Ask Ant.AI"
              pill in the header already routes back to chat. */}
          {dashTab === "today" && (
            <TodayDashboard
              value={draft}
              onChange={setDraft}
              onSubmit={(v) => { setView("chat"); send(v); }}
              suggestions={STARTERS}
              onAcceptInsight={() => { setView("chat"); send("Apply: auto-block 1:30–3:30 PM Mon–Thu for deep work"); }}
            />
          )}
          {dashTab === "calendar" && (
            <CalendarView
              today={today}
              addedEvents={addedEvents}
              focusDate={calendarFocusDate}
            />
          )}
          {dashTab === "focus"    && <FocusModeView />}
          {dashTab === "tasks"    && <TasksView />}
          {dashTab === "docs"     && <DocsView onOpenChat={() => { setView("chat"); setChatMode("developer"); }} />}
          {dashTab === "memory"   && <MemoryView />}
        </AppShell>
      )}

      <TweaksPanel title="Tweaks">
        <TweakSection label="Accent" />
        <TweakColor
          label="Primary"
          value={t.accentHex}
          onChange={v => setTweak("accentHex", v)}
          options={["#7AE6FF", "#8EA7FF", "#6EE7D8", "#B7D7FF"]}
        />
        <TweakSection label="Greeting" />
        <TweakRadio
          label="Time of day"
          value={t.greeting}
          onChange={v => setTweak("greeting", v)}
          options={["Morning", "Afternoon", "Evening"]}
        />
        <TweakSection label="View" />
        <TweakRadio
          label="Default"
          value={view}
          onChange={v => setView(v)}
          options={["chat", "dashboard"]}
        />
        <TweakSection label="Demo prompts" />
        <TweakButton label="Reset chat" onClick={newChat} />
        <TweakButton
          label="What's tomorrow?"
          onClick={() => send("What do I have tomorrow?")}
        />
        <TweakButton
          label="Add Columbia deadline"
          onClick={() => send("Add my Columbia AI deadline to my calendar")}
        />
        <TweakButton
          label="Plan my week"
          onClick={() => send("Plan my week around classes and internship work")}
        />
      </TweaksPanel>

      {showKeyDialog && (
        <div className="key-modal" role="dialog" aria-modal="true" aria-label="Connect GPT">
          <div className="key-card">
            <div className="key-card-head">
              <div>
                <h2>Connect GPT</h2>
                <p>Remembering saves the key locally in <code>.env.local</code>. It is ignored by git.</p>
              </div>
              {apiKeyConfigured && (
                <button className="key-close" onClick={() => setShowKeyDialog(false)} aria-label="Close">
                  ×
                </button>
              )}
            </div>
            <label className="key-field">
              <span>OpenAI API key</span>
              <input
                type="password"
                value={apiKeyInput}
                onChange={e => setApiKeyInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") saveApiKey(); }}
                placeholder="sk-..."
                autoFocus
              />
            </label>
            <label className="key-remember">
              <input
                type="checkbox"
                checked={rememberApiKey}
                onChange={e => setRememberApiKey(e.target.checked)}
              />
              <span>Remember on this machine</span>
            </label>
            {apiKeyError && <div className="key-error">{apiKeyError}</div>}
            <div className="key-actions">
              {apiKeyConfigured && (
                <button className="key-secondary" onClick={() => setShowKeyDialog(false)}>
                  Cancel
                </button>
              )}
              <button className="key-primary" onClick={saveApiKey} disabled={apiKeySaving || !apiKeyInput.trim()}>
                {apiKeySaving ? "Connecting..." : rememberApiKey ? "Save and connect" : "Use for this session"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
