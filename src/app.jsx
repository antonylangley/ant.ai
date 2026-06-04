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

const BACKEND_API_BASE = "http://localhost:8000";
const { useState, useEffect, useMemo, useRef, useLayoutEffect } = React;

console.log("ANT FRONTEND USING RAG BACKEND:", BACKEND_API_BASE);

// ------------------------------------------------------------
// Intent + reply (mock calendar helpers stay for UI/calendar cards)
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

  let title = "New event";
  let description = "";
  let location = null;
  let attendees = null;
  let duration = "1 hr";
  let allDay = false;

  if (lower.includes("columbia")) {
    title = "Columbia MS AI — application deadline";
    t.setMonth(11, 15);
    t.setHours(23, 59);
    description = "SOP, transcripts, three letters. ApplyWeb portal.";
    duration = "all day";
    allDay = true;
  } else if (lower.includes("kim") || lower.includes("email")) {
    title = "Email Prof. Kim — recommendation letter";
    const fri = new Date(now);
    fri.setDate(now.getDate() + ((5 - now.getDay() + 7) % 7 || 7));
    fri.setHours(9, 0);
    t.setTime(fri.getTime());
    description = "Friday 9am. Draft is in Docs / Letters / Kim_LoR.";
    duration = "15 min";
    attendees = "Prof. Kim";
  } else if (lower.includes("syllabus")) {
    title = "COMS 4995 — 14 events drafted";
    description = "Problem sets, midterms, final demo. Review before adding.";
    duration = "term";
    attendees = "14 events";
    allDay = true;
  } else if (lower.includes("week") || lower.includes("plan")) {
    title = "Weekly plan — May 25 → May 31";
    description = "22 blocks. Classes fixed. Internship Tue/Thu. Thesis time Tue/Thu evenings.";
    duration = "1 week";
    attendees = "22 blocks";
    allDay = true;
  } else if (lower.includes("meeting") || lower.includes("schedule")) {
    title = "Meeting · " + text.slice(0, 60).replace(/^(schedule|set up|book|add)\s+/i, "");
    description = "Defaults from your last few similar meetings.";
    duration = "45 min";
    attendees = "2 people";
    location = "Google Meet";
  } else {
    title = text.replace(/^(add|remind me to|schedule|book|put)\s+/i, "").slice(0, 80) || "New event";
    description = "Inferred from your message. Edit before adding.";
  }

  

  return {
    title,
    start: t.toISOString(),
    duration,
    description,
    location,
    attendees,
    allDay
  };
}

function looksLikeCalendarCommand(text) {
  const lower = text.toLowerCase();

  return (
    lower.includes("calendar") ||
    lower.includes("schedule") ||
    lower.includes("remind") ||
    lower.includes("appointment") ||
    lower.includes("meeting") ||
    lower.includes("deadline") ||
    lower.includes("pick up") ||
    lower.includes("pickup") ||
    lower.includes("flight") ||
    lower.includes("airport")
  );
}

function parseCalendarDateTime(text) {
  const now = new Date();
  const lower = text.toLowerCase();

  const monthMap = {
    january: 0, jan: 0,
    february: 1, feb: 1,
    march: 2, mar: 2,
    april: 3, apr: 3,
    may: 4,
    june: 5, jun: 5,
    july: 6, jul: 6,
    august: 7, aug: 7,
    september: 8, sep: 8,
    october: 9, oct: 9,
    november: 10, nov: 10,
    december: 11, dec: 11,
  };

  let month = now.getMonth();
  let day = now.getDate();
  let year = now.getFullYear();

  const dateMatch = lower.match(
    /\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|october|oct|november|nov|december|dec)\s+(\d{1,2})(st|nd|rd|th)?\b/
  );

  if (dateMatch) {
    month = monthMap[dateMatch[1]];
    day = Number(dateMatch[2]);
  }

  const explicitYearMatch = lower.match(/\b(20\d{2})\b/);
  if (explicitYearMatch) {
    year = Number(explicitYearMatch[1]);
  }

  let hour = 9;
  let minute = 0;

  const timeMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?|am|pm)?\b/);

  if (timeMatch) {
    hour = Number(timeMatch[1]);
    minute = timeMatch[2] ? Number(timeMatch[2]) : 0;

    const meridian = timeMatch[3] || "";

    if (meridian.includes("p") && hour < 12) {
      hour += 12;
    }

    if (meridian.includes("a") && hour === 12) {
      hour = 0;
    }
  }

  const start = new Date(year, month, day, hour, minute, 0, 0);

  return start;
}

