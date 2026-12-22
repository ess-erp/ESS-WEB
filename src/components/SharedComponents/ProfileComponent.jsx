import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Mail, Phone, MapPin, Briefcase, Camera, Shield, Calendar, Eye, EyeOff, AlertCircle, Users, GraduationCap, CheckCircle2, AlertTriangle } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    fetchAccountDetails, changePassword, uploadMyProfilePhoto, deleteMyProfilePhoto, PROFILE_PHOTO_EVENT, unlinkMyParentAccount,
} from "../../states/SharedState/Action";

const PHOTO_SIZE = 256;                          // saved photo: 256 x 256 JPEG
const MAX_PHOTO_PICK_BYTES = 10 * 1024 * 1024;   // largest image accepted before resizing

// Center-crops the image to a square and scales it to size x size, as a JPEG blob (about 10-40 KB)
const resizeToSquareJpeg = (file, size) =>
    new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            try {
                const side = Math.min(img.naturalWidth, img.naturalHeight);
                const sx = (img.naturalWidth - side) / 2;
                const sy = (img.naturalHeight - side) / 2;
                const canvas = document.createElement("canvas");
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext("2d");
                ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background
                ctx.fillRect(0, 0, size, size);
                ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
                canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("resize failed"))), "image/jpeg", 0.85);
            } catch (err) {
                reject(err);
            } finally {
                URL.revokeObjectURL(url);
            }
        };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable image")); };
        img.src = url;
    });

const MIN_PASSWORD_LENGTH = 6;
const NOT_SET = "Not set";
const EMPTY_PASSWORD_FORM = { currentPassword: "", newPassword: "", confirmPassword: "" };

// First non-empty value among the given keys (the API may use camelCase or PascalCase)
const pick = (source, ...keys) => {
    for (const key of keys) {
        const value = source?.[key];
        if (value !== undefined && value !== null && String(value).trim() !== "") return value;
    }
    return undefined;
};

const formatMonthYear = (value) => {
    if (!value) return NOT_SET;
    const date = new Date(value);
    return isNaN(date) ? NOT_SET : date.toLocaleDateString("en-PH", { month: "long", year: "numeric" });
};

