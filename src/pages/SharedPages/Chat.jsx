import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    ArrowLeft, Bell, BellOff, Check, CheckCheck, Crown, Download, FileText, Image as ImageIcon, Info, Loader2, LogOut,
    Forward, MessageSquarePlus, MessagesSquare, Paperclip, Pencil, Reply, RotateCcw, Search, Send, SmilePlus, UserMinus, UserPlus, Users, X,
} from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { toTitleCase } from "../../GlobalFunction/TextFormat";
import {
    CHAT_CONVERSATION_EVENT, CHAT_FILE_EXTENSIONS, CHAT_MAX_FILE_BYTES, CHAT_MESSAGE_EVENT, CHAT_REACTION_EMOJIS, CHAT_REACTION_EVENT, CHAT_READ_EVENT, CHAT_RESYNC_EVENT, reactToChatMessage, CHAT_FORWARD_MAX, forwardChatMessage,
    addChatGroupMembers, createChatGroup, fetchChatConversations, fetchChatMembers, fetchChatMessages, fetchChatPhotos,
    leaveChatGroup, markChatRead, openDirectConversation, removeChatGroupMember, renameChatGroup, searchChatUsers,
    sendChatAttachment, sendChatMessage, setChatGroupAdmin, setChatMute,
} from "../../states/SharedState/Action";

// Real-time chat: direct messages and groups, text and file attachments.
// New messages arrive over SignalR (CHAT_MESSAGE_EVENT). Production runs two API tasks without a shared SignalR
// backplane, so the page also re-syncs every 15 seconds while visible, on window focus and after a reconnect.

const MAX_BODY = 4000;
const RESYNC_MS = 15000;
const CONV_PAGE = 20;   // conversations per page in the list (more load when you scroll to the bottom)
const GROUP_MAX = 50;
const CHAT_UNREAD_REFRESH = "chat-unread-refresh"; // tells the sidebar badge to reload

const pick = (o, ...keys) => { for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null) return o[k]; return undefined; };
const msgId = (m) => pick(m, "messageId", "MessageId");
const convId = (c) => pick(c, "conversationId", "ConversationId");
const userIdOf = (u) => pick(u, "userId", "UserId");
const isGroup = (c) => pick(c, "conversationType", "ConversationType") === "GROUP";
const newClientId = () => (window.crypto?.randomUUID ? window.crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => { const r = (Math.random() * 16) | 0; return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16); }));

const initials = (name) => (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
const fileSize = (bytes) => (bytes == null ? "" : bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1048576).toFixed(1)} MB`);
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const listTime = (value) => {
    if (!value) return "";
    const d = new Date(value); const now = new Date();
    if (sameDay(d, now)) return d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
    const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
    if (sameDay(d, yesterday)) return "Yesterday";
    return d.toLocaleDateString("en-PH", { month: "short", day: "numeric", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
};
const messageTime = (value) => (value ? new Date(value).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) : "");
const dayLabel = (value) => {
    const d = new Date(value); const now = new Date();
    if (sameDay(d, now)) return "Today";
    const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
    if (sameDay(d, yesterday)) return "Yesterday";
    return d.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
};
// Same check as the API (type and 10 MB); the API also checks the file content
const fileProblem = (file) => {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!CHAT_FILE_EXTENSIONS.includes(ext)) return "This file type is not allowed. Allowed: JPG, PNG, GIF, WEBP, PDF, Word, Excel, PowerPoint, TXT and CSV.";
    if (file.size > CHAT_MAX_FILE_BYTES) return "The file must be 10 MB or smaller.";
    if (file.size === 0) return "The file is empty.";
    return null;
};

// Active status from the API (UserPresenceTable heartbeat): online = active in the last 5 minutes
const isOnline = (user) => Boolean(pick(user, "isOnline", "IsOnline"));
// "Active now", "Active 12m ago", "Active 3h ago" (within a day); null when unknown, logged out or older
const activeLabel = (user) => {
    if (!user) return null;
    if (isOnline(user)) return "Active now";
    const minutes = pick(user, "lastActiveMinutesAgo", "LastActiveMinutesAgo");
    if (minutes == null) return null;
    if (minutes < 60) return `Active ${minutes}m ago`;
    if (minutes < 24 * 60) return `Active ${Math.floor(minutes / 60)}h ago`;
    return null;
};

const Avatar = ({ user, photos, size = "w-10 h-10", text = "text-sm" }) => {
    const id = userIdOf(user);
    const name = toTitleCase(pick(user, "fullName", "FullName") || "");
    const photo = id != null ? photos[id] : null;
    const face = photo
        ? <img src={photo} alt={name} className={`${size} rounded-full object-cover flex-shrink-0 bg-gray-100`} />
        : <div className={`${size} ${text} rounded-full flex-shrink-0 bg-green-100 text-green-700 font-semibold flex items-center justify-center`}>{initials(name)}</div>;
    return (
        <span className={`relative inline-flex flex-shrink-0 ${size}`}>
            {face}
            {isOnline(user) && <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 ring-2 ring-white" title="Active now" />}
        </span>
    );
};
const GroupAvatar = ({ title, size = "w-10 h-10" }) => (
    <div className={`${size} rounded-full flex-shrink-0 bg-blue-100 text-blue-700 font-semibold flex items-center justify-center`} title={title}>
        <Users size={18} />
    </div>
);
const ConversationAvatar = ({ conversation, photos, size }) => (isGroup(conversation)
    ? <GroupAvatar title={pick(conversation, "title", "Title")} size={size} />
    : <Avatar user={pick(conversation, "otherUser", "OtherUser")} photos={photos} size={size} />);
const conversationName = (c) => (isGroup(c) ? pick(c, "title", "Title") || "Group" : toTitleCase(pick(pick(c, "otherUser", "OtherUser"), "fullName", "FullName")) || "Conversation");

const RoleBadge = ({ role }) => (role
    ? <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap">{role}</span>
    : null);

// Search all active users; pick one (direct) or several (group / add members)
const UserPicker = ({ photos, loadPhotos, multiple, selected, onToggle, onPick, busyId, excludeIds = [] }) => {
    const [term, setTerm] = useState("");
    const [state, setState] = useState({ users: [], loading: false, hasMore: false, page: 1, error: "" });
    useEffect(() => {
        const handle = setTimeout(async () => {
            setState((s) => ({ ...s, loading: true, error: "" }));
            const res = await searchChatUsers(term.trim(), 1, 20);
            if (!res.ok) { setState((s) => ({ ...s, loading: false, error: res.error || "Could not search users." })); return; }
            const users = res.data?.users || [];
            setState({ users, loading: false, hasMore: Boolean(res.data?.hasMore), page: 1, error: "" });
            loadPhotos(users);
        }, 300);
        return () => clearTimeout(handle);
    }, [term, loadPhotos]);
    const more = async () => {
        if (state.loading) return;
        setState((s) => ({ ...s, loading: true }));
        const res = await searchChatUsers(term.trim(), state.page + 1, 20);
        if (!res.ok) { setState((s) => ({ ...s, loading: false, error: res.error || "Could not search users." })); return; }
        setState((s) => ({ users: [...s.users, ...(res.data?.users || [])], loading: false, hasMore: Boolean(res.data?.hasMore), page: s.page + 1, error: "" }));
        loadPhotos(res.data?.users || []);
    };
    const visible = state.users.filter((u) => !excludeIds.includes(userIdOf(u)));
    return (
        <div className="space-y-2">
            <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input autoFocus value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by name, email or role (e.g. Cashier)"
                    className="w-full pl-9 pr-9 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" />
                {term && <button type="button" onClick={() => setTerm("")} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"><X size={14} /></button>}
            </div>
            {state.error && <p className="text-sm text-red-600">{state.error}</p>}
            <div className="max-h-[42vh] overflow-y-auto divide-y divide-gray-100 border border-gray-100 rounded-lg">
                {visible.map((u) => {
                    const id = userIdOf(u);
                    const checked = multiple && selected.some((s) => userIdOf(s) === id);
                    return (
                        <button key={id} type="button" disabled={busyId != null}
                            onClick={() => (multiple ? onToggle(u) : onPick(u))}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-gray-50 disabled:opacity-60 ${checked ? "bg-green-50" : ""}`}>
                            {multiple && <input type="checkbox" readOnly checked={checked} className="w-4 h-4 accent-green-600" />}
                            <Avatar user={u} photos={photos} size="w-9 h-9" text="text-xs" />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 truncate">{toTitleCase(pick(u, "fullName", "FullName"))}</p>
                                <p className="text-xs text-gray-500 truncate">{pick(u, "email", "Email")}</p>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                                <RoleBadge role={pick(u, "role", "Role")} />
                                {pick(u, "campusName", "CampusName") && <span className="text-[10px] text-gray-400">{pick(u, "campusName", "CampusName")}</span>}
                            </div>
                            {busyId === id && <Loader2 size={16} className="animate-spin text-green-600" />}
                        </button>
                    );
                })}
                {!state.loading && visible.length === 0 && !state.error && <p className="p-4 text-sm text-center text-gray-500">{term ? "No user found." : "No users to show."}</p>}
                {state.loading && <p className="p-3 text-sm text-center text-gray-500"><Loader2 size={14} className="inline animate-spin mr-1" />Searching...</p>}
            </div>
            {state.hasMore && !state.loading && <button type="button" onClick={more} className="w-full text-sm text-green-700 font-semibold hover:underline">Show more</button>}
        </div>
    );
};