function buildCalendarEventFromCommand(userText, assistantAnswer = "") {
  const combined = `${userText}\n${assistantAnswer}`;
  const lower = combined.toLowerCase();

  const start = parseCalendarDateTime(userText);

  let person = null;

  if (lower.includes("neta")) {
    person = "Neta";
  } else if (lower.includes("girlfriend")) {
    person = "my girlfriend";
  }

  let location = null;

  if (lower.includes("jfk")) {
    location = "JFK Airport";
  } else if (lower.includes("airport")) {
    location = "Airport";
  }

  let title = "New calendar event";

  if (lower.includes("pick up") || lower.includes("pickup")) {
    title = person
      ? `Pick up ${person}${location ? ` at ${location}` : ""}`
      : `Pickup${location ? ` at ${location}` : ""}`;
  } else if (lower.includes("deadline")) {
    title = "Deadline";
  } else if (lower.includes("meeting")) {
    title = "Meeting";
  } else if (lower.includes("remind")) {
    title = userText.replace(/^remind me to\s+/i, "").slice(0, 80);
  } else {
    title = userText.slice(0, 80);
  }

  return {
    title,
    start: start.toISOString(),
    duration: "1 hr",
    description: assistantAnswer
      ? `Drafted from your request. Context used by Ant.AI: ${assistantAnswer.slice(0, 240)}`
      : "Drafted from your request.",
    location,
    attendees: person,
    allDay: false,
  };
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

function friendlyChatError(message) {
  const text = String(message || "");

  if (text.includes("Failed to fetch")) {
    return "I could not reach the Ant.AI backend. Make sure FastAPI is running on http://localhost:8000.";
  }

  if (text.includes("insufficient_quota") || text.toLowerCase().includes("quota")) {
    return "The OpenAI account connected to this key has no available API credits yet. Add API billing/credits, then try again.";
  }

  if (text.includes("WinError 10013") || text.toLowerCase().includes("forbidden by its access permissions")) {
    return "The local server is blocked from reaching OpenAI. Restart it with network permission, then try again.";
  }

  if (text.includes("AbortError") || text.toLowerCase().includes("aborted")) {
    return "The backend request took too long. Try again with a shorter prompt.";
  }

  return text || "I could not reach the Ant.AI backend yet.";
}

const STARTERS = [
  { short: "What's tomorrow?", full: "What do I have tomorrow?" },
  { short: "Plan my week", full: "Plan my week around classes and internship work" },
  { short: "Parse my syllabus", full: "Turn my syllabus into calendar events" },
  { short: "Add Columbia deadline", full: "Add my Columbia AI deadline to my calendar" },
  { short: "Remind: email Kim", full: "Remind me to email Prof. Kim on Friday" },
];

const DEV_STARTERS = [
  { short: "Project brief", full: "Help me turn this rough idea into a clean project brief with scope, risks, and next steps." },
  { short: "Architecture", full: "Design a simple architecture for this app idea and call out the tradeoffs." },
  { short: "Code plan", full: "Break this feature into implementation steps and tests." },
  { short: "Debug path", full: "Help me debug a feature that feels stuck. Ask for the smallest useful context first." },
  { short: "UI critique", full: "Critique this UI idea and suggest cleaner interaction patterns." },
];

const MODEL_OPTIONS = [
  { id: "fast", label: "Fast", detail: "quick chat" },
  { id: "balanced", label: "Balanced", detail: "daily work" },
  { id: "deep", label: "Deep", detail: "hard reasoning" },
  { id: "code", label: "Code", detail: "developer mode" },
];

function buildSourceText(sources) {
  if (!sources || !sources.length) return "";

  return "\n\nSources:\n" + sources
    .map((source, index) => {
      const similarity = typeof source.similarity === "number"
        ? source.similarity.toFixed(3)
        : "N/A";

      const preview = source.preview || "No preview available.";

      return `${index + 1}. ${preview} (similarity: ${similarity})`;
    })
    .join("\n");
}

function sanitizeConversationId(value) {
  if (!value) return null;

  const clean = String(value).trim();

  if (
    clean === "" ||
    clean.toLowerCase() === "null" ||
    clean.toLowerCase() === "none" ||
    clean.toLowerCase() === "undefined" ||
    clean.toLowerCase() === "string"
  ) {
    return null;
  }

  return clean;
}

async function draftCalendarEvent(text, conversationId) {
  const safeConversationId = sanitizeConversationId(conversationId);

  const res = await fetch(`${BACKEND_API_BASE}/calendar/draft`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      conversation_id: safeConversationId,
      message: text
    })
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.detail || data.error || "Calendar draft failed.");
  }

  return data;
}