// Build the profile view from the API response, falling back to the saved login session
const buildProfile = (api, stored) => {
    const roles = pick(api, "roles", "Roles") || [];
    const primaryRole = roles.find((r) => r.isPrimaryRole ?? r.IsPrimaryRole) || roles[0];

    const firstName = pick(api, "fname", "Fname") ?? pick(stored, "Fname") ?? "";
    const lastName = pick(api, "lname", "Lname") ?? pick(stored, "Lname") ?? "";
    const fullName = `${firstName} ${lastName}`.trim() || NOT_SET;

    return {
        fullName,
        initials: `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase() || "?",
        role:
            pick(primaryRole, "userRoleName", "UserRoleName") ??
            pick(api, "userRole", "UserRole", "position", "Position") ??
            pick(stored, "UserRole") ??
            NOT_SET,
        department: pick(api, "departmentName", "DepartmentName", "department", "Department") ?? NOT_SET,
        email: pick(api, "email", "Email") ?? pick(stored, "Email") ?? NOT_SET,
        phone: pick(api, "mobileNo", "MobileNo", "phone", "Phone", "contactNo", "ContactNo") ?? NOT_SET,
        location: pick(api, "campusName", "CampusName", "location", "Location") ?? NOT_SET,
        joinDate: formatMonthYear(pick(api, "dateHired", "DateHired", "joinDate", "JoinDate", "dateCreated", "DateCreated")),
        avatar: pick(api, "avatar", "Avatar", "profileImage", "ProfileImage"),
        // Employee | Parent | Student | None (from the API)
        accountType: pick(api, "accountType", "AccountType") ?? "None",
        address: pick(api, "address", "Address") ?? NOT_SET,
        children: pick(api, "children", "Children") || [],
        linkedParentId: pick(api, "linkedParentId", "LinkedParentId") ?? null,   // employee linked as a parent
        student: pick(api, "student", "Student") || null,
        memberSince: formatMonthYear(pick(api, "dateCreated", "DateCreated")),
    };
};

const formatDate = (value) => {
    if (!value) return NOT_SET;
    const date = new Date(value);
    return isNaN(date) ? NOT_SET : date.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
};
const orNotSet = (v) => (v === undefined || v === null || String(v).trim() === "" ? NOT_SET : v);

// Label / value pair for the student information grid
const Field = ({ label, value }) => (
    <div>
        <p className="text-xs font-medium text-gray-500 mb-0.5">{label}</p>
        <p className="text-sm text-gray-900 break-words">{orNotSet(value)}</p>
    </div>
);

const ChildStatus = ({ status }) => (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${status === "Y" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
        {status === "Y" ? "Enrolled" : "Not enrolled"}
    </span>
);

// One labelled row with an icon (used in the info cards)
const InfoRow = ({ icon: Icon, tint, iconColor, label, value }) => (
    <div className="flex items-start gap-3">
        <div className={`w-10 h-10 ${tint} rounded-xl flex items-center justify-center flex-shrink-0`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-500 mb-0.5">{label}</p>
            <p className="text-sm text-gray-900 break-words">{value}</p>
        </div>
    </div>
);

// Password input with a show/hide toggle
const PasswordInput = ({ label, value, onChange, autoComplete }) => {
    const [visible, setVisible] = useState(false);
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
            <div className="relative">
                <input
                    type={visible ? "text" : "password"}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    className="w-full px-4 py-2.5 pr-11 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600"
                    aria-label={visible ? "Hide password" : "Show password"}
                    tabIndex={-1}
                >
                    {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
            </div>
        </div>
    );
};

const ProfileComponent = () => {
    const dispatch = useDispatch();

    const { accountDetailsState = { loading: false, data: null, error: "" }, changePasswordState = { loading: false } } =
        useSelector((state) => state.shared || {});

    const [stored] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("userData") || "null");
        } catch {
            return null;
        }
    });

    // Change password modal
    const [passwordModalOpen, setPasswordModalOpen] = useState(false);
    const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
    const [passwordError, setPasswordError] = useState("");
    const [resultModal, setResultModal] = useState({ isOpen: false, message: "" });

    const loadAccount = () => dispatch(fetchAccountDetails());

    useEffect(() => {
        dispatch(fetchAccountDetails());
    }, [dispatch]);

    const profile = useMemo(() => buildProfile(accountDetailsState.data, stored), [accountDetailsState.data, stored]);

    // ── Profile photo: picked here, resized to 256 x 256 in the browser, saved by the API ──
    const photoInputRef = useRef(null);
    const [photo, setPhoto] = useState(null);       // data URL of the saved photo, null when none
    const [photoBusy, setPhotoBusy] = useState(false);
    const [photoNotice, setPhotoNotice] = useState(null); // { type: success | warning, title, message }
    useEffect(() => { setPhoto(profile.avatar || null); }, [profile.avatar]);
    useEffect(() => {
        const onChange = (e) => setPhoto(e.detail || null);
        window.addEventListener(PROFILE_PHOTO_EVENT, onChange);
        return () => window.removeEventListener(PROFILE_PHOTO_EVENT, onChange);
    }, []);
    const handlePhotoPicked = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // the same file can be picked again
        if (!file || photoBusy) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
            setPhotoNotice({ type: "warning", title: "Photo not saved", message: "Choose a JPG, PNG or WEBP image." });
            return;
        }
        if (file.size > MAX_PHOTO_PICK_BYTES) {
            setPhotoNotice({ type: "warning", title: "Photo not saved", message: "The image must be 10 MB or smaller." });
            return;
        }
        setPhotoBusy(true);
        try {
            const blob = await resizeToSquareJpeg(file, PHOTO_SIZE);
            const res = await uploadMyProfilePhoto(blob);
            if (res.ok) {
                setPhoto(res.data?.photo || null);
                setPhotoNotice({ type: "success", title: "Photo updated", message: res.message || "Your profile photo was updated." });
            } else {
                setPhotoNotice({ type: "warning", title: "Photo not saved", message: res.error || "Could not save the photo. Please try again." });
            }
        } catch {
            setPhotoNotice({ type: "warning", title: "Photo not saved", message: "This image could not be read. Try another photo." });
        } finally {
            setPhotoBusy(false);
        }
    };
    const handleRemovePhoto = async () => {
        if (photoBusy) return;
        setPhotoBusy(true);
        const res = await deleteMyProfilePhoto();
        setPhotoBusy(false);
        if (res.ok) {
            setPhoto(null);
            setPhotoNotice({ type: "success", title: "Photo removed", message: "Your profile photo was removed." });
        } else {
            setPhotoNotice({ type: "warning", title: "Photo not removed", message: res.error || "Could not remove the photo. Please try again." });
        }
    };
    const isParent = profile.accountType === "Parent";
    const isStudent = profile.accountType === "Student";
    const isLinkedParent = profile.accountType === "Employee" && !!profile.linkedParentId;
    // The employee unlinks their own account from the parent record (archived as DR, nothing deleted)
    const [unlinkOpen, setUnlinkOpen] = useState(false);
    const [unlinkBusy, setUnlinkBusy] = useState(false);
    const [unlinkResult, setUnlinkResult] = useState(null);   // { ok, message }
    const handleUnlinkParent = async () => {
        if (unlinkBusy) return;
        setUnlinkBusy(true);
        const res = await unlinkMyParentAccount(profile.linkedParentId);
        setUnlinkBusy(false);
        setUnlinkOpen(false);
        setUnlinkResult(res.ok
            ? { ok: true, message: `${res.data?.message || "Your account was unlinked."} Sign out and in again to update your menu.` }
            : { ok: false, message: res.error || "Could not unlink your account." });
        if (res.ok) loadAccount();
    };
    const student = profile.student || {};
    // Header subtitle: department for employees, level and section for students, nothing for parents
    const subtitle = isStudent
        ? [student.levelName, student.sectionName && `Section ${student.sectionName}`, student.schoolYear && `S.Y. ${student.schoolYear}`].filter(Boolean).join(" · ")
        : isParent ? `${profile.children.length} linked student${profile.children.length === 1 ? "" : "s"}` : profile.department;
    const avatarUrl =
        photo ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.fullName)}&background=10b981&color=fff&size=128`;

    // ── Change password ──────────────────────────────────────────────────────
    const openPasswordModal = () => {
        setPasswordForm(EMPTY_PASSWORD_FORM);
        setPasswordError("");
        setPasswordModalOpen(true);
    };

    const closePasswordModal = () => {
        if (changePasswordState.loading) return;
        setPasswordModalOpen(false);
        setPasswordForm(EMPTY_PASSWORD_FORM);
        setPasswordError("");
    };

    const updateField = (field) => (e) => {
        setPasswordForm((prev) => ({ ...prev, [field]: e.target.value }));
        setPasswordError("");
    };

    const validatePasswordForm = () => {
        const { currentPassword, newPassword, confirmPassword } = passwordForm;
        if (!currentPassword || !newPassword || !confirmPassword) return "Please fill in all fields.";
        if (newPassword.length < MIN_PASSWORD_LENGTH) return `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
        if (newPassword === currentPassword) return "New password must be different from the current password.";
        if (newPassword !== confirmPassword) return "New password and confirmation do not match.";
        return "";
    };

    const handleChangePassword = async () => {
        if (changePasswordState.loading) return;

        const validationError = validatePasswordForm();
        if (validationError) {
            setPasswordError(validationError);
            return;
        }

        const result = await dispatch(changePassword(passwordForm));
        if (result.ok) {
            setPasswordModalOpen(false);
            setPasswordForm(EMPTY_PASSWORD_FORM);
            setPasswordError("");
            setResultModal({ isOpen: true, message: result.message || "Your password was changed successfully." });
        } else {
            setPasswordError(result.error || "Failed to change password. Please try again.");
        }
    };

    return (
        <div className="flex flex-col flex-1 gap-6 w-full">
            {accountDetailsState.error && (
                <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                    <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        Couldn't load your account details. {accountDetailsState.error}
                    </span>
                    <button type="button" onClick={loadAccount} className="font-semibold underline hover:text-red-800">
                        Retry
                    </button>
                </div>
            )}

            {/* Header: avatar, name and role */}
            <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 px-6 sm:px-10 py-8 ${accountDetailsState.loading ? "animate-pulse" : ""}`}>
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                    <div className="relative group flex-shrink-0">
                        <div className="relative w-28 h-28">
                            <img
                                src={avatarUrl}
                                alt={`${profile.fullName} avatar`}
                                className="w-full h-full rounded-2xl shadow-md bg-white object-cover ring-2 ring-gray-100"
                            />
                            <button
                                type="button"
                                onClick={() => photoInputRef.current?.click()}
                                disabled={photoBusy}
                                title="Change profile photo"
                                className={`absolute inset-0 bg-black/40 backdrop-blur-sm rounded-2xl transition-all duration-200 flex flex-col items-center justify-center gap-1 ${photoBusy ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                            >
                                <Camera className={`w-6 h-6 text-white ${photoBusy ? "animate-pulse" : ""}`} />
                                <span className="text-[11px] font-semibold text-white">{photoBusy ? "Saving..." : "Change photo"}</span>
                            </button>
                            <input
                                ref={photoInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={handlePhotoPicked}
                            />
                        </div>
                        {photo && (
                            <button
                                type="button"
                                onClick={handleRemovePhoto}
                                disabled={photoBusy}
                                className="block w-full mt-2 text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                            >
                                Remove photo
                            </button>
                        )}
                    </div>

                    <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 break-words">{profile.fullName}</h1>
                        <div className="flex items-center justify-center sm:justify-start gap-2 text-green-600">
                            <Briefcase className="w-4 h-4" />
                            <p className="text-sm font-medium">{profile.role}</p>
                        </div>
                        <p className="text-sm text-gray-500">{subtitle || NOT_SET}</p>
                    </div>

                    {!isParent && !isStudent && (
                        <div className="flex items-start flex-shrink-0">
                            <button
                                type="button"
                                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm hover:shadow-md"
                            >
                                Edit Profile
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Details fill the remaining screen height */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
                <div className="lg:col-span-1 flex flex-col gap-6">
                    <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h3 className="text-base font-semibold text-gray-900 mb-5">Contact Information</h3>
                        <div className="space-y-4">
                            <InfoRow icon={Mail} tint="bg-green-50" iconColor="text-green-600" label="Email" value={profile.email} />
                            {!isStudent && <InfoRow icon={Phone} tint="bg-blue-50" iconColor="text-blue-600" label="Mobile No." value={profile.phone} />}
                            {isParent || isStudent ? (
                                <InfoRow icon={MapPin} tint="bg-purple-50" iconColor="text-purple-600" label="Address"
                                    value={isStudent ? orNotSet(student.address) : profile.address} />
                            ) : (
                                <InfoRow icon={MapPin} tint="bg-purple-50" iconColor="text-purple-600" label="Location" value={profile.location} />
                            )}
                        </div>
                    </div>

                    {isStudent ? (
                        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-base font-semibold text-gray-900 mb-5">Parent / Guardian</h3>
                            <div className="space-y-4">
                                <InfoRow icon={Users} tint="bg-indigo-50" iconColor="text-indigo-600" label="Name" value={orNotSet(student.parentName)} />
                                <InfoRow icon={Phone} tint="bg-blue-50" iconColor="text-blue-600" label="Mobile No." value={orNotSet(student.parentMobileNo)} />
                                <InfoRow icon={Mail} tint="bg-green-50" iconColor="text-green-600" label="Email" value={orNotSet(student.parentEmail)} />
                            </div>
                        </div>
                    ) : isParent ? (
                        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-base font-semibold text-gray-900 mb-5">Account</h3>
                            <div className="space-y-4">
                                <InfoRow icon={Shield} tint="bg-indigo-50" iconColor="text-indigo-600" label="Account Type" value="Parent Portal" />
                                <InfoRow icon={Calendar} tint="bg-orange-50" iconColor="text-orange-600" label="Member Since" value={profile.memberSince} />
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-base font-semibold text-gray-900 mb-5">Employment Details</h3>
                            <div className="space-y-4">
                                <InfoRow icon={Shield} tint="bg-indigo-50" iconColor="text-indigo-600" label="Department" value={profile.department} />
                                <InfoRow icon={Calendar} tint="bg-orange-50" iconColor="text-orange-600" label="Join Date" value={profile.joinDate} />
                            </div>
                        </div>
                    )}
                </div>

                <div className="lg:col-span-2 flex flex-col gap-6">
                {isStudent && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><GraduationCap className="w-5 h-5 text-green-600" /> Student Information</h3>
                            <ChildStatus status={student.activeStatus} />
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <Field label="Student No." value={student.studentNumber} />
                            <Field label="LRN" value={student.lrn} />
                            <Field label="Student Type" value={student.studentType} />
                            <Field label="Campus" value={student.campusName} />
                            <Field label="Division" value={student.divisionName} />
                            <Field label="Level" value={student.levelName} />
                            <Field label="Strand" value={student.strandName} />
                            <Field label={`Section${student.schoolYear ? ` (S.Y. ${student.schoolYear})` : ""}`} value={student.sectionName} />
                            <Field label="Gender" value={student.gender} />
                            <Field label="Date of Birth" value={student.dateOfBirth ? formatDate(student.dateOfBirth) : null} />
                            <Field label="Place of Birth" value={student.placeOfBirth} />
                        </div>
                        <p className="text-xs text-gray-500 mt-5">To correct any of these details, please contact the Student Records Unit (SRU).</p>
                    </div>
                )}
                {(isParent || isLinkedParent) && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                        <div className="flex items-center justify-between gap-3 mb-5">
                            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><Users className="w-5 h-5 text-green-600" /> My Children</h3>
                            {isLinkedParent && (
                                <button type="button" onClick={() => setUnlinkOpen(true)}
                                    className="text-xs font-semibold text-red-600 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50">
                                    Unlink parent account
                                </button>
                            )}
                        </div>
                        {isLinkedParent && (
                            <p className="text-xs text-gray-500 -mt-3 mb-4">Your employee account is also linked as a parent account.</p>
                        )}
                        {profile.children.length === 0 ? (
                            <p className="text-sm text-gray-500">No student is linked to your account yet. Please contact the Student Records Unit (SRU) or Admissions.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="text-xs uppercase text-gray-500 border-b border-gray-100">
                                        <tr>
                                            <th className="py-2 text-left">Name</th><th className="py-2 text-left">Student No.</th>
                                            <th className="py-2 text-left">Campus</th><th className="py-2 text-left">Level</th><th className="py-2 text-left">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {profile.children.map((c) => (
                                            <tr key={c.studentId ?? c.StudentId} className="border-b border-gray-50">
                                                <td className="py-2 font-medium">{orNotSet(c.fullName ?? c.FullName)}</td>
                                                <td className="py-2 font-mono text-xs">{orNotSet(c.studentNumber ?? c.StudentNumber)}</td>
                                                <td className="py-2">{orNotSet(c.campus ?? c.Campus)}</td>
                                                <td className="py-2">{orNotSet(c.level ?? c.Level)}</td>
                                                <td className="py-2"><ChildStatus status={c.activeStatus ?? c.ActiveStatus} /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <p className="text-xs text-gray-500 mt-4">To update your contact details or linked students, please contact the Student Records Unit (SRU) or Admissions.</p>
                    </div>
                )}
                <div className="flex-1 flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Security & Access</h3>
                        <p className="text-sm text-gray-500">Manage your account security settings and password</p>
                    </div>

                    <div className="border-t border-gray-100 mt-6 pt-6">
                        <h4 className="text-base font-semibold text-gray-900 mb-2">Password Management</h4>
                        <p className="text-sm text-gray-600 leading-relaxed mb-4">
                            Ensure your account is using a long, random password to stay secure.
                        </p>
                        <button
                            type="button"
                            onClick={openPasswordModal}
                            className="bg-gray-900 hover:bg-gray-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm hover:shadow-md"
                        >
                            Change Password
                        </button>
                    </div>

                    <div className="mt-auto pt-6">
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                            <div className="flex gap-3">
                                <Shield className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-semibold text-amber-900 mb-1">Security Tip</p>
                                    <p className="text-xs text-amber-700 leading-relaxed">
                                        Use a unique password for your account and enable two-factor authentication for added security.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                </div>
            </div>

            {/* Change password modal */}
            <ModalComponent
                isOpen={passwordModalOpen}
                onClose={closePasswordModal}
                title="Change Password"
                body={
                    <form
                        className="space-y-4 text-left"
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleChangePassword();
                        }}
                    >
                        <PasswordInput
                            label="Current Password"
                            value={passwordForm.currentPassword}
                            onChange={updateField("currentPassword")}
                            autoComplete="current-password"
                        />
                        <PasswordInput
                            label="New Password"
                            value={passwordForm.newPassword}
                            onChange={updateField("newPassword")}
                            autoComplete="new-password"
                        />
                        <PasswordInput
                            label="Confirm New Password"
                            value={passwordForm.confirmPassword}
                            onChange={updateField("confirmPassword")}
                            autoComplete="new-password"
                        />
                        <p className="text-xs text-gray-500">Use at least {MIN_PASSWORD_LENGTH} characters.</p>
                        {passwordError && <p className="text-sm text-red-600">{passwordError}</p>}
                        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
                    </form>
                }
                buttons={[
                    {
                        label: changePasswordState.loading ? "Updating..." : "Update Password",
                        type: "green",
                        onClick: handleChangePassword,
                        closeOnClick: false,
                    },
                    { label: "Cancel", type: "red", onClick: closePasswordModal, closeOnClick: false },
                ]}
            />

            {/* Success modal */}
            <ModalComponent
                isOpen={resultModal.isOpen}
                onClose={() => setResultModal({ isOpen: false, message: "" })}
                title={<span className="text-green-700">Password Changed</span>}
                body={resultModal.message}
                buttons={[{ label: "OK", type: "green" }]}
            />

            {/* Unlink the employee's parent account */}
            <ModalComponent
                isOpen={unlinkOpen}
                onClose={() => !unlinkBusy && setUnlinkOpen(false)}
                title="Unlink Parent Account"
                body="Your login will no longer have the Parent Portal. The parent record is archived (DR), not deleted, and your children stay on it. Ask the SRU or Admissions to link you again if needed."
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setUnlinkOpen(false) },
                    { label: unlinkBusy ? "Unlinking..." : "Unlink", type: "green", closeOnClick: false, onClick: handleUnlinkParent },
                ]}
            />
            <ModalComponent
                isOpen={!!unlinkResult}
                onClose={() => setUnlinkResult(null)}
                title={unlinkResult?.ok ? "Account Unlinked" : "Could Not Unlink"}
                body={unlinkResult?.message || ""}
                buttons={[{ label: "OK", type: "green" }]}
            />

            {/* Profile photo result */}
            <ModalComponent
                isOpen={!!photoNotice}
                onClose={() => setPhotoNotice(null)}
                title={photoNotice?.title || ""}
                body={
                    <div className="flex flex-col items-center gap-3">
                        {photoNotice?.type === "success"
                            ? <CheckCircle2 size={44} className="text-green-600" />
                            : <AlertTriangle size={44} className="text-yellow-500" />}
                        <p className="text-sm text-gray-700 text-center">{photoNotice?.message}</p>
                    </div>
                }
                buttons={[{ label: "OK", type: photoNotice?.type === "success" ? "green" : "yellow", onClick: () => setPhotoNotice(null) }]}
            />
        </div>
    );
};

export default ProfileComponent;