// Short text of a message for a reply quote / the "Replying to" bar
const replySnippet = (r) => {
    if (!r) return "";
    if (pick(r, "deleted", "Deleted")) return "Message removed";
    const type = pick(r, "messageType", "MessageType");
    const body = pick(r, "body", "Body");
    if (type === "IMAGE") return body ? `Photo: ${body}` : "Photo";
    if (type === "FILE") return `File: ${pick(r, "attachmentName", "AttachmentName") || "file"}`;
    return body || "";
};

// The message a reply quotes; clicking it scrolls to that message when it is loaded
const ReplyQuote = ({ reply, mine, myId, onJump }) => {
    if (!reply) return null;
    const who = Number(pick(reply, "senderUserId", "SenderUserId")) === myId ? "You" : (toTitleCase(pick(reply, "senderName", "SenderName")) || "Member");
    return (
        <button type="button" onClick={() => onJump(pick(reply, "messageId", "MessageId"))}
            className={`block max-w-full text-left mb-0.5 px-3 py-1.5 rounded-xl border-l-4 text-xs ${mine ? "bg-green-50 border-green-500 text-gray-700" : "bg-gray-100 border-gray-400 text-gray-700"} hover:opacity-80`}>
            <span className="block font-semibold text-[11px] text-gray-600">{who}</span>
            <span className="block truncate max-w-[260px]">{replySnippet(reply)}</span>
        </button>
    );
};

// Reaction chips under a message: emoji and count; mine are highlighted; click toggles my reaction
const ReactionChips = ({ reactions, myId, onToggle }) => {
    if (!reactions?.length) return null;
    return (
        <div className="flex flex-wrap gap-1 mt-0.5">
            {reactions.map((r) => {
                const emoji = pick(r, "emoji", "Emoji");
                const ids = (pick(r, "userIds", "UserIds") || []).map(Number);
                const names = pick(r, "names", "Names") || [];
                const mineToo = ids.includes(myId);
                return (
                    <button key={emoji} type="button" onClick={() => onToggle(emoji)} title={names.map((n) => toTitleCase(n)).join(", ")}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs border ${mineToo ? "bg-green-50 border-green-400" : "bg-white border-gray-200"} hover:bg-gray-50`}>
                        <span>{emoji}</span><span className="text-gray-600">{pick(r, "count", "Count") || ids.length}</span>
                    </button>
                );
            })}
        </div>
    );
};

// One message: text, photo, file card, or a system line
const MessageBody = ({ m, mine }) => {
    const type = pick(m, "messageType", "MessageType") || (m.file ? (m.file.type.startsWith("image/") ? "IMAGE" : "FILE") : "TEXT");
    const body = pick(m, "body", "Body");
    const url = pick(m, "attachmentUrl", "AttachmentUrl");
    const name = pick(m, "attachmentName", "AttachmentName") || m.file?.name;
    const size = pick(m, "attachmentSize", "AttachmentSize") ?? m.file?.size;
    const bubble = mine ? "bg-green-600 text-white rounded-br-sm" : "bg-white text-gray-900 border border-gray-200 rounded-bl-sm";
    if (type === "IMAGE") {
        const src = url || m.previewUrl;
        return (
            <div className={`rounded-2xl overflow-hidden ${bubble} ${mine ? "" : "p-0"}`}>
                {src
                    ? <a href={url || undefined} target="_blank" rel="noopener noreferrer"><img src={src} alt={name || "Photo"} className="block max-h-64 max-w-full object-contain bg-black/5" /></a>
                    : <div className="flex items-center gap-2 px-3 py-2 text-sm"><ImageIcon size={16} /> {name || "Photo"}</div>}
                {body && <div className="px-3 py-2 text-sm whitespace-pre-wrap break-words">{body}</div>}
            </div>
        );
    }
    if (type === "FILE") {
        return (
            <div className={`rounded-2xl ${bubble}`}>
                <div className="flex items-center gap-3 px-3 py-2.5 min-w-[200px]">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${mine ? "bg-white/20" : "bg-gray-100 text-gray-600"}`}><FileText size={18} /></div>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate" title={name}>{name || "File"}</p>
                        <p className={`text-[11px] ${mine ? "text-green-100" : "text-gray-500"}`}>{fileSize(size)}</p>
                    </div>
                    {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer" title="Download"
                            className={`p-1.5 rounded-lg ${mine ? "hover:bg-white/20" : "hover:bg-gray-100 text-green-700"}`}><Download size={16} /></a>
                    )}
                </div>
                {body && <div className={`px-3 pb-2 text-sm whitespace-pre-wrap break-words ${mine ? "" : "text-gray-800"}`}>{body}</div>}
            </div>
        );
    }
    return (
        <div className={`px-3 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words ${bubble}`}>
            {body ?? <span className="italic opacity-70">Message removed</span>}
        </div>
    );
};

const Chat = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const me = useMemo(() => { try { return JSON.parse(localStorage.getItem("userData") || "null"); } catch { return null; } }, []);
    const myId = Number(me?.UserId ?? me?.userId ?? 0);

    const [conversations, setConversations] = useState([]);
    const [convLoading, setConvLoading] = useState(true);
    const [listError, setListError] = useState("");
    const [convHasMore, setConvHasMore] = useState(false);
    const [convMoreLoading, setConvMoreLoading] = useState(false);
    const [filter, setFilter] = useState("");
    const [activeId, setActiveId] = useState(() => Number(new URLSearchParams(location.search).get("c")) || null);
    const [messages, setMessages] = useState([]);
    const [hasMore, setHasMore] = useState(false);
    const [msgLoading, setMsgLoading] = useState(false);
    const [olderLoading, setOlderLoading] = useState(false);
    const [readStates, setReadStates] = useState([]);   // [{ userId, lastReadMessageId }] of the other members
    const [draft, setDraft] = useState("");
    const [attachment, setAttachment] = useState(null); // { file, previewUrl }
    const [replyTo, setReplyTo] = useState(null);       // the message being replied to
    const [pickerFor, setPickerFor] = useState(null);   // message id whose reaction picker is open
    const [forward, setForward] = useState(null);       // { message, term, conversations: [ids], users: [ChatUserDto], busy, error }
    const [highlightId, setHighlightId] = useState(null);
    const [dragOver, setDragOver] = useState(false);
    const [photos, setPhotos] = useState({});
    const [notice, setNotice] = useState("");
    const [newChat, setNewChat] = useState(null);        // { mode: "direct" | "group", title, selected, busyId, busy, error }
    const [info, setInfo] = useState(null);              // group info: { members, loading, error, adding, selected, rename, busy }

    const scrollRef = useRef(null);
    const fileInputRef = useRef(null);
    const nearBottomRef = useRef(true);
    const activeIdRef = useRef(activeId);
    const photosRef = useRef(photos);
    const conversationsRef = useRef(conversations);
    useEffect(() => { conversationsRef.current = conversations; }, [conversations]);
    useEffect(() => { activeIdRef.current = activeId; }, [activeId]);
    useEffect(() => { photosRef.current = photos; }, [photos]);
    useEffect(() => { document.title = "Chat"; }, []);

    const active = conversations.find((c) => convId(c) === activeId) || null;
    const activeIsGroup = active ? isGroup(active) : false;
    const otherUser = active && !activeIsGroup ? pick(active, "otherUser", "OtherUser") : null;
    const amAdmin = active ? pick(active, "myRole", "MyRole") === "OWNER" : false;

    const refreshSidebarBadge = () => window.dispatchEvent(new CustomEvent(CHAT_UNREAD_REFRESH));

    const loadPhotos = useCallback(async (users) => {
        const ids = [...new Set((users || [])
            .filter((u) => u && pick(u, "hasPhoto", "HasPhoto"))
            .map(userIdOf)
            .filter((id) => id != null && photosRef.current[id] === undefined))];
        if (ids.length === 0) return;
        const res = await fetchChatPhotos(ids.slice(0, 50));
        if (res.ok) setPhotos((p) => ({ ...p, ...Object.fromEntries(ids.map((id) => [id, res.data?.[id] ?? res.data?.[String(id)] ?? null])) }));
    }, []);

    // Refresh: reloads as many conversations as are already shown (at least one page), newest first
    const loadConversations = useCallback(async () => {
        const take = Math.max(CONV_PAGE, conversationsRef.current.length);
        const res = await fetchChatConversations(0, take);
        setConvLoading(false);
        if (!res.ok) { setListError(res.error || "Could not load your conversations."); return null; }
        setListError("");
        const list = res.data || [];
        setConversations(list);
        setConvHasMore(list.length >= take);
        loadPhotos(list.map((c) => pick(c, "otherUser", "OtherUser")).filter(Boolean));
        return list;
    }, [loadPhotos]);

    // Next page of older conversations
    const loadMoreConversations = useCallback(async () => {
        if (convMoreLoading || !convHasMore) return;
        setConvMoreLoading(true);
        const res = await fetchChatConversations(conversationsRef.current.length, CONV_PAGE);
        setConvMoreLoading(false);
        if (!res.ok) { setListError(res.error || "Could not load more conversations."); return; }
        const more = res.data || [];
        setConversations((list) => [...list, ...more.filter((c) => !list.some((x) => convId(x) === convId(c)))]);
        setConvHasMore(more.length >= CONV_PAGE);
        loadPhotos(more.map((c) => pick(c, "otherUser", "OtherUser")).filter(Boolean));
    }, [convMoreLoading, convHasMore, loadPhotos]);

    const markRead = useCallback(async (conversationId, lastMessageId) => {
        if (!conversationId) return;
        const res = await markChatRead(conversationId, lastMessageId);
        if (res.ok) {
            setConversations((list) => list.map((c) => (convId(c) === conversationId ? { ...c, unreadCount: 0 } : c)));
            refreshSidebarBadge();
        }
    }, []);

    const loadLatestMessages = useCallback(async (conversationId, { replace = false } = {}) => {
        if (!conversationId) return;
        if (replace) setMsgLoading(true);
        const res = await fetchChatMessages(conversationId, null, 30);
        if (activeIdRef.current !== conversationId) return;
        setMsgLoading(false);
        if (!res.ok) { if (replace) setNotice(res.error || "Could not load the messages."); return; }
        const page = res.data || {};
        const incoming = page.messages || [];
        setReadStates(page.readStates || []);
        loadPhotos(incoming.map((m) => ({ userId: pick(m, "senderUserId", "SenderUserId"), hasPhoto: true })));
        if (replace) {
            setHasMore(Boolean(page.hasMore));
            setMessages(incoming);
        } else setMessages((current) => {
            const byId = new Map(current.filter((m) => msgId(m) != null).map((m) => [msgId(m), m]));
            incoming.forEach((m) => byId.set(msgId(m), m));   // newer links replace expired ones
            const pending = current.filter((m) => msgId(m) == null && !incoming.some((x) => pick(x, "clientMessageId", "ClientMessageId") === m.clientMessageId));
            return [...[...byId.values()].sort((a, b) => msgId(a) - msgId(b)), ...pending];
        });
        const newest = incoming.length ? msgId(incoming[incoming.length - 1]) : null;
        if (newest != null) markRead(conversationId, newest);
    }, [markRead, loadPhotos]);

    useEffect(() => { loadConversations(); }, [loadConversations]);

    useEffect(() => {
        const fromUrl = Number(new URLSearchParams(location.search).get("c")) || null;
        if (fromUrl && fromUrl !== activeIdRef.current) setActiveId(fromUrl);
    }, [location.search]);
    useEffect(() => {
        setInfo(null);
        setAttachment(null);
        setReplyTo(null);
        setPickerFor(null);
        if (!activeId) { setMessages([]); return; }
        nearBottomRef.current = true;
        setMessages([]); setHasMore(false); setReadStates([]); setDraft("");
        loadLatestMessages(activeId, { replace: true });
    }, [activeId, loadLatestMessages]);

    useEffect(() => {
        const el = scrollRef.current;
        if (el && nearBottomRef.current) el.scrollTop = el.scrollHeight;
    }, [messages]);

    // Local photo previews (also shown while a photo uploads) are freed when the page closes
    const previewUrlsRef = useRef([]);
    useEffect(() => () => previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u)), []);
    const infoOpenRef = useRef(false);

    const loadMembers = useCallback(async (conversationId) => {
        setInfo((s) => (s ? { ...s, loading: true, error: "" } : s));
        const res = await fetchChatMembers(conversationId);
        setInfo((s) => (s ? { ...s, loading: false, members: res.ok ? res.data || [] : s.members, error: res.ok ? "" : res.error } : s));
        if (res.ok) loadPhotos((res.data || []).map((x) => x.user));
    }, [loadPhotos]);

    // ── Live updates ──
    useEffect(() => {
        const onMessage = (e) => {
            const m = e.detail || {};
            const cid = pick(m, "conversationId", "ConversationId");
            const fromMe = Number(pick(m, "senderUserId", "SenderUserId")) === myId;
            const isSystem = pick(m, "messageType", "MessageType") === "SYSTEM";
            const known = conversationsRef.current.some((c) => convId(c) === cid);
            setConversations((list) => {
                const found = list.find((c) => convId(c) === cid);
                if (!found) return list;
                const isOpen = activeIdRef.current === cid;
                const type = pick(m, "messageType", "MessageType");
                const preview = type === "IMAGE" ? `Photo${pick(m, "body", "Body") ? `: ${pick(m, "body", "Body")}` : ""}`
                    : type === "FILE" ? `File: ${pick(m, "attachmentName", "AttachmentName")}` : (pick(m, "body", "Body") || "");
                const unread = Number(pick(found, "unreadCount", "UnreadCount") || 0);
                const updated = {
                    ...found,
                    lastMessagePreview: preview.replace(/\s+/g, " ").slice(0, 200),
                    lastMessageAt: pick(m, "dateCreated", "DateCreated"),
                    lastMessageId: msgId(m),
                    lastMessageSenderId: pick(m, "senderUserId", "SenderUserId"),
                    unreadCount: fromMe || isOpen || isSystem ? unread : unread + 1,
                };
                return [updated, ...list.filter((c) => convId(c) !== cid)];
            });
            if (!known) loadConversations();
            if (activeIdRef.current === cid) {
                setMessages((current) => {
                    if (current.some((x) => msgId(x) === msgId(m))) return current;
                    const clientId = pick(m, "clientMessageId", "ClientMessageId");
                    const withoutPending = clientId ? current.filter((x) => x.clientMessageId !== clientId || msgId(x) != null) : current;
                    return [...withoutPending, m];
                });
                loadPhotos([{ userId: pick(m, "senderUserId", "SenderUserId"), hasPhoto: true }]);
                if (!fromMe && document.visibilityState === "visible") markRead(cid, msgId(m));
            }
            refreshSidebarBadge();
        };
        const onRead = (e) => {
            const r = e.detail || {};
            const cid = pick(r, "conversationId", "ConversationId");
            const reader = Number(pick(r, "userId", "UserId"));
            const last = pick(r, "lastReadMessageId", "LastReadMessageId");
            if (reader === myId) {
                setConversations((list) => list.map((c) => (convId(c) === cid ? { ...c, unreadCount: 0 } : c)));
            } else if (activeIdRef.current === cid) {
                setReadStates((states) => {
                    const others = states.filter((s) => Number(pick(s, "userId", "UserId")) !== reader);
                    const prev = states.find((s) => Number(pick(s, "userId", "UserId")) === reader);
                    const prevLast = pick(prev, "lastReadMessageId", "LastReadMessageId");
                    return [...others, { userId: reader, lastReadMessageId: prevLast != null && prevLast > last ? prevLast : last }];
                });
            }
        };
        const onConversation = async (e) => {
            const cid = pick(e.detail, "conversationId", "ConversationId");
            const list = await loadConversations();
            if (list && cid === activeIdRef.current) {
                if (!list.some((c) => convId(c) === cid)) {
                    setActiveId(null);
                    navigate("/chat", { replace: true });
                    setNotice("You are no longer a member of that group.");
                } else if (infoOpenRef.current) loadMembers(cid);
            }
        };
        const resync = () => {
            loadConversations();
            if (activeIdRef.current) loadLatestMessages(activeIdRef.current);
        };
        const onReaction = (e) => {
            const r = e.detail || {};
            if (pick(r, "conversationId", "ConversationId") !== activeIdRef.current) return;
            const mid = pick(r, "messageId", "MessageId");
            const reactions = pick(r, "reactions", "Reactions") || [];
            setMessages((current) => current.map((x) => (msgId(x) === mid ? { ...x, reactions, Reactions: undefined } : x)));
        };
        window.addEventListener(CHAT_REACTION_EVENT, onReaction);
        window.addEventListener(CHAT_MESSAGE_EVENT, onMessage);
        window.addEventListener(CHAT_READ_EVENT, onRead);
        window.addEventListener(CHAT_CONVERSATION_EVENT, onConversation);
        window.addEventListener(CHAT_RESYNC_EVENT, resync);
        window.addEventListener("focus", resync);
        const timer = setInterval(() => { if (document.visibilityState === "visible") resync(); }, RESYNC_MS);
        return () => {
            window.removeEventListener(CHAT_REACTION_EVENT, onReaction);
            window.removeEventListener(CHAT_MESSAGE_EVENT, onMessage);
            window.removeEventListener(CHAT_READ_EVENT, onRead);
            window.removeEventListener(CHAT_CONVERSATION_EVENT, onConversation);
            window.removeEventListener(CHAT_RESYNC_EVENT, resync);
            window.removeEventListener("focus", resync);
            clearInterval(timer);
        };
    }, [myId, loadConversations, loadLatestMessages, markRead, loadPhotos, loadMembers, navigate]);

    // ── Older messages when scrolled to the top ──
    const handleScroll = async (e) => {
        const el = e.currentTarget;
        nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        if (el.scrollTop > 60 || !hasMore || olderLoading || !activeId) return;
        const oldest = messages.find((m) => msgId(m) != null);
        if (!oldest) return;
        setOlderLoading(true);
        const before = el.scrollHeight;
        const res = await fetchChatMessages(activeId, msgId(oldest), 30);
        setOlderLoading(false);
        if (!res.ok || activeIdRef.current !== activeId) return;
        const older = res.data?.messages || [];
        setHasMore(Boolean(res.data?.hasMore));
        setMessages((current) => [...older.filter((m) => !current.some((x) => msgId(x) === msgId(m))), ...current]);
        requestAnimationFrame(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight - before; });
    };

    // ── Send (text, or a file with an optional caption) ──
    const bumpConversation = (conversationId, saved, preview) => setConversations((list) => {
        const found = list.find((c) => convId(c) === conversationId);
        if (!found) return list;
        return [{ ...found, lastMessagePreview: preview.replace(/\s+/g, " ").slice(0, 200), lastMessageAt: pick(saved, "dateCreated", "DateCreated"), lastMessageId: msgId(saved), lastMessageSenderId: myId },
            ...list.filter((c) => convId(c) !== conversationId)];
    });