function normalizeFileName(value) {
  return String(value || "").trim().replace(/^['"]|['"]$/g, "");
}

function isYesResponse(value) {
  return /^(yes|yeah|yep|sure|confirm|okay|ok|do it|please)$/i.test(String(value || "").trim());
}

function isNoResponse(value) {
  return /^(no|nah|nope|cancel|stop|never|not now|don't|do not|no thanks)$/i.test(String(value || "").trim());
}

async function fetchWorkspaceFiles() {
  const res = await fetch(`${BACKEND_API_BASE}/workspace/files`);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.detail || data.error || "Could not list workspace files.");
  }

  return data.files || [];
}

async function findWorkspaceFileByName(name) {
  const files = await fetchWorkspaceFiles();
  const normalized = normalizeFileName(name).toLowerCase();

  const exact = files.find(file => String(file.name || "").toLowerCase() === normalized);
  if (exact) return exact;

  const substringMatches = files.filter(file => String(file.name || "").toLowerCase().includes(normalized));
  if (substringMatches.length === 1) return substringMatches[0];
  if (substringMatches.length > 1) {
    throw new Error(`Multiple workspace files match "${name}". Please specify the exact file name.`);
  }

  throw new Error(`Workspace file "${name}" was not found.`);
}

async function saveWorkspaceFile(fileId, content) {
  const res = await fetch(`${BACKEND_API_BASE}/workspace/files/${fileId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ content })
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.detail || data.error || "Could not update workspace file.");
  }

  return data.file;
}

async function deleteWorkspaceFileById(fileId) {
  const res = await fetch(`${BACKEND_API_BASE}/workspace/files/${fileId}`, {
    method: "DELETE"
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.detail || data.error || "Could not delete workspace file.");
  }

  return true;
}

function parseWorkspaceCommand(text) {
  const trimmed = String(text || "").trim();
  const lower = trimmed.toLowerCase();

  if (/(?:^|\b)(?:list|show|what).*\b(workspace )?files\b/.test(lower) || /\b(files in workspace|workspace files)\b/.test(lower)) {
    return { type: "list" };
  }

  const createMatch = trimmed.match(/^(?:create|new|make)\s+(?:file\s+)?["']?([^"']+)["']?(?:\s+(?:with\s+content|content|as)\s*[:\-]?\s*(.+))?$/i);
  if (createMatch) {
    return {
      type: "create",
      fileName: normalizeFileName(createMatch[1]),
      content: createMatch[2] ? createMatch[2].trim() : ""
    };
  }

  const updateMatch = trimmed.match(/^(?:edit|update|overwrite)\s+(?:file\s+)?["']?([^"']+)["']?(?:\s+(?:to|with\s+content|as)\s*[:\-]?\s*(.+))$/i);
  if (updateMatch) {
    return {
      type: "update",
      fileName: normalizeFileName(updateMatch[1]),
      content: updateMatch[2] ? updateMatch[2].trim() : ""
    };
  }

  const appendMatch = trimmed.match(/^(?:append|add)\s+(?:to\s+)?(?:file\s+)?["']?([^"']+)["']?(?:\s+(?:with\s+content|content|as)\s*[:\-]?\s*(.+))$/i);
  if (appendMatch) {
    return {
      type: "append",
      fileName: normalizeFileName(appendMatch[1]),
      content: appendMatch[2] ? appendMatch[2].trim() : ""
    };
  }

  const readMatch = trimmed.match(/^(?:read|open|view|show)\s+(?:file\s+)?["']?([^"']+)["']?$/i);
  if (readMatch) {
    return {
      type: "read",
      fileName: normalizeFileName(readMatch[1])
    };
  }

  const deleteMatch = trimmed.match(/^(?:delete|remove|erase)\s+(?:file\s+)?["']?([^"']+)["']?$/i);
  if (deleteMatch) {
    return {
      type: "delete",
      fileName: normalizeFileName(deleteMatch[1])
    };
  }

  return null;
}


// ------------------------------------------------------------
// App
// ------------------------------------------------------------
function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [view, setView] = useState("chat");
  const [dashTab, setDashTab] = useState("today");
  const [draft, setDraft] = useState("");
  const [chatMode, setChatMode] = useState("planner");
  const [modelChoice, setModelChoice] = useState("balanced");
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [pendingWorkspaceCommand, setPendingWorkspaceCommand] = useState(null);
  const [selectedWorkspaceFileId, setSelectedWorkspaceFileId] = useState(null);
  const [addedEvents, setAddedEvents] = useState([]);
  const [savedCalendarEvents, setSavedCalendarEvents] = useState([]);

  async function runWorkspaceCommand(text) {
    const command = parseWorkspaceCommand(text);
    if (!command) {
      return false;
    }

    try {
      if (command.type === "list") {
        const files = await fetchWorkspaceFiles();
        const response = files.length
          ? `Workspace files:\n${files.map(file => `- ${file.name} (${file.size || 0} bytes)`).join("\n")}`
          : "Your workspace is empty. Use create file or upload a file to get started.";

        addAssistantNote(response);
        return true;
      }

      if (command.type === "create") {
        const res = await fetch(`${BACKEND_API_BASE}/workspace/files`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: command.fileName,
            content: command.content || ""
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.detail || data.error || "Could not create workspace file.");
        }

        addAssistantFileMessage(data.file, "created", command.content ? "Created the file and added your content." : "Created the file in your workspace.");
        window.dispatchEvent(new CustomEvent("workspace-changed"));
        return true;
      }

      if (command.type === "read") {
        const file = await findWorkspaceFileByName(command.fileName);
        const res = await fetch(`${BACKEND_API_BASE}/workspace/files/${file.id}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.detail || data.error || "Could not open workspace file.");
        }

        const preview = String(data.file.content || "").slice(0, 2000);
        addAssistantNote(`Contents of "${file.name}":\n\n${preview}${String(data.file.content || "").length > 2000 ? "\n\n(Truncated output)" : ""}`);
        return true;
      }

      if (command.type === "update") {
        if (!command.content) {
          addAssistantNote(`What would you like to update "${command.fileName}" with? Please include the new content in your message.`);
          return true;
        }

        const file = await findWorkspaceFileByName(command.fileName);
        const saved = await saveWorkspaceFile(file.id, command.content);
        addAssistantFileMessage(saved, "updated", `Updated workspace file "${saved.name}" with the new content.`);
        window.dispatchEvent(new CustomEvent("workspace-changed"));
        return true;
      }

      if (command.type === "append") {
        if (!command.content) {
          addAssistantNote(`What content would you like to append to "${command.fileName}"?`);
          return true;
        }

        const file = await findWorkspaceFileByName(command.fileName);
        const res = await fetch(`${BACKEND_API_BASE}/workspace/files/${file.id}`);
        const current = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(current.detail || current.error || "Could not open workspace file.");
        }

        const updated = `${current.file.content || ""}\n${command.content}`;
        const saved = await saveWorkspaceFile(file.id, updated);
        addAssistantFileMessage(saved, "updated", `Appended content to "${saved.name}".`);
        window.dispatchEvent(new CustomEvent("workspace-changed"));
        return true;
      }

      if (command.type === "delete") {
        const file = await findWorkspaceFileByName(command.fileName);
        setPendingWorkspaceCommand({ action: "delete", fileId: file.id, fileName: file.name });
        addAssistantNote(`Are you sure you want to delete workspace file "${file.name}"? Reply yes or no.`);
        return true;
      }
    } catch (err) {
      addAssistantNote(err.message || "I could not run that workspace command.");
      return true;
    }

    return false;
  }

  async function processPendingWorkspaceConfirmation(text) {
    if (!pendingWorkspaceCommand) return false;

    const yes = isYesResponse(text);
    const no = isNoResponse(text);

    if (!yes && !no) {
      return false;
    }

    if (no) {
      addAssistantNote(`Okay, I will not delete "${pendingWorkspaceCommand.fileName}".`);
      setPendingWorkspaceCommand(null);
      return true;
    }

    try {
      await deleteWorkspaceFileById(pendingWorkspaceCommand.fileId);
      addAssistantNote(`Deleted workspace file "${pendingWorkspaceCommand.fileName}".`);
      window.dispatchEvent(new CustomEvent("workspace-changed"));
    } catch (err) {
      addAssistantNote(err.message || `I could not delete "${pendingWorkspaceCommand.fileName}".`);
    } finally {
      setPendingWorkspaceCommand(null);
    }

    return true;
  }

  function openWorkspaceFile(fileId) {
    if (!fileId) return;
    setView("dashboard");
    setDashTab("workspaces");
    setSelectedWorkspaceFileId(fileId);
  }

  const [calendarFocusDate, setCalendarFocusDate] = useState(null);
  const [eventStatuses, setEventStatuses] = useState({});
  const [apiKeyConfigured, setApiKeyConfigured] = useState(true);
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [rememberApiKey, setRememberApiKey] = useState(true);
  const [apiKeySaving, setApiKeySaving] = useState(false);
  const [apiKeyError, setApiKeyError] = useState("");

  const today = useMemo(() => new Date(), []);
  const dateLabel = today.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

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

    root.style.setProperty("--lime", `oklch(${l} ${c} ${h})`);
    root.style.setProperty("--lime-dim", `oklch(${l} ${c} ${h} / 0.5)`);
    root.style.setProperty("--lime-soft", `oklch(${l} ${c} ${h} / 0.12)`);
  }, [t.accentHex]);

  async function saveApiKey() {
    const apiKey = apiKeyInput.trim();
    if (!apiKey) return;

    setApiKeySaving(true);
    setApiKeyError("");

    try {
      setApiKeyConfigured(true);
      setShowKeyDialog(false);
      setApiKeyInput("");
    } catch (err) {
      setApiKeyError(err.message || "Could not save the key.");
    } finally {
      setApiKeySaving(false);
    }
  }

  async function loadConversations() {
    try {
      const res = await fetch(`${BACKEND_API_BASE}/conversations`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || data.error || "Could not load conversations.");
      }

      setConversations(data.conversations || []);
    } catch (err) {
      console.error("Could not load conversations:", err);
    }
  }

  async function loadConversation(conversationIdToLoad) {
    if (!conversationIdToLoad) return;

    try {
      const res = await fetch(`${BACKEND_API_BASE}/conversations/${conversationIdToLoad}/messages`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || data.error || "Could not load conversation messages.");
      }

      const loadedMessages = (data.messages || []).map(msg => ({
        id: msg.id,
        role: msg.role,
        kind: "text",
        content: msg.content,
        sources: [],
        time: new Date(msg.created_at).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      }));

      setConversationId(data.conversation_id);
      setMessages(loadedMessages);
      setView("chat");
    } catch (err) {
      console.error("Could not load conversation:", err);
    }
  }

  useEffect(() => {
    loadConversations();

    const retry = window.setTimeout(() => {
      loadConversations();
    }, 750);

    const onFocus = () => {
      loadConversations();
    };

    window.addEventListener("focus", onFocus);

    return () => {
      window.clearTimeout(retry);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  async function loadCalendarEvents() {
    try {
      const res = await fetch(`${BACKEND_API_BASE}/calendar/events`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || data.error || "Could not load calendar events.");
      }

      const events = (data.events || []).map(event => ({
        id: event.id,
        title: event.title,
        start: event.start_time,
        duration: event.duration || "1 hr",
        location: event.location,
        attendees: event.attendees,
        description: event.description || "",
        allDay: event.all_day,
        status: event.status,
        source: "database",
        created_at: event.created_at,
      }));

      console.log("Loaded calendar events from backend:", events);

      setSavedCalendarEvents(events);
    } catch (err) {
      console.error("Could not load calendar events:", err);
    }
  }

  async function saveCalendarEvent(event, sourceMessageId) {
    const safeConversationId = sanitizeConversationId(conversationId);
    const body = {
      title: event.title,
      start: event.start,
      duration: event.duration || "1 hr",
      location: event.location,
      attendees: event.attendees,
      description: event.description,
      allDay: Boolean(event.allDay),
      conversation_id: safeConversationId,
      source_message: sourceMessageId || event.title,
      metadata: {
        source: "assistant",
        source_message_id: sourceMessageId,
      },
    };

    const res = await fetch(`${BACKEND_API_BASE}/calendar/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.detail || data.error || "Could not save calendar event.");
    }

    const createdEvent = data.event;
    return {
      ...createdEvent,
      start: createdEvent.start_time || createdEvent.start,
      allDay: createdEvent.all_day ?? createdEvent.allDay,
    };
  }

  async function deleteSavedCalendarEvent(eventId) {
    if (!eventId) return;

    try {
      const res = await fetch(`${BACKEND_API_BASE}/calendar/events/${eventId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.detail || data.error || "Could not delete calendar event.");
      }

      setSavedCalendarEvents(events => events.filter(event => event.id !== eventId));
    } catch (err) {
      console.error("Could not delete calendar event:", err);
    }
  }

  useEffect(() => {
    loadCalendarEvents();

    const onFocus = () => loadCalendarEvents();
    window.addEventListener("focus", onFocus);

    return () => window.removeEventListener("focus", onFocus);
  }, []);

  async function send(input) {
    const text = (typeof input === "string" ? input : draft).trim();
    if (!text) return;

    if (view !== "chat") setView("chat");

    const uid = `m_${Date.now()}_u`;
    const time = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit"
    });

    setMessages(prev => [
      ...prev,
      {
        id: uid,
        role: "user",
        kind: "text",
        content: text,
        time
      }
    ]);

    setDraft("");
    setIsTyping(true);

    if (await processPendingWorkspaceConfirmation(text)) {
      setIsTyping(false);
      return;
    }

    if (await runWorkspaceCommand(text)) {
      setIsTyping(false);
      return;
    }

    if (looksLikeCalendarCommand(text)) {
      try {
        const data = await draftCalendarEvent(text, conversationId);

        setConversationId(data.conversation_id || null);
        loadConversations();

        const rtime = new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit"
        });

        setMessages(prev => [
          ...prev,
          {
            id: `m_${Date.now()}_cal`,
            role: "assistant",
            kind: "calendar",
            content: "I drafted a calendar event from your message.",
            event: data.event,
            sources: data.sources || [],
            time: rtime
          }
        ]);
      } catch (err) {
        const rtime = new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit"
        });

        setMessages(prev => [
          ...prev,
          {
            id: `m_${Date.now()}_err`,
            role: "assistant",
            kind: "text",
            content: friendlyChatError(err.message),
            sources: [],
            time: rtime
          }
        ]);
      } finally {
        setIsTyping(false);
      }

      return;
    }

    const safeConversationId = sanitizeConversationId(conversationId);

    console.log("Sending message to FastAPI backend:", {
      url: `${BACKEND_API_BASE}/chat`,
      conversation_id: safeConversationId,
      message: text
    });

    try {
      const res = await fetch(`${BACKEND_API_BASE}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          conversation_id: safeConversationId,
          message: text
        })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.detail || data.error || "Ant.AI backend request failed.");
      }

      setConversationId(data.conversation_id || null);
      loadConversations();

      const rtime = new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit"
      });

      setMessages(prev => [
        ...prev,
        {
          id: `m_${Date.now()}_a`,
          role: "assistant",
          kind: "text",
          content: data.answer || "No answer returned.",
          sources: data.sources || [],
          time: rtime
        }
      ]);
    } catch (err) {
      const aid = `m_${Date.now()}_err`;
      const rtime = new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit"
      });

      console.error("Ant.AI backend chat error:", err);

      setMessages(prev => [
        ...prev,
        {
          id: aid,
          role: "assistant",
          kind: "text",
          content: friendlyChatError(err.message),
          time: rtime
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  }

  function newChat() {
    setMessages([]);
    setConversationId(null);
    setDraft("");
    setEventStatuses({});
    setAddedEvents([]);
    setCalendarFocusDate(null);
  }

  function addAssistantNote(content) {
    const id = `m_${Date.now()}_note`;
    const time = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit"
    });

    setMessages(prev => [
      ...prev,
      {
        id,
        role: "assistant",
        kind: "text",
        content,
        time
      }
    ]);
  }

  function addAssistantFileMessage(file, action, note) {
    const id = `m_${Date.now()}_file`;
    const time = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit"
    });

    setMessages(prev => [
      ...prev,
      {
        id,
        role: "assistant",
        kind: "file",
        file,
        action,
        note,
        time
      }
    ]);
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

  async function handleAddEvent(id, updatedEvent) {
    const m = findCalendarMessage(id);
    const event = updatedEvent || m?.event;

    if (!event) return;

    patchCalendarMessage(id, event);
    setEventStatuses(statuses => ({ ...statuses, [id]: "added" }));

    try {
      const savedEvent = await saveCalendarEvent(event, m?.content || "");

      // Refresh from backend so saved events state is authoritative
      await loadCalendarEvents();

      setCalendarFocusDate(event.start);

      addAssistantNote(event?.title
        ? `Added "${event.title}" to your saved calendar.`
        : "Added that event to your saved calendar.");
    } catch (err) {
      console.error("Could not persist calendar event:", err);
      setAddedEvents(events => (
        events.some(event => event.messageId === id)
          ? events
          : [...events, { ...event, messageId: id }]
      ));
      addAssistantNote(event?.title
        ? `Added "${event.title}" to the in-app calendar, but persistence failed.`
        : "Added that event to the in-app calendar, but persistence failed.");
    }
  }

  function handleEditEvent(id, updatedEvent) {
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

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        if (e.key === "/") {
          e.preventDefault();
          setView("chat");
        }

        if (e.key === "." || e.key === "k") {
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

  const headerByTab = {
    today: <>Today<span className="punct">.</span></>,
    calendar: <>Calendar<span className="punct">.</span></>,
    tasks: <>Tasks<span className="punct">.</span></>,
    docs: <>Documents<span className="punct">.</span></>,
    memory: <>Memory<span className="punct">.</span></>,
    workspaces: <>Workspaces<span className="punct">.</span></>,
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
          onOpenWorkspaces={() => {
            setView("dashboard");
            setDashTab("workspaces");
          }}
          onOpenWorkspaceFile={openWorkspaceFile}
          onNewChat={newChat}
          starters={chatMode === "developer" ? DEV_STARTERS : STARTERS}
          apiKeyConfigured={apiKeyConfigured}
          onConfigureKey={() => setShowKeyDialog(true)}
          eventStatuses={eventStatuses}
          onAddEvent={handleAddEvent}
          onEditEvent={handleEditEvent}
          onCancelEvent={handleCancelEvent}
          conversations={conversations}
          activeConversationId={conversationId}
          onLoadConversation={loadConversation}
          onRefreshConversations={loadConversations}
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
          {dashTab === "today" && (
            <TodayDashboard
              value={draft}
              onChange={setDraft}
              onSubmit={(v) => {
                setView("chat");
                send(v);
              }}
              suggestions={STARTERS}
              onAcceptInsight={() => {
                setView("chat");
                send("Apply: auto-block 1:30–3:30 PM Mon–Thu for deep work");
              }}
              modelChoice={modelChoice}
              modelOptions={MODEL_OPTIONS}
              onModelChange={setModelChoice}
            />
          )}

          {dashTab === "calendar" && (
            <CalendarView
              today={today}
              addedEvents={savedCalendarEvents}
              focusDate={calendarFocusDate}
              onDeleteEvent={deleteSavedCalendarEvent}
            />
          )}

          {dashTab === "tasks" && <TasksView />}
          {dashTab === "docs" && (
            <DocsView
              onOpenChat={() => {
                setView("chat");
                setChatMode("developer");
              }}
            />
          )}
          {dashTab === "memory" && <MemoryView />}
          {dashTab === "workspaces" && (
            <WorkspacesView
              openFileId={selectedWorkspaceFileId}
              onFileOpened={() => setSelectedWorkspaceFileId(null)}
            />
          )}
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
                <p>
                  The RAG backend is configured in <code>backend/.env</code>.
                  Keep API keys out of the frontend.
                </p>
              </div>

              {apiKeyConfigured && (
                <button
                  className="key-close"
                  onClick={() => setShowKeyDialog(false)}
                  aria-label="Close"
                >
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
                onKeyDown={e => {
                  if (e.key === "Enter") saveApiKey();
                }}
                placeholder="Handled by backend/.env now"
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
                <button
                  className="key-secondary"
                  onClick={() => setShowKeyDialog(false)}
                >
                  Cancel
                </button>
              )}

              <button
                className="key-primary"
                onClick={saveApiKey}
                disabled={apiKeySaving || !apiKeyInput.trim()}
              >
                {apiKeySaving ? "Connecting..." : "Save and connect"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);