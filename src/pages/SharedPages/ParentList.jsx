import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AlertTriangle, Briefcase, CheckCircle2, ChevronDown, ChevronRight, History, Link2, Mail, RefreshCw, Search, Unlink, UserPlus, Users, X } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ModalComponent from "../../components/ButtonsComponents/ModalComponent";
import { extractUserRoles } from "../../utils/roleUtils";
import {
    createParentByStaff, fetchParentLinkLogs, fetchParentList, linkStudentToParent, linkEmployeeAsParent, searchLinkableEmployees, unlinkEmployeeParent,
    resendParentActivation, searchLinkableStudents, unlinkStudentFromParent,
} from "../../states/SharedState/Action";
import { fetchBarangayData, fetchCampusData, fetchCityData, fetchProvinceData } from "../../states/OnlineApplicationState/Action";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";
const labelCls = "block text-xs font-semibold text-gray-600 mb-1";
const pageSize = 20;
// Admission Staff 1, SRU Staff 5, SRU Head 22, Super Admin 20 can add parents and link students. The Clinic only views the list.
const MANAGE_ROLES = [1, 5, 22, 20];
const formatDate = (v) => (v ? new Date(v).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "-");
const formatDateTime = (v) => (v ? new Date(v).toLocaleString("en-PH", { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "-");
// Login status: Y = Active, P = Pending activation (the parent has not clicked the activation link), anything else = Inactive
const STATUS = {
    Y: { label: "Active", cls: "bg-green-100 text-green-700" },
    P: { label: "Pending", cls: "bg-yellow-100 text-yellow-700" },
    DR: { label: "Archived", cls: "bg-gray-200 text-gray-500" },
};
// Employee search for "Link Employee": employees with an active login; already linked ones cannot be picked
const EmployeePicker = ({ selected, onPick }) => {
    const [term, setTerm] = useState("");
    const [rows, setRows] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const run = async () => {
        if (term.trim().length < 2) { setError("Type at least 2 characters."); return; }
        setBusy(true);
        const res = await searchLinkableEmployees(term.trim());
        if (res.ok) { setRows(res.data || []); setError((res.data || []).length === 0 ? "No employee with a login was found." : ""); } else setError(res.error);
        setBusy(false);
    };
    return (
        <div>
            <div className="flex gap-2">
                <input className={inputCls} placeholder="Employee name, employee no. or email" value={term}
                    onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); run(); } }} />
                <button type="button" onClick={run} disabled={busy} className="flex items-center gap-1 px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50">
                    <Search size={14} /> {busy ? "..." : "Find"}
                </button>
            </div>
            {error && <p className="text-xs text-gray-500 mt-1">{error}</p>}
            {rows.length > 0 && (
                <div className="mt-2 max-h-56 overflow-y-auto border border-gray-200 rounded-lg divide-y">
                    {rows.map((e) => {
                        const linked = !!e.linkedParentId;
                        const isSelected = selected?.employeeId === e.employeeId;
                        return (
                            <div key={e.employeeId} className={`flex items-center justify-between px-3 py-2 text-xs ${isSelected ? "bg-green-50" : ""}`}>
                                <div>
                                    <p className="font-semibold text-sm">{e.fullName}</p>
                                    <p className="text-gray-500">{[e.employeeNumber, e.email, e.mobileNo].filter(Boolean).join(" · ") || "-"}</p>
                                    {linked && <p className="text-yellow-700">Already linked as a parent</p>}
                                </div>
                                <button type="button" disabled={linked} onClick={() => onPick(e)}
                                    className="px-2 py-1 rounded-lg border border-green-600 text-green-700 hover:bg-green-50 disabled:opacity-40">
                                    {isSelected ? "Selected" : "Select"}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
const StatusBadge = ({ status }) => {
    const s = STATUS[status] || { label: "Inactive", cls: "bg-gray-100 text-gray-600" };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s.cls}`}>{s.label}</span>;
};
const emptyParent = { fname: "", mname: "", lname: "", email: "", mobileNo: "", provinceCode: "", cityCode: "", brgyCode: "", homeStreet: "", remarks: "", createLogin: true };

// Student search for linking. Shows each student's current parent, so a move is visible before saving.
const StudentPicker = ({ selected, onAdd, excludeParentId, single }) => {
    const [term, setTerm] = useState("");
    const [rows, setRows] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const run = async () => {
        if (term.trim().length < 2) { setError("Type at least 2 characters."); return; }
        setBusy(true);
        const res = await searchLinkableStudents(term.trim());
        if (res.ok) { setRows(res.data || []); setError((res.data || []).length === 0 ? "No students found." : ""); } else setError(res.error);
        setBusy(false);
    };
    const chosen = new Set(selected.map((s) => s.studentId));
    return (
        <div>
            <div className="flex gap-2">
                <input className={inputCls} placeholder="Student name, LRN or student no." value={term}
                    onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); run(); } }} />
                <button type="button" onClick={run} disabled={busy} className="flex items-center gap-1 px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50">
                    <Search size={14} /> {busy ? "..." : "Find"}
                </button>
            </div>
            {error && <p className="text-xs text-gray-500 mt-1">{error}</p>}
            {rows.length > 0 && (
                <div className="mt-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg divide-y">
                    {rows.map((s) => {
                        const already = chosen.has(s.studentId) || (excludeParentId && s.currentParentId === excludeParentId);
                        return (
                            <div key={s.studentId} className="flex items-center justify-between px-3 py-2 text-xs">
                                <div>
                                    <p className="font-semibold text-sm">{s.fullName}</p>
                                    <p className="text-gray-500">{[s.studentNumber, s.lrn && `LRN ${s.lrn}`, s.campus, s.level].filter(Boolean).join(" · ") || "-"}</p>
                                    <p className={s.currentParentName ? "text-yellow-700" : "text-gray-400"}>
                                        {s.currentParentName ? `Linked to ${s.currentParentName}` : "No parent linked"}
                                    </p>
                                </div>
                                <button type="button" disabled={already || (single && selected.length > 0)} onClick={() => onAdd(s)}
                                    className="px-2 py-1 rounded-lg border border-green-600 text-green-700 hover:bg-green-50 disabled:opacity-40">
                                    {excludeParentId && s.currentParentId === excludeParentId ? "Linked" : chosen.has(s.studentId) ? "Added" : "Add"}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

const SelectedStudents = ({ selected, onRemove }) => (
    selected.length === 0 ? null : (
        <div className="mt-2 space-y-1">
            {selected.map((s) => (
                <div key={s.studentId} className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs ${s.currentParentName ? "bg-yellow-50 border border-yellow-200" : "bg-green-50 border border-green-200"}`}>
                    <span>
                        <span className="font-semibold text-sm">{s.fullName}</span>
                        {s.currentParentName && <span className="text-yellow-700"> · will be moved from {s.currentParentName}</span>}
                    </span>
                    <button type="button" onClick={() => onRemove(s.studentId)} className="text-gray-500 hover:text-red-600" title="Remove"><X size={14} /></button>
                </div>
            ))}
        </div>
    )
);

// Parent accounts with their contact details and linked children.
// View: SRU, SRU Head, Admissions, Clinic, Super Admin. Add parent / link / unlink: everyone except the Clinic (the API checks the role too).
const ParentList = () => {
    const dispatch = useDispatch();
    const userData = useMemo(() => { try { return JSON.parse(localStorage.getItem("userData") || "null"); } catch { return null; } }, []);
    const canManage = useMemo(() => extractUserRoles(userData).some((r) => MANAGE_ROLES.includes(r)), [userData]);
    const provinces = useSelector((s) => s.online?.provinceState?.data) || [];
    const cities = useSelector((s) => s.online?.cityState?.data) || [];
    const barangays = useSelector((s) => s.online?.barangayState?.data) || [];

    const [result, setResult] = useState({ totalRecords: 0, data: [] });
    const [campuses, setCampuses] = useState([]);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [campusId, setCampusId] = useState("");
    const [status, setStatus] = useState("All");
    const [children, setChildren] = useState("All");
    const [expanded, setExpanded] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [form, setForm] = useState(null);            // Add Parent form
    const [formStudents, setFormStudents] = useState([]);
    const [formError, setFormError] = useState("");   // what is missing / wrong, shown in the Add Parent form
    const [linkFor, setLinkFor] = useState(null);      // { parent, students: [], remarks }
    const [unlinkFor, setUnlinkFor] = useState(null);  // { parent, child, remarks }
    const [employeeLink, setEmployeeLink] = useState(null);     // Link Employee: { employee }
    const [employeeUnlink, setEmployeeUnlink] = useState(null); // { parent, remarks }
    const [logs, setLogs] = useState(null);            // { parent, rows, loading }
    const [busy, setBusy] = useState("");
    const [notice, setNotice] = useState(null);        // { type: success | warning, title, message }

    useEffect(() => { document.title = "Parent List"; }, []);
    useEffect(() => {
        dispatch(fetchCampusData()).then((res) => { if (res?.ok && Array.isArray(res.data)) setCampuses(res.data); });
    }, [dispatch]);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await fetchParentList({ search: query, campusId, status, children, page, pageSize });
        if (res.ok) { setResult(res.data || { totalRecords: 0, data: [] }); setError(""); }
        else setError(res.error);
        setLoading(false);
    }, [query, campusId, status, children, page]);
    useEffect(() => { load(); }, [load]);

    const runSearch = () => { setPage(1); setQuery(search.trim()); };
    const pages = Math.max(1, Math.ceil((result.totalRecords || 0) / pageSize));
    const toggle = (id) => setExpanded((e) => ({ ...e, [id]: !e[id] }));
    const warn = (title, message) => setNotice({ type: "warning", title, message });
    const done = (title, message) => setNotice({ type: "success", title, message });

    // ── Add Parent ──
    const openForm = () => {
        setForm({ ...emptyParent }); setFormStudents([]); setFormError("");
        if (provinces.length === 0) dispatch(fetchProvinceData());
    };
    const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));
    const pickProvince = (code) => { setForm((f) => ({ ...f, provinceCode: code, cityCode: "", brgyCode: "" })); if (code) dispatch(fetchCityData(code)); };
    const pickCity = (code) => { setForm((f) => ({ ...f, cityCode: code, brgyCode: "" })); if (code) dispatch(fetchBarangayData(code)); };
    const formMoves = formStudents.some((s) => s.currentParentName);
    // Required fields, checked when Add Parent is clicked (the message says what to fix)
    const formProblems = () => {
        if (!form) return [];
        const missing = [];
        if (!form.fname.trim()) missing.push("first name");
        if (!form.lname.trim()) missing.push("last name");
        if (form.createLogin && !form.email.trim()) missing.push("email (needed for the login)");
        if (!form.mobileNo.trim()) missing.push("mobile no.");
        const problems = missing.length ? [`Enter the ${missing.join(", ")}.`] : [];
        if (form.createLogin && form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) problems.push("The email is not valid.");
        if (form.mobileNo.trim() && !/^\+?\d{7,15}$/.test(form.mobileNo.trim().replace(/[\s-]/g, ""))) problems.push("The mobile no. must be digits only, e.g. 09171234567.");
        if (formMoves && !form.remarks.trim()) problems.push("Enter the reason for moving the student(s) from their current parent.");
        return problems;
    };
    const saveForm = async () => {
        if (busy) return;
        const problems = formProblems();
        if (problems.length) { setFormError(problems.join(" ")); return; }
        setFormError("");
        const province = provinces.find((p) => String(p.province_code) === String(form.provinceCode));
        const city = cities.find((c) => String(c.city_code) === String(form.cityCode));
        const brgy = barangays.find((b) => String(b.brgy_code) === String(form.brgyCode));
        setBusy("create");
        const res = await createParentByStaff({
            fname: form.fname, mname: form.mname, lname: form.lname, email: form.createLogin ? form.email : "", mobileNo: form.mobileNo,
            createLogin: form.createLogin,
            provinceCode: form.provinceCode, provinceName: province?.province_name || "",
            cityCode: form.cityCode, cityName: city?.city_name || "",
            brgyCode: form.brgyCode, brgyName: brgy?.brgy_name || "",
            homeStreet: form.homeStreet, remarks: form.remarks,
            studentIds: formStudents.map((s) => s.studentId),
        });
        setBusy("");
        if (!res.ok) { setFormError(res.error || "Could not add the parent."); return; }
        setForm(null);
        load();
        if (res.data?.emailSent || res.data?.loginCreated === false) done("Parent added", res.data.message);
        else warn("Parent added, email not sent", res.data?.message || "The account was created but the activation email could not be sent.");
    };

    // ── Employee account linked as parent ──
    const saveEmployeeLink = async () => {
        const employee = employeeLink?.employee;
        if (!employee || busy) return;
        setBusy("employee-link");
        const res = await linkEmployeeAsParent(employee.employeeId);
        setBusy("");
        if (!res.ok) { warn("Could not link the employee", res.error); return; }
        setEmployeeLink(null);
        load();
        done("Employee linked as parent", res.data.message);
    };
    const saveEmployeeUnlink = async () => {
        if (!employeeUnlink || busy || !employeeUnlink.remarks.trim()) return;
        setBusy("employee-unlink");
        const res = await unlinkEmployeeParent(employeeUnlink.parent.parentId, employeeUnlink.remarks);
        setBusy("");
        if (!res.ok) { warn("Could not unlink the employee", res.error); return; }
        setEmployeeUnlink(null);
        load();
        done("Employee unlinked", res.data.message);
    };

    // ── Link / unlink / resend / history ──
    const linkMoves = linkFor?.students?.some((s) => s.currentParentName);
    const saveLink = async () => {
        const student = linkFor?.students?.[0];
        if (!student || busy || (linkMoves && !linkFor.remarks.trim())) return;
        setBusy("link");
        const res = await linkStudentToParent({ parentId: linkFor.parent.parentId, studentId: student.studentId, remarks: linkFor.remarks });
        setBusy("");
        if (!res.ok) { warn("Could not link the student", res.error); return; }
        setLinkFor(null);
        setExpanded((e) => ({ ...e, [res.data.parentId]: true }));
        load();
        done("Student linked", res.data.message);
    };
    const saveUnlink = async () => {
        if (!unlinkFor || busy || !unlinkFor.remarks.trim()) return;
        setBusy("unlink");
        const res = await unlinkStudentFromParent({ parentId: unlinkFor.parent.parentId, studentId: unlinkFor.child.studentId, remarks: unlinkFor.remarks });
        setBusy("");
        if (!res.ok) { warn("Could not unlink the student", res.error); return; }
        setUnlinkFor(null);
        load();
        done("Student unlinked", res.data.message);
    };
    const resend = async (p) => {
        if (busy) return;
        setBusy(`resend-${p.parentId}`);
        const res = await resendParentActivation(p.parentId);
        setBusy("");
        if (res.ok) done("Activation email sent", res.data.message); else warn("Could not resend the email", res.error);
    };
    const openLogs = async (p) => {
        setLogs({ parent: p, rows: [], loading: true });
        const res = await fetchParentLinkLogs({ parentId: p.parentId });
        if (res.ok) setLogs({ parent: p, rows: res.data || [], loading: false });
        else { setLogs(null); warn("Could not load the history", res.error); }
    };

    const colCount = canManage ? 9 : 8;
    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4"><Breadcrumb items={[{ label: "Parent List", href: "/parent-list" }]} /></div>
            <h2 className="text-2xl font-bold text-green-500 text-center mb-1 flex items-center justify-center gap-2"><Users /> Parent List</h2>
            <p className="text-center text-sm text-gray-500 mb-4">Parent accounts with their contact details and the students linked to them.</p>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-end gap-3 mb-4">
                <div className="flex-1 min-w-[240px]">
                    <label className={labelCls}>Search</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input className={`${inputCls} pl-9`} placeholder="Parent name, mobile no., email, or a child's name / LRN / student no."
                            value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") runSearch(); }} />
                    </div>
                </div>
                <div className="w-44">
                    <label className={labelCls}>Child's campus</label>
                    <select className={inputCls} value={campusId} onChange={(e) => { setCampusId(e.target.value); setPage(1); }}>
                        <option value="">All campuses</option>
                        {campuses.map((c) => <option key={c.CampusId} value={c.CampusId}>{c.CampusName}</option>)}
                    </select>
                </div>
                <div className="w-36">
                    <label className={labelCls}>Account status</label>
                    <select className={inputCls} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                        <option value="All">All</option><option value="Active">Active</option><option value="Pending">Pending</option><option value="Inactive">Inactive</option><option value="Archived">Archived (DR)</option>
                    </select>
                </div>
                <div className="w-44">
                    <label className={labelCls}>Linked students</label>
                    <select className={inputCls} value={children} onChange={(e) => { setChildren(e.target.value); setPage(1); }}>
                        <option value="All">All</option><option value="With">With linked students</option><option value="Without">No linked student</option>
                    </select>
                </div>
                <button onClick={runSearch} disabled={loading} className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50">
                    <Search size={16} /> Search
                </button>
                <button onClick={load} disabled={loading} title="Reload" className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50">
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                </button>
                {canManage && (
                    <button onClick={openForm} className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700">
                        <UserPlus size={16} /> Add Parent
                    </button>
                )}
                {canManage && (
                    <button onClick={() => setEmployeeLink({ employee: null })} className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700">
                        <Briefcase size={16} /> Link Employee
                    </button>
                )}
            </div>

            {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto mb-4">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase">
                        <tr>
                            <th className="px-3 py-3 w-8" />
                            <th className="px-3 py-3 text-left">Parent</th>
                            <th className="px-3 py-3 text-left">Email</th>
                            <th className="px-3 py-3 text-left">Mobile No.</th>
                            <th className="px-3 py-3 text-left">Address</th>
                            <th className="px-3 py-3 text-center">Students</th>
                            <th className="px-3 py-3 text-center">Status</th>
                            <th className="px-3 py-3 text-left">Date Created</th>
                            {canManage && <th className="px-3 py-3 text-center">Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {result.data.map((p) => {
                            const open = !!expanded[p.parentId];
                            const count = p.children?.length || 0;
                            return (
                                <Fragment key={p.parentId}>
                                    <tr className="border-t border-gray-100 hover:bg-gray-50">
                                        <td className="px-3 py-2">
                                            {count > 0 && (
                                                <button onClick={() => toggle(p.parentId)} className="text-gray-500 hover:text-green-600" title={open ? "Hide students" : "Show students"}>
                                                    {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                                </button>
                                            )}
                                        </td>
                                        <td className="px-3 py-2 font-semibold">
                                            {p.fullName || "-"}
                                            {p.employeeId && (
                                                <span className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 align-middle" title="Linked employee account">
                                                    <Briefcase size={10} /> Employee{p.employeeNumber ? ` ${p.employeeNumber}` : ""}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2">{p.email || "-"}</td>
                                        <td className="px-3 py-2">{p.mobileNo || "-"}</td>
                                        <td className="px-3 py-2 max-w-xs">{p.address || "-"}</td>
                                        <td className="px-3 py-2 text-center">{count}</td>
                                        <td className="px-3 py-2 text-center">
                                            {p.hasLogin === false
                                                ? <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">No login</span>
                                                : <StatusBadge status={p.activeStatus} />}
                                        </td>
                                        <td className="px-3 py-2">{formatDate(p.dateCreated)}</td>
                                        {canManage && (
                                            <td className="px-3 py-2">
                                                <div className="flex items-center justify-center gap-1">
                                                    <button onClick={() => setLinkFor({ parent: p, students: [], remarks: "" })} title="Link a student"
                                                        className="p-1.5 rounded-lg text-green-700 hover:bg-green-50"><Link2 size={16} /></button>
                                                    {p.activeStatus === "P" && p.email && (
                                                        <button onClick={() => resend(p)} disabled={!!busy} title="Resend activation email"
                                                            className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-50 disabled:opacity-40">
                                                            <Mail size={16} className={busy === `resend-${p.parentId}` ? "animate-pulse" : ""} />
                                                        </button>
                                                    )}
                                                    <button onClick={() => openLogs(p)} title="Link history" className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100"><History size={16} /></button>
                                                    {p.employeeId && p.activeStatus !== "DR" && (
                                                        <button onClick={() => setEmployeeUnlink({ parent: p, remarks: "" })} title="Unlink the employee account (archives the parent record as DR)"
                                                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"><Unlink size={16} /></button>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                    {open && (
                                        <tr className="bg-green-50/40">
                                            <td />
                                            <td colSpan={colCount - 1} className="px-3 py-2">
                                                <table className="w-full text-xs">
                                                    <thead className="text-gray-500 uppercase">
                                                        <tr>
                                                            <th className="py-1 text-left">Student</th><th className="py-1 text-left">Student No.</th>
                                                            <th className="py-1 text-left">LRN</th><th className="py-1 text-left">Campus</th>
                                                            <th className="py-1 text-left">Level</th><th className="py-1 text-left">Status</th>
                                                            {canManage && <th className="py-1" />}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {p.children.map((c) => (
                                                            <tr key={c.studentId} className="border-t border-gray-100">
                                                                <td className="py-1 font-medium">{c.fullName || "-"}</td>
                                                                <td className="py-1 font-mono">{c.studentNumber || "-"}</td>
                                                                <td className="py-1 font-mono">{c.lrn || "-"}</td>
                                                                <td className="py-1">{c.campus || "-"}</td>
                                                                <td className="py-1">{c.level || "-"}</td>
                                                                <td className="py-1"><StatusBadge status={c.activeStatus} /></td>
                                                                {canManage && (
                                                                    <td className="py-1 text-right">
                                                                        <button onClick={() => setUnlinkFor({ parent: p, child: c, remarks: "" })} title="Unlink this student"
                                                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-red-600 hover:bg-red-50"><Unlink size={14} /> Unlink</button>
                                                                    </td>
                                                                )}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </td>
                                        </tr>
                                    )}
                                </Fragment>
                            );
                        })}
                        {!loading && result.data.length === 0 && (
                            <tr><td colSpan={colCount} className="px-3 py-8 text-center text-gray-500">No parents found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between text-sm text-gray-600 mb-6">
                <span>{result.totalRecords || 0} parent(s)</span>
                <div className="flex items-center gap-2">
                    <button disabled={page <= 1 || loading} onClick={() => setPage((x) => x - 1)} className="px-3 py-1 rounded-lg border border-gray-300 disabled:opacity-40">Previous</button>
                    <span>Page {page} of {pages}</span>
                    <button disabled={page >= pages || loading} onClick={() => setPage((x) => x + 1)} className="px-3 py-1 rounded-lg border border-gray-300 disabled:opacity-40">Next</button>
                </div>
            </div>

            {form && (
                <ModalComponent
                    isOpen onClose={() => { if (!busy) setForm(null); }} size="w-full max-w-4xl" title="Add Parent"
                    body={
                        <div className="space-y-4 text-left max-h-[70vh] overflow-y-auto pr-1">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div><label className={labelCls}>First name *</label><input className={inputCls} maxLength={100} value={form.fname} onChange={(e) => setField("fname", e.target.value)} /></div>
                                <div><label className={labelCls}>Middle name</label><input className={inputCls} maxLength={100} value={form.mname} onChange={(e) => setField("mname", e.target.value)} /></div>
                                <div><label className={labelCls}>Last name *</label><input className={inputCls} maxLength={100} value={form.lname} onChange={(e) => setField("lname", e.target.value)} /></div>
                                <div className="md:col-span-3">
                                    <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                                        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-green-600" checked={form.createLogin}
                                            onChange={(e) => setField("createLogin", e.target.checked)} />
                                        <span>
                                            <span className="font-semibold">Create login credentials for this parent</span>
                                            <span className="block text-xs text-gray-500">The parent gets an activation email with a temporary password. Leave it unchecked to add the parent record only.</span>
                                        </span>
                                    </label>
                                </div>
                                {form.createLogin && (
                                    <div><label className={labelCls}>Email * (login)</label><input type="email" className={inputCls} maxLength={200} value={form.email} onChange={(e) => setField("email", e.target.value)} /></div>
                                )}
                                <div><label className={labelCls}>Mobile no. *</label><input className={inputCls} maxLength={20} placeholder="09171234567" value={form.mobileNo} onChange={(e) => setField("mobileNo", e.target.value)} /></div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                    <label className={labelCls}>Province</label>
                                    <select className={inputCls} value={form.provinceCode} onChange={(e) => pickProvince(e.target.value)}>
                                        <option value="">Select</option>
                                        {provinces.map((p) => <option key={p.province_code} value={p.province_code}>{p.province_name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>City / Municipality</label>
                                    <select className={inputCls} value={form.cityCode} disabled={!form.provinceCode} onChange={(e) => pickCity(e.target.value)}>
                                        <option value="">Select</option>
                                        {form.provinceCode && cities.map((c) => <option key={c.city_code} value={c.city_code}>{c.city_name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className={labelCls}>Barangay</label>
                                    <select className={inputCls} value={form.brgyCode} disabled={!form.cityCode} onChange={(e) => setField("brgyCode", e.target.value)}>
                                        <option value="">Select</option>
                                        {form.cityCode && barangays.map((b) => <option key={b.brgy_code} value={b.brgy_code}>{b.brgy_name}</option>)}
                                    </select>
                                </div>
                                <div className="md:col-span-3"><label className={labelCls}>House no. / street</label><input className={inputCls} maxLength={200} value={form.homeStreet} onChange={(e) => setField("homeStreet", e.target.value)} /></div>
                            </div>
                            <div>
                                <label className={labelCls}>Link students (optional)</label>
                                <StudentPicker selected={formStudents} onAdd={(s) => setFormStudents((x) => [...x, s])} />
                                <SelectedStudents selected={formStudents} onRemove={(id) => setFormStudents((x) => x.filter((s) => s.studentId !== id))} />
                            </div>
                            {formMoves && (
                                <div>
                                    <label className={labelCls}>Reason for moving the student(s) from their current parent *</label>
                                    <input className={inputCls} maxLength={500} value={form.remarks} onChange={(e) => setField("remarks", e.target.value)} />
                                </div>
                            )}
                            {formError && (
                                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
                            )}
                            <p className="text-xs text-gray-500">
                                {form.createLogin
                                    ? "The account starts as Pending. The parent receives an email with the activation link and a temporary password, and sets their own password at first login."
                                    : "The parent is added without a login. They cannot sign in to the Parent Portal until a login is created."}
                            </p>
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", disabled: !!busy, onClick: () => setForm(null) },
                        { label: busy === "create" ? "Saving..." : "Add Parent", type: "green", disabled: !!busy, closeOnClick: false, onClick: saveForm },
                    ]}
                />
            )}

            {employeeLink && (
                <ModalComponent
                    isOpen onClose={() => { if (!busy) setEmployeeLink(null); }} size="w-full max-w-2xl" title="Link an employee account as parent"
                    body={
                        <div className="space-y-3 text-left">
                            <EmployeePicker selected={employeeLink.employee} onPick={(e) => setEmployeeLink({ employee: e })} />
                            {employeeLink.employee && (
                                <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm">
                                    <span className="font-semibold">{employeeLink.employee.fullName}</span> will be added as a parent with the name, mobile no. and address
                                    from their employee record. Their own login gets the Parent Portal; they see it after signing out and in again.
                                </p>
                            )}
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setEmployeeLink(null) },
                        { label: busy === "employee-link" ? "Linking..." : "Link Employee", type: "green", closeOnClick: false, onClick: saveEmployeeLink },
                    ]}
                />
            )}

            {employeeUnlink && (
                <ModalComponent
                    isOpen onClose={() => { if (!busy) setEmployeeUnlink(null); }} size="w-full max-w-lg" title={`Unlink ${employeeUnlink.parent.fullName}`}
                    body={
                        <div className="space-y-3 text-left text-sm">
                            <p>The employee's login loses the Parent Portal. The parent record is archived as <strong>DR</strong> (not deleted)
                                {employeeUnlink.parent.children?.length ? `, with its ${employeeUnlink.parent.children.length} linked student(s)` : ""}. Linking the employee again reopens it.</p>
                            <div>
                                <label className={labelCls}>Reason *</label>
                                <input className={inputCls} maxLength={500} value={employeeUnlink.remarks} onChange={(e) => setEmployeeUnlink((u) => ({ ...u, remarks: e.target.value }))} />
                            </div>
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", onClick: () => setEmployeeUnlink(null) },
                        { label: busy === "employee-unlink" ? "Unlinking..." : "Unlink", type: "green", closeOnClick: false, onClick: saveEmployeeUnlink },
                    ]}
                />
            )}

            {linkFor && (
                <ModalComponent
                    isOpen onClose={() => { if (!busy) setLinkFor(null); }} size="w-full max-w-2xl" title={`Link a student to ${linkFor.parent.fullName}`}
                    body={
                        <div className="space-y-3 text-left">
                            <StudentPicker single excludeParentId={linkFor.parent.parentId} selected={linkFor.students}
                                onAdd={(s) => setLinkFor((l) => ({ ...l, students: [s] }))} />
                            <SelectedStudents selected={linkFor.students} onRemove={() => setLinkFor((l) => ({ ...l, students: [] }))} />
                            {linkMoves && (
                                <div>
                                    <label className={labelCls}>Reason for moving the student *</label>
                                    <input className={inputCls} maxLength={500} value={linkFor.remarks} onChange={(e) => setLinkFor((l) => ({ ...l, remarks: e.target.value }))} />
                                </div>
                            )}
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "red", disabled: !!busy, onClick: () => setLinkFor(null) },
                        {
                            label: busy === "link" ? "Saving..." : linkMoves ? "Move Student" : "Link Student", type: "green", closeOnClick: false, onClick: saveLink,
                            disabled: !!busy || linkFor.students.length === 0 || (linkMoves && !linkFor.remarks.trim()),
                        },
                    ]}
                />
            )}

            {unlinkFor && (
                <ModalComponent
                    isOpen onClose={() => { if (!busy) setUnlinkFor(null); }} title="Unlink student"
                    body={
                        <div className="space-y-3 text-left">
                            <p className="text-sm text-gray-700">Remove <strong>{unlinkFor.child.fullName}</strong> from <strong>{unlinkFor.parent.fullName}</strong>? The parent will no longer see this student in the parent portal.</p>
                            <div>
                                <label className={labelCls}>Reason *</label>
                                <input className={inputCls} maxLength={500} value={unlinkFor.remarks} onChange={(e) => setUnlinkFor((u) => ({ ...u, remarks: e.target.value }))} />
                            </div>
                        </div>
                    }
                    buttons={[
                        { label: "Cancel", type: "green", disabled: !!busy, onClick: () => setUnlinkFor(null) },
                        { label: busy === "unlink" ? "Saving..." : "Unlink", type: "red", closeOnClick: false, onClick: saveUnlink, disabled: !!busy || !unlinkFor.remarks.trim() },
                    ]}
                />
            )}

            {logs && (
                <ModalComponent
                    isOpen onClose={() => setLogs(null)} size="w-full max-w-4xl" title={`Link history: ${logs.parent.fullName}`}
                    body={
                        <div className="max-h-[60vh] overflow-y-auto text-left">
                            {logs.loading ? <p className="text-sm text-gray-500">Loading...</p> : logs.rows.length === 0 ? <p className="text-sm text-gray-500">No link changes recorded for this parent.</p> : (
                                <table className="w-full text-xs">
                                    <thead className="text-gray-500 uppercase"><tr>
                                        <th className="py-1 text-left">Date</th><th className="py-1 text-left">Student</th><th className="py-1 text-left">Action</th>
                                        <th className="py-1 text-left">From</th><th className="py-1 text-left">To</th><th className="py-1 text-left">Reason</th><th className="py-1 text-left">By</th>
                                    </tr></thead>
                                    <tbody>
                                        {logs.rows.map((l) => (
                                            <tr key={l.logId} className="border-t border-gray-100">
                                                <td className="py-1 whitespace-nowrap">{formatDateTime(l.dateCreated)}</td>
                                                <td className="py-1 font-medium">{l.studentName}</td>
                                                <td className="py-1">{l.action}</td>
                                                <td className="py-1">{l.oldParentName || "-"}</td>
                                                <td className="py-1">{l.newParentName || "-"}</td>
                                                <td className="py-1">{l.remarks || "-"}</td>
                                                <td className="py-1">{l.changedBy || "-"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    }
                    buttons={[{ label: "Close", type: "green", onClick: () => setLogs(null) }]}
                />
            )}

            <ModalComponent
                isOpen={!!notice} onClose={() => setNotice(null)} title={notice?.title || ""}
                body={
                    <div className="flex flex-col items-center gap-3">
                        {notice?.type === "success" ? <CheckCircle2 size={44} className="text-green-600" /> : <AlertTriangle size={44} className="text-yellow-500" />}
                        <p className="text-sm text-gray-700 text-center">{notice?.message}</p>
                    </div>
                }
                buttons={[{ label: "OK", type: notice?.type === "success" ? "green" : "yellow", onClick: () => setNotice(null) }]}
            />
        </div>
    );
};

export default ParentList;