const send = async ({ text, file, previewUrl, clientMessageId, reply }) => {
        const body = (text || "").trim();
        if (!activeId || (!body && !file)) return;
        if (body.length > MAX_BODY) { setNotice(`A message can have at most ${MAX_BODY} characters.`); return; }
        const cid = clientMessageId || newClientId();
        const conversationId = activeId;
        nearBottomRef.current = true;
        setMessages((current) => [
            ...current.filter((m) => m.clientMessageId !== cid || msgId(m) != null),
            { clientMessageId: cid, conversationId, senderUserId: myId, body, file, previewUrl, dateCreated: new Date().toISOString(), pending: true, replyTo: reply || null },
        ]);
        const replyId = reply ? pick(reply, "messageId", "MessageId") : null;
        const res = file ? await sendChatAttachment(conversationId, file, body, cid, replyId) : await sendChatMessage(conversationId, body, cid, replyId);
        setMessages((current) => {
            if (!res.ok) return current.map((m) => (m.clientMessageId === cid && msgId(m) == null ? { ...m, pending: false, failed: res.error || "Not sent" } : m));
            const saved = res.data;
            if (current.some((m) => msgId(m) === msgId(saved))) return current.filter((m) => !(m.clientMessageId === cid && msgId(m) == null));
            return current.map((m) => (m.clientMessageId === cid && msgId(m) == null ? saved : m));
        });
        if (res.ok) bumpConversation(conversationId, res.data, file ? (file.type.startsWith("image/") ? "Photo" : `File: ${file.name}`) : body);
    };
    const handleSend = () => {
        if (!draft.trim() && !attachment) return;
        const payload = { text: draft, file: attachment?.file, previewUrl: attachment?.previewUrl, reply: replyTo };
        setDraft("");
        setAttachment(null);
        setReplyTo(null);
        send(payload);
    };
    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); handleSend(); }
    };
    // ── Reply and reactions ──
    const startReply = (m) => {
        const id = msgId(m);
        if (id == null) return;
        setReplyTo({
            messageId: id, senderUserId: pick(m, "senderUserId", "SenderUserId"), senderName: pick(m, "senderName", "SenderName"),
            messageType: pick(m, "messageType", "MessageType"), body: pick(m, "body", "Body"), attachmentName: pick(m, "attachmentName", "AttachmentName"),
        });
        setPickerFor(null);
    };
    const jumpTo = (id) => {
        const el = id != null ? document.getElementById(`msg-${id}`) : null;
        if (!el) { setNotice("That message is further up. Scroll up to load older messages."); return; }
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightId(id);
        setTimeout(() => setHighlightId((h) => (h === id ? null : h)), 1500);
    };
    const toggleReaction = async (m, emoji) => {
        const id = msgId(m);
        setPickerFor(null);
        if (id == null) return;
        const res = await reactToChatMessage(id, emoji);
        if (!res.ok) { setNotice(res.error || "Could not save the reaction."); return; }
        const reactions = pick(res.data, "reactions", "Reactions") || [];
        setMessages((current) => current.map((x) => (msgId(x) === id ? { ...x, reactions, Reactions: undefined } : x)));
    };
    // ── Forward ──
    const startForward = (m) => {
        if (msgId(m) == null) return;
        setPickerFor(null);
        setForward({ message: m, term: "", conversations: [], users: [], busy: false, error: "" });
    };
    const forwardCount = forward ? forward.conversations.length + forward.users.length : 0;
    const toggleForwardConversation = (id) => setForward((s) => {
        const has = s.conversations.includes(id);
        if (!has && s.conversations.length + s.users.length >= CHAT_FORWARD_MAX) return { ...s, error: `You can forward to at most ${CHAT_FORWARD_MAX} chats at a time.` };
        return { ...s, error: "", conversations: has ? s.conversations.filter((x) => x !== id) : [...s.conversations, id] };
    });
    const toggleForwardUser = (user) => setForward((s) => {
        const id = userIdOf(user);
        const has = s.users.some((u) => userIdOf(u) === id);
        if (!has && s.conversations.length + s.users.length >= CHAT_FORWARD_MAX) return { ...s, error: `You can forward to at most ${CHAT_FORWARD_MAX} chats at a time.` };
        return { ...s, error: "", users: has ? s.users.filter((u) => userIdOf(u) !== id) : [...s.users, user] };
    });
    const sendForward = async () => {
        if (!forward || forward.busy) return;
        if (forwardCount === 0) { setForward((s) => ({ ...s, error: "Choose at least one chat or person." })); return; }
        setForward((s) => ({ ...s, busy: true, error: "" }));
        const res = await forwardChatMessage(msgId(forward.message), forward.conversations, forward.users.map(userIdOf));
        if (!res.ok) { setForward((s) => ({ ...s, busy: false, error: res.error || "Could not forward the message." })); return; }
        const sent = pick(res.data, "conversations", "Conversations") || [];
        const failed = pick(res.data, "failed", "Failed") || [];
        setForward(null);
        loadConversations();
        if (sent.some((c) => convId(c) === activeIdRef.current)) loadLatestMessages(activeIdRef.current);
        const names = sent.map(conversationName);
        const lines = [];
        if (names.length) lines.push(`Forwarded to ${names.join(", ")}.`);
        if (failed.length) lines.push(`Not sent to ${failed.length} chat(s): ${[...new Set(failed.map((f) => pick(f, "error", "Error")))].join(" ")}`);
        setNotice(lines.join(" ") || "Nothing was forwarded.");
    };

    const chooseFile = (file) => {
        if (!file) return;
        const problem = fileProblem(file);
        if (problem) { setNotice(problem); return; }
        const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
        if (previewUrl) previewUrlsRef.current.push(previewUrl);
        setAttachment({ file, previewUrl });
    };

    // ── New chat / new group ──
    const startDirect = async (user) => {
        const targetId = userIdOf(user);
        setNewChat((s) => ({ ...s, busyId: targetId, error: "" }));
        const res = await openDirectConversation(targetId);
        if (!res.ok) { setNewChat((s) => ({ ...s, busyId: null, error: res.error || "Could not open the conversation." })); return; }
        setConversations((list) => [res.data, ...list.filter((c) => convId(c) !== convId(res.data))]);
        setNewChat(null);
        selectConversation(convId(res.data));
    };
    const toggleSelected = (user) => setNewChat((s) => {
        const id = userIdOf(user);
        const has = s.selected.some((u) => userIdOf(u) === id);
        if (!has && s.selected.length >= GROUP_MAX - 1) return { ...s, error: `A group can have at most ${GROUP_MAX} members.` };
        return { ...s, error: "", selected: has ? s.selected.filter((u) => userIdOf(u) !== id) : [...s.selected, user] };
    });
    const createGroup = async () => {
        if (!newChat || newChat.busy) return;
        const title = newChat.title.trim();
        if (!title) { setNewChat((s) => ({ ...s, error: "Give the group a name." })); return; }
        if (newChat.selected.length < 2) { setNewChat((s) => ({ ...s, error: "Add at least 2 other people." })); return; }
        setNewChat((s) => ({ ...s, busy: true, error: "" }));
        const res = await createChatGroup(title, newChat.selected.map(userIdOf));
        if (!res.ok) { setNewChat((s) => ({ ...s, busy: false, error: res.error || "Could not create the group." })); return; }
        setConversations((list) => [res.data, ...list.filter((c) => convId(c) !== convId(res.data))]);
        setNewChat(null);
        selectConversation(convId(res.data));
    };

    const selectConversation = (id) => { setActiveId(id); navigate(`/chat?c=${id}`, { replace: true }); };
    const closeConversation = () => { setActiveId(null); navigate("/chat", { replace: true }); };

    // ── Group info / mute ──
    const openInfo = () => { setInfo({ members: [], loading: true, error: "", adding: false, selected: [], rename: null, busy: false }); loadMembers(activeId); };
    const runInfo = async (fn, after) => {
        setInfo((s) => ({ ...s, busy: true, error: "" }));
        const res = await fn();
        setInfo((s) => (s ? { ...s, busy: false, error: res.ok ? "" : res.error || "Something went wrong." } : s));
        if (res.ok && after) after(res.data);
        return res;
    };
    const toggleMute = async () => {
        if (!active) return;
        const muted = !pick(active, "isMuted", "IsMuted");
        const res = await setChatMute(activeId, muted);
        if (res.ok) { setConversations((list) => list.map((c) => (convId(c) === activeId ? { ...c, isMuted: muted } : c))); refreshSidebarBadge(); }
        else setNotice(res.error || "Could not change the notification setting.");
    };
    const leave = async () => {
        if (!window.confirm(`Leave "${conversationName(active)}"? You will stop getting its messages.`)) return;
        const res = await runInfo(() => leaveChatGroup(activeId));
        if (res.ok) { setInfo(null); closeConversation(); loadConversations(); }
    };

    const visibleConversations = conversations.filter((c) => {
        const term = filter.trim().toLowerCase();
        if (!term) return true;
        const u = pick(c, "otherUser", "OtherUser") || {};
        return [conversationName(c), pick(u, "role", "Role"), pick(u, "email", "Email"), pick(c, "lastMessagePreview", "LastMessagePreview")]
            .some((v) => (v || "").toLowerCase().includes(term));
    });

    // "Seen" (direct) / "Seen by N" (group) under my newest message that others have read
    const seen = useMemo(() => {
        const mine = messages.filter((m) => msgId(m) != null && Number(pick(m, "senderUserId", "SenderUserId")) === myId && pick(m, "messageType", "MessageType") !== "SYSTEM");
        if (!mine.length) return null;
        const last = mine[mine.length - 1];
        const readers = readStates.filter((s) => (pick(s, "lastReadMessageId", "LastReadMessageId") ?? 0) >= msgId(last)).length;
        return readers ? { messageId: msgId(last), readers } : null;
    }, [messages, readStates, myId]);

    const memberIds = (info?.members || []).map((x) => userIdOf(x.user));
    useEffect(() => { infoOpenRef.current = Boolean(info); }, [info]);

    return (
        <div className="flex flex-col flex-1 h-screen bg-gray-50 px-4 sm:px-6 py-4 overflow-hidden">
            <div className="mb-3"><Breadcrumb items={[{ label: "Chat", href: "/chat" }]} /></div>

            <div className="flex flex-1 min-h-0 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                {/* ── Left panel: conversations ── */}
                <aside className={`${activeId ? "hidden md:flex" : "flex"} w-full md:w-80 lg:w-96 flex-col border-r border-gray-200 min-h-0`}>
                    <div className="p-4 border-b border-gray-100 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-lg font-bold text-green-600 flex items-center gap-2"><MessagesSquare size={20} /> Chat</h2>
                            <div className="flex items-center gap-1.5">
                                <button type="button" onClick={() => setNewChat({ mode: "direct", title: "", selected: [], busyId: null, busy: false, error: "" })}
                                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700">
                                    <MessageSquarePlus size={15} /> New Chat
                                </button>
                                <button type="button" onClick={() => setNewChat({ mode: "group", title: "", selected: [], busyId: null, busy: false, error: "" })}
                                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700">
                                    <Users size={15} /> New Group
                                </button>
                            </div>
                        </div>
                        <div className="relative">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search conversations"
                                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto"
                        onScroll={(e) => { const el = e.currentTarget; if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) loadMoreConversations(); }}>
                        {convLoading && <p className="p-4 text-sm text-gray-500 flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading conversations...</p>}
                        {listError && <p className="p-4 text-sm text-red-600">{listError}</p>}
                        {!convLoading && !listError && visibleConversations.length === 0 && (
                            <div className="p-6 text-center text-sm text-gray-500 space-y-3">
                                <p>{filter ? "No conversation matches your search." : "No conversations yet."}</p>
                                <button type="button" onClick={() => setNewChat({ mode: "direct", title: "", selected: [], busyId: null, busy: false, error: "" })} className="text-green-700 font-semibold hover:underline">
                                    Start a new conversation
                                </button>
                            </div>
                        )}
                        {visibleConversations.map((c) => {
                            const id = convId(c);
                            const group = isGroup(c);
                            const u = pick(c, "otherUser", "OtherUser") || {};
                            const unread = Number(pick(c, "unreadCount", "UnreadCount") || 0);
                            const muted = Boolean(pick(c, "isMuted", "IsMuted"));
                            const fromMe = Number(pick(c, "lastMessageSenderId", "LastMessageSenderId")) === myId;
                            const preview = pick(c, "lastMessagePreview", "LastMessagePreview");
                            return (
                                <button key={id} type="button" onClick={() => selectConversation(id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-gray-50 hover:bg-gray-50 transition ${activeId === id ? "bg-green-50" : ""}`}>
                                    <ConversationAvatar conversation={c} photos={photos} />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className={`truncate text-sm flex items-center gap-1 ${unread ? "font-bold text-gray-900" : "font-semibold text-gray-800"}`}>
                                                {conversationName(c)}
                                                {muted && <BellOff size={12} className="text-gray-400 flex-shrink-0" />}
                                            </span>
                                            <span className={`text-[11px] whitespace-nowrap ${unread && !muted ? "text-green-700 font-semibold" : "text-gray-400"}`}>
                                                {listTime(pick(c, "lastMessageAt", "LastMessageAt") || pick(c, "dateCreated", "DateCreated"))}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            {group
                                                ? <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold uppercase whitespace-nowrap">{pick(c, "memberCount", "MemberCount")} members</span>
                                                : <RoleBadge role={pick(u, "role", "Role")} />}
                                            <span className={`truncate text-xs flex-1 ${unread ? "text-gray-900 font-medium" : "text-gray-500"}`}>
                                                {preview ? `${fromMe ? "You: " : ""}${preview}` : "No messages yet"}
                                            </span>
                                            {unread > 0 && (
                                                <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-white text-[11px] font-bold flex items-center justify-center ${muted ? "bg-gray-400" : "bg-green-600"}`}>
                                                    {unread > 99 ? "99+" : unread}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                        {convHasMore && !convLoading && !listError && (
                            <button type="button" onClick={loadMoreConversations} disabled={convMoreLoading}
                                className="w-full py-3 text-sm text-green-700 font-semibold hover:underline flex items-center justify-center gap-2 disabled:opacity-60">
                                {convMoreLoading ? <><Loader2 size={14} className="animate-spin" /> Loading...</> : "Show more conversations"}
                            </button>
                        )}
                    </div>
                </aside>

                {/* ── Right panel: the open conversation ── */}
                <section
                    className={`${activeId ? "flex" : "hidden md:flex"} flex-1 flex-col min-w-0 min-h-0 relative`}
                    onDragOver={(e) => { if (activeId && e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); setDragOver(true); } }}
                    onDragLeave={(e) => { if (e.currentTarget === e.target) setDragOver(false); }}
                    onDrop={(e) => { if (!activeId) return; e.preventDefault(); setDragOver(false); chooseFile(e.dataTransfer.files?.[0]); }}
                >
                    {dragOver && (
                        <div className="absolute inset-0 z-10 bg-green-50/90 border-2 border-dashed border-green-500 rounded-r-2xl flex items-center justify-center pointer-events-none">
                            <p className="text-green-700 font-semibold flex items-center gap-2"><Paperclip size={18} /> Drop the file to attach it</p>
                        </div>
                    )}
                    {!activeId ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 p-8 space-y-3">
                            <MessagesSquare size={48} className="text-green-200" />
                            <p className="text-sm">Select a conversation, or start a new chat or group with anyone in the school.</p>
                        </div>
                    ) : (
                        <>
                            <header className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
                                <button type="button" onClick={closeConversation} className="md:hidden p-1 -ml-1 rounded hover:bg-gray-100" title="Back"><ArrowLeft size={20} /></button>
                                {active ? <ConversationAvatar conversation={active} photos={photos} /> : <div className="w-10 h-10 rounded-full bg-gray-100" />}
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-gray-900 truncate">{active ? conversationName(active) : "Conversation"}</p>
                                    <div className="flex items-center gap-2 text-xs text-gray-500">
                                        {activeIsGroup
                                            ? <span>{pick(active, "memberCount", "MemberCount")} members{amAdmin ? " · You are an admin" : ""}</span>
                                            : <>
                                                <RoleBadge role={pick(otherUser, "role", "Role")} />
                                                {pick(otherUser, "campusName", "CampusName") && <span className="truncate">{pick(otherUser, "campusName", "CampusName")}</span>}
                                                {activeLabel(otherUser) && (
                                                    <span className={`flex items-center gap-1 whitespace-nowrap ${isOnline(otherUser) ? "text-green-600 font-semibold" : "text-gray-400"}`}>
                                                        {isOnline(otherUser) && <span className="w-2 h-2 rounded-full bg-green-500" />}
                                                        {activeLabel(otherUser)}
                                                    </span>
                                                )}
                                            </>}
                                    </div>
                                </div>
                                {active && (
                                    <button type="button" onClick={toggleMute} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100"
                                        title={pick(active, "isMuted", "IsMuted") ? "Turn notifications on" : "Mute notifications"}>
                                        {pick(active, "isMuted", "IsMuted") ? <BellOff size={18} /> : <Bell size={18} />}
                                    </button>
                                )}
                                {activeIsGroup && (
                                    <button type="button" onClick={openInfo} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100" title="Group info"><Info size={18} /></button>
                                )}
                            </header>

                            <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 space-y-1">
                                {olderLoading && <p className="text-center text-xs text-gray-400 py-2"><Loader2 size={14} className="inline animate-spin mr-1" />Loading older messages...</p>}
                                {!hasMore && !msgLoading && messages.length > 0 && <p className="text-center text-xs text-gray-400 py-2">Start of the conversation</p>}
                                {msgLoading && <p className="text-center text-sm text-gray-500 py-6"><Loader2 size={16} className="inline animate-spin mr-1" />Loading messages...</p>}
                                {!msgLoading && messages.length === 0 && (
                                    <p className="text-center text-sm text-gray-500 py-10">No messages yet. Say hello!</p>
                                )}
                                {messages.map((m, i) => {
                                    const senderId = Number(pick(m, "senderUserId", "SenderUserId"));
                                    const mine = senderId === myId;
                                    const created = pick(m, "dateCreated", "DateCreated");
                                    const prev = messages[i - 1];
                                    const newDay = !prev || !sameDay(new Date(pick(prev, "dateCreated", "DateCreated")), new Date(created));
                                    const id = msgId(m);
                                    const system = pick(m, "messageType", "MessageType") === "SYSTEM";
                                    const prevSender = prev && pick(prev, "messageType", "MessageType") !== "SYSTEM" ? Number(pick(prev, "senderUserId", "SenderUserId")) : null;
                                    const showSender = activeIsGroup && !mine && !system && (newDay || prevSender !== senderId);
                                    return (
                                        <Fragment key={id ?? m.clientMessageId}>
                                            {newDay && (
                                                <div className="flex justify-center py-2">
                                                    <span className="px-3 py-0.5 rounded-full bg-white border border-gray-200 text-[11px] text-gray-500">{dayLabel(created)}</span>
                                                </div>
                                            )}
                                            {system ? (
                                                <p className="text-center text-[11px] text-gray-500 italic py-1">{pick(m, "body", "Body")}</p>
                                            ) : (
                                                <div id={id != null ? `msg-${id}` : undefined} className={`group/msg flex gap-2 ${mine ? "justify-end" : "justify-start"} ${showSender ? "mt-2" : ""} ${highlightId === id ? "bg-yellow-50 rounded-xl" : ""} transition-colors`}>
                                                    {activeIsGroup && !mine && (
                                                        <div className="w-7 flex-shrink-0">{showSender && <Avatar user={{ userId: senderId, fullName: pick(m, "senderName", "SenderName") }} photos={photos} size="w-7 h-7" text="text-[10px]" />}</div>
                                                    )}
                                                    <div className={`max-w-[80%] sm:max-w-[70%] flex flex-col ${mine ? "items-end" : "items-start"}`}>
                                                        {showSender && <span className="text-[11px] font-semibold text-gray-600 px-1 mb-0.5">{toTitleCase(pick(m, "senderName", "SenderName")) || "Member"}</span>}
                                                        <ReplyQuote reply={pick(m, "replyTo", "ReplyTo")} mine={mine} myId={myId} onJump={jumpTo} />
                                                        {pick(m, "isForwarded", "IsForwarded") && (
                                                            <span className="flex items-center gap-1 px-1 mb-0.5 text-[11px] italic text-gray-500"><Forward size={11} /> Forwarded</span>
                                                        )}
                                                        <div className={`relative ${m.pending ? "opacity-70" : ""} ${m.failed ? "ring-2 ring-red-400 rounded-2xl" : ""}`}>
                                                            <MessageBody m={m} mine={mine} />
                                                            {id != null && !m.pending && (
                                                                // Padding (not margin) next to the bubble so the pointer never leaves the hover area on the way to a button
                                                                <div className={`absolute top-1/2 -translate-y-1/2 z-10 ${mine ? "right-full pr-1.5" : "left-full pl-1.5"} ${pickerFor === id ? "flex" : "flex opacity-0 pointer-events-none group-hover/msg:opacity-100 group-hover/msg:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto"} items-center gap-0.5`}>
                                                                    <button type="button" title="React" onClick={() => setPickerFor(pickerFor === id ? null : id)}
                                                                        className="p-1 rounded-full bg-white border border-gray-200 text-gray-500 hover:text-green-700 shadow-sm"><SmilePlus size={14} /></button>
                                                                    <button type="button" title="Reply" onClick={() => startReply(m)}
                                                                        className="p-1 rounded-full bg-white border border-gray-200 text-gray-500 hover:text-green-700 shadow-sm"><Reply size={14} /></button>
                                                                    <button type="button" title="Forward" onClick={() => startForward(m)}
                                                                        className="p-1 rounded-full bg-white border border-gray-200 text-gray-500 hover:text-green-700 shadow-sm"><Forward size={14} /></button>
                                                                </div>
                                                            )}
                                                            {pickerFor === id && (
                                                                <div className={`absolute bottom-full mb-1 ${mine ? "right-0" : "left-0"} z-20 flex items-center gap-1 px-2 py-1 rounded-full bg-white border border-gray-200 shadow-lg`}>
                                                                    {CHAT_REACTION_EMOJIS.map((emoji) => (
                                                                        <button key={emoji} type="button" onClick={() => toggleReaction(m, emoji)}
                                                                            className="text-lg leading-none px-0.5 hover:scale-125 transition-transform">{emoji}</button>
                                                                    ))}
                                                                    <button type="button" title="Close" onClick={() => setPickerFor(null)} className="ml-1 text-gray-400 hover:text-gray-600"><X size={12} /></button>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <ReactionChips reactions={pick(m, "reactions", "Reactions")} myId={myId} onToggle={(emoji) => toggleReaction(m, emoji)} />
                                                        <div className="flex items-center gap-1 mt-0.5 px-1 text-[10px] text-gray-400">
                                                            <span>{messageTime(created)}</span>
                                                            {mine && m.pending && <span className="flex items-center gap-0.5"><Loader2 size={10} className="animate-spin" /> {m.file ? "Uploading" : "Sending"}</span>}
                                                            {mine && !m.pending && !m.failed && id != null && (seen?.messageId === id
                                                                ? <span className="flex items-center gap-0.5 text-green-600"><CheckCheck size={12} /> {activeIsGroup ? `Seen by ${seen.readers}` : "Seen"}</span>
                                                                : <Check size={12} />)}
                                                            {mine && m.failed && (
                                                                <button type="button" title={m.failed}
                                                                    onClick={() => send({ text: pick(m, "body", "Body") || "", file: m.file, previewUrl: m.previewUrl, clientMessageId: m.clientMessageId, reply: m.replyTo })}
                                                                    className="flex items-center gap-0.5 text-red-600 font-semibold hover:underline">
                                                                    <RotateCcw size={10} /> Not sent. Tap to retry
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </Fragment>
                                    );
                                })}
                            </div>

                            <div className="border-t border-gray-200 p-3 space-y-2">
                                {replyTo && (
                                    <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-green-50 border border-green-200">
                                        <Reply size={16} className="text-green-700 flex-shrink-0" />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-semibold text-green-800">
                                                Replying to {Number(replyTo.senderUserId) === myId ? "yourself" : (toTitleCase(replyTo.senderName) || "Member")}
                                            </p>
                                            <p className="text-xs text-gray-600 truncate">{replySnippet(replyTo)}</p>
                                        </div>
                                        <button type="button" onClick={() => setReplyTo(null)} className="p-1 rounded text-gray-400 hover:text-red-600" title="Cancel reply"><X size={16} /></button>
                                    </div>
                                )}
                                {attachment && (
                                    <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-gray-50 border border-gray-200">
                                        {attachment.previewUrl
                                            ? <img src={attachment.previewUrl} alt="" className="w-12 h-12 rounded-lg object-cover" />
                                            : <div className="w-12 h-12 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-500"><FileText size={20} /></div>}
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-gray-800 truncate">{attachment.file.name}</p>
                                            <p className="text-[11px] text-gray-500">{fileSize(attachment.file.size)} · add a caption below (optional)</p>
                                        </div>
                                        <button type="button" onClick={() => setAttachment(null)} className="p-1 rounded text-gray-400 hover:text-red-600" title="Remove"><X size={16} /></button>
                                    </div>
                                )}
                                <div className="flex items-end gap-2">
                                    <button type="button" onClick={() => fileInputRef.current?.click()} title="Attach a file (10 MB max)"
                                        className="h-[42px] w-[42px] flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 hover:text-green-700">
                                        <Paperclip size={18} />
                                    </button>
                                    <input ref={fileInputRef} type="file" className="hidden"
                                        accept={CHAT_FILE_EXTENSIONS.map((x) => `.${x}`).join(",")}
                                        onChange={(e) => { chooseFile(e.target.files?.[0]); e.target.value = ""; }} />
                                    <textarea
                                        value={draft}
                                        onChange={(e) => setDraft(e.target.value.slice(0, MAX_BODY))}
                                        onKeyDown={handleKeyDown}
                                        onPaste={(e) => { const f = [...(e.clipboardData?.files || [])][0]; if (f) { e.preventDefault(); chooseFile(f); } }}
                                        rows={1}
                                        placeholder={attachment ? "Add a caption (optional). Enter to send" : "Type a message. Enter to send, Shift+Enter for a new line"}
                                        className="flex-1 resize-none max-h-40 min-h-[42px] px-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        style={{ height: `${Math.min(160, 42 + (draft.split("\n").length - 1) * 20)}px` }}
                                    />
                                    <button type="button" onClick={handleSend} disabled={!draft.trim() && !attachment}
                                        className="h-[42px] w-[42px] flex items-center justify-center rounded-xl bg-green-600 text-white hover:bg-green-700 disabled:opacity-40" title="Send">
                                        <Send size={18} />
                                    </button>
                                </div>
                                {draft.length > MAX_BODY - 200 && <p className="text-[11px] text-gray-400 text-right">{draft.length} / {MAX_BODY}</p>}
                            </div>
                        </>
                    )}
                </section>
            </div>

            {/* ── New chat / New group ── */}
            {newChat && (
                <ModalComponent
                    isOpen
                    onClose={() => { if (!newChat.busy) setNewChat(null); }}
                    size="w-full max-w-lg"
                    title={newChat.mode === "group" ? "New Group" : "New Chat"}
                    body={
                        <div className="text-left space-y-3">
                            {newChat.mode === "group" && (
                                <>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-600 mb-1">Group name *</label>
                                        <input value={newChat.title} maxLength={100} onChange={(e) => setNewChat((s) => ({ ...s, title: e.target.value }))}
                                            placeholder="e.g. Grade 7 Advisers"
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" />
                                    </div>
                                    <p className="text-xs text-gray-500">Members: {newChat.selected.length} selected (at least 2, up to {GROUP_MAX - 1}). You will be the group admin.</p>
                                    {newChat.selected.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {newChat.selected.map((u) => (
                                                <span key={userIdOf(u)} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-green-100 text-green-800 text-xs font-medium">
                                                    {toTitleCase(pick(u, "fullName", "FullName"))}
                                                    <button type="button" onClick={() => toggleSelected(u)} className="p-0.5 rounded-full hover:bg-green-200"><X size={12} /></button>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                            {newChat.error && <p className="text-sm text-red-600">{newChat.error}</p>}
                            <UserPicker photos={photos} loadPhotos={loadPhotos} multiple={newChat.mode === "group"} selected={newChat.selected}
                                onToggle={toggleSelected} onPick={startDirect} busyId={newChat.busyId} />
                        </div>
                    }
                    buttons={newChat.mode === "group"
                        ? [
                            { label: newChat.busy ? "Creating..." : "Create Group", type: "green", onClick: createGroup, closeOnClick: false, disabled: newChat.busy },
                            { label: "Cancel", type: "red", onClick: () => setNewChat(null), disabled: newChat.busy },
                        ]
                        : [{ label: "Close", type: "red", onClick: () => setNewChat(null) }]}
                />
            )}

            {/* ── Group info: members, rename, add / remove, admins, leave ── */}
            {info && active && (
                <ModalComponent
                    isOpen
                    onClose={() => { if (!info.busy) setInfo(null); }}
                    size="w-full max-w-lg"
                    title="Group Info"
                    body={
                        <div className="text-left space-y-4">
                            <div className="flex items-center gap-3">
                                <GroupAvatar title={conversationName(active)} size="w-12 h-12" />
                                {info.rename != null ? (
                                    <div className="flex-1 flex items-center gap-2">
                                        <input value={info.rename} maxLength={100} autoFocus onChange={(e) => setInfo((s) => ({ ...s, rename: e.target.value }))}
                                            className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" />
                                        <button type="button" disabled={info.busy || !info.rename.trim()}
                                            onClick={() => runInfo(() => renameChatGroup(activeId, info.rename), (conv) => {
                                                setConversations((list) => list.map((c) => (convId(c) === activeId ? { ...c, ...conv } : c)));
                                                setInfo((s) => ({ ...s, rename: null }));
                                            })}
                                            className="px-3 py-2 text-sm font-semibold rounded-lg bg-green-600 text-white disabled:opacity-50">Save</button>
                                        <button type="button" onClick={() => setInfo((s) => ({ ...s, rename: null }))} className="p-2 text-gray-400 hover:text-gray-600"><X size={16} /></button>
                                    </div>
                                ) : (
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-gray-900 truncate flex items-center gap-2">
                                            {conversationName(active)}
                                            {amAdmin && <button type="button" onClick={() => setInfo((s) => ({ ...s, rename: conversationName(active) }))} className="text-gray-400 hover:text-green-700" title="Rename"><Pencil size={14} /></button>}
                                        </p>
                                        <p className="text-xs text-gray-500">{info.members.length} members</p>
                                    </div>
                                )}
                            </div>
                            {info.error && <p className="text-sm text-red-600">{info.error}</p>}

                            {info.adding ? (
                                <div className="space-y-2 border border-green-200 rounded-xl p-3 bg-green-50/40">
                                    <p className="text-sm font-semibold text-gray-800">Add members</p>
                                    {info.selected.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {info.selected.map((u) => (
                                                <span key={userIdOf(u)} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-green-100 text-green-800 text-xs font-medium">
                                                    {toTitleCase(pick(u, "fullName", "FullName"))}
                                                    <button type="button" onClick={() => setInfo((s) => ({ ...s, selected: s.selected.filter((x) => userIdOf(x) !== userIdOf(u)) }))} className="p-0.5 rounded-full hover:bg-green-200"><X size={12} /></button>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    <UserPicker photos={photos} loadPhotos={loadPhotos} multiple selected={info.selected} excludeIds={memberIds}
                                        onToggle={(u) => setInfo((s) => {
                                            const has = s.selected.some((x) => userIdOf(x) === userIdOf(u));
                                            return { ...s, selected: has ? s.selected.filter((x) => userIdOf(x) !== userIdOf(u)) : [...s.selected, u] };
                                        })} />
                                    <div className="flex justify-end gap-2">
                                        <button type="button" onClick={() => setInfo((s) => ({ ...s, adding: false, selected: [] }))} className="px-3 py-1.5 text-sm rounded-lg border border-gray-300">Cancel</button>
                                        <button type="button" disabled={info.busy || info.selected.length === 0}
                                            onClick={() => runInfo(() => addChatGroupMembers(activeId, info.selected.map(userIdOf)), (members) => setInfo((s) => ({ ...s, members, adding: false, selected: [] })))}
                                            className="px-3 py-1.5 text-sm font-semibold rounded-lg bg-green-600 text-white disabled:opacity-50">
                                            {info.busy ? "Adding..." : `Add ${info.selected.length || ""}`}
                                        </button>
                                    </div>
                                </div>
                            ) : amAdmin && (
                                <button type="button" onClick={() => setInfo((s) => ({ ...s, adding: true, selected: [] }))}
                                    className="flex items-center gap-2 text-sm font-semibold text-green-700 hover:underline"><UserPlus size={16} /> Add members</button>
                            )}

                            <div className="max-h-[40vh] overflow-y-auto divide-y divide-gray-100 border border-gray-100 rounded-lg">
                                {info.loading && <p className="p-3 text-sm text-gray-500"><Loader2 size={14} className="inline animate-spin mr-1" />Loading members...</p>}
                                {info.members.map((x) => {
                                    const id = userIdOf(x.user);
                                    const isMe = id === myId;
                                    return (
                                        <div key={id} className="flex items-center gap-3 px-3 py-2.5">
                                            <Avatar user={x.user} photos={photos} size="w-9 h-9" text="text-xs" />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-gray-900 truncate flex items-center gap-1.5">
                                                    {toTitleCase(pick(x.user, "fullName", "FullName"))}{isMe ? " (You)" : ""}
                                                    {x.isAdmin && <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-semibold"><Crown size={10} /> Admin</span>}
                                                </p>
                                                <p className="text-xs text-gray-500 truncate">{pick(x.user, "role", "Role")}{x.addedByName ? ` · added by ${toTitleCase(x.addedByName)}` : ""}</p>
                                                {!isMe && activeLabel(x.user) && (
                                                    <p className={`text-[11px] ${isOnline(x.user) ? "text-green-600 font-semibold" : "text-gray-400"}`}>{activeLabel(x.user)}</p>
                                                )}
                                            </div>
                                            {amAdmin && !isMe && (
                                                <div className="flex items-center gap-1">
                                                    <button type="button" disabled={info.busy} title={x.isAdmin ? "Remove as admin" : "Make admin"}
                                                        onClick={() => runInfo(() => setChatGroupAdmin(activeId, id, !x.isAdmin), (members) => setInfo((s) => ({ ...s, members })))}
                                                        className={`p-1.5 rounded-lg hover:bg-amber-50 ${x.isAdmin ? "text-amber-600" : "text-gray-400"}`}><Crown size={15} /></button>
                                                    <button type="button" disabled={info.busy} title="Remove from group"
                                                        onClick={() => { if (window.confirm(`Remove ${toTitleCase(pick(x.user, "fullName", "FullName"))} from the group?`)) runInfo(() => removeChatGroupMember(activeId, id), (members) => setInfo((s) => ({ ...s, members }))); }}
                                                        className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600"><UserMinus size={15} /></button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="flex items-center justify-between pt-1">
                                <button type="button" onClick={toggleMute} className="flex items-center gap-2 text-sm text-gray-700 hover:text-green-700">
                                    {pick(active, "isMuted", "IsMuted") ? <><Bell size={16} /> Turn notifications on</> : <><BellOff size={16} /> Mute notifications</>}
                                </button>
                                <button type="button" disabled={info.busy} onClick={leave} className="flex items-center gap-2 text-sm font-semibold text-red-600 hover:underline disabled:opacity-50">
                                    <LogOut size={16} /> Leave group
                                </button>
                            </div>
                        </div>
                    }
                    buttons={[{ label: "Close", type: "green", onClick: () => setInfo(null), disabled: info.busy }]}
                />
            )}

            {/* ── Forward a message ── */}
            {forward && (
                <ModalComponent
                    isOpen
                    onClose={() => { if (!forward.busy) setForward(null); }}
                    size="w-full max-w-lg"
                    title="Forward Message"
                    body={
                        <div className="text-left space-y-3">
                            <div className="px-3 py-2 rounded-xl border-l-4 border-green-500 bg-green-50 text-xs text-gray-700">
                                <span className="block font-semibold text-[11px] text-gray-600">
                                    {Number(pick(forward.message, "senderUserId", "SenderUserId")) === myId ? "You" : toTitleCase(pick(forward.message, "senderName", "SenderName")) || "Member"}
                                </span>
                                <span className="block truncate">{replySnippet(forward.message)}</span>
                            </div>
                            <div className="flex gap-1 p-1 bg-gray-100 rounded-lg text-sm font-semibold">
                                {[["chats", "Recent chats"], ["people", "People"]].map(([key, label]) => (
                                    <button key={key} type="button" onClick={() => setForward((s) => ({ ...s, tab: key }))}
                                        className={`flex-1 py-1.5 rounded-md ${(forward.tab || "chats") === key ? "bg-white text-green-700 shadow-sm" : "text-gray-500"}`}>{label}</button>
                                ))}
                            </div>
                            {(forward.tab || "chats") === "chats" ? (
                                <div className="space-y-2">
                                    <div className="relative">
                                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                        <input autoFocus value={forward.term} onChange={(e) => setForward((s) => ({ ...s, term: e.target.value }))} placeholder="Search chats"
                                            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" />
                                    </div>
                                    <div className="max-h-[42vh] overflow-y-auto divide-y divide-gray-100 border border-gray-100 rounded-lg">
                                        {conversations
                                            .filter((c) => conversationName(c).toLowerCase().includes(forward.term.trim().toLowerCase()))
                                            .map((c) => {
                                                const id = convId(c);
                                                const checked = forward.conversations.includes(id);
                                                return (
                                                    <button key={id} type="button" disabled={forward.busy} onClick={() => toggleForwardConversation(id)}
                                                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-gray-50 disabled:opacity-60 ${checked ? "bg-green-50" : ""}`}>
                                                        <input type="checkbox" readOnly checked={checked} className="w-4 h-4 accent-green-600" />
                                                        <ConversationAvatar conversation={c} photos={photos} size="w-9 h-9" />
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-semibold text-gray-900 truncate">{conversationName(c)}</p>
                                                            <p className="text-xs text-gray-500 truncate">{isGroup(c) ? `Group · ${pick(c, "memberCount", "MemberCount") || 0} members` : pick(pick(c, "otherUser", "OtherUser"), "role", "Role")}</p>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        {conversations.length === 0 && <p className="p-4 text-sm text-center text-gray-500">No chats yet. Use the People tab.</p>}
                                    </div>
                                </div>
                            ) : (
                                <UserPicker photos={photos} loadPhotos={loadPhotos} multiple selected={forward.users} onToggle={toggleForwardUser} busyId={forward.busy ? -1 : null} />
                            )}
                            <p className="text-xs text-gray-500">{forwardCount} selected (up to {CHAT_FORWARD_MAX}).</p>
                            {forward.error && <p className="text-sm text-red-600">{forward.error}</p>}
                        </div>
                    }
                    buttons={[
                        { label: forward.busy ? "Forwarding..." : "Forward", type: "green", onClick: sendForward, closeOnClick: false, disabled: forward.busy || forwardCount === 0 },
                        { label: "Cancel", type: "red", onClick: () => setForward(null), disabled: forward.busy },
                    ]}
                />
            )}

            <ModalComponent
                isOpen={!!notice}
                onClose={() => setNotice("")}
                title="Chat"
                body={<p className="text-sm text-gray-700 text-center">{notice}</p>}
                buttons={[{ label: "OK", type: "yellow", onClick: () => setNotice("") }]}
            />
        </div>
    );
};

export default Chat;
