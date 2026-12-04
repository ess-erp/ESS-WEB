import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Paperclip, RotateCcw, X } from 'lucide-react';
import ModalComponent from '../ButtonsComponents/ModalComponent';
import { createAnnouncement, updateAnnouncement } from '../../states/SharedState/Action';
import { ROLE_NAMES } from '../../utils/roleUtils';
import {
    MAX_ATTACHMENT_BYTES,
    announcementToValues,
    buildAnnouncementFormData,
    fmtFileSize,
    fromDateTimeLocalValue,
    toDateTimeLocalValue,
} from '../../utils/announcementUtils';

// All roles in UserRoleTable (1-20), for "who can see this"
const ROLE_OPTIONS = Object.entries(ROLE_NAMES).map(([id, name]) => ({ id: Number(id), name }));

const emptyForm = () => ({
    title: '',
    content: '',
    publishDate: toDateTimeLocalValue(new Date()),
    expiryDate: '',
    isPinned: false,
    isPublicToAll: true,
    targetUserRoleIds: [],
    remarks: '',
});

// An announcement from the API → the form fields (dates as datetime-local strings)
const formFromAnnouncement = (announcement) => {
    const values = announcementToValues(announcement);
    return {
        ...values,
        publishDate: toDateTimeLocalValue(values.publishDate),
        expiryDate: toDateTimeLocalValue(values.expiryDate),
    };
};

const fileKey = (file) => `${file.name}|${file.size}|${file.lastModified}`;

const inputClass = (hasError) =>
    `w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent ${hasError ? 'border-red-400' : 'border-gray-300'}`;

// Create (editing = null) or edit (editing = the announcement). onSaved(message) runs after a successful save.
const AnnouncementFormModalComponent = ({ isOpen, onClose, editing = null, onSaved }) => {
    const dispatch = useDispatch();
    const { createAnnouncementState = { loading: false }, updateAnnouncementState = { loading: false } } =
        useSelector((state) => state.shared || {});
    const saving = createAnnouncementState.loading || updateAnnouncementState.loading;
    const isEdit = Boolean(editing);

    const [form, setForm] = useState(emptyForm);
    const [newFiles, setNewFiles] = useState([]);
    const [removedAttachmentIds, setRemovedAttachmentIds] = useState([]);
    const [errors, setErrors] = useState({});
    const [fileError, setFileError] = useState('');
    const [submitError, setSubmitError] = useState('');

    // Start fresh every time the modal opens
    useEffect(() => {
        if (!isOpen) return;
        setForm(editing ? formFromAnnouncement(editing) : emptyForm());
        setNewFiles([]);
        setRemovedAttachmentIds([]);
        setErrors({});
        setFileError('');
        setSubmitError('');
    }, [isOpen, editing]);

    const existingAttachments = useMemo(() => editing?.attachments || [], [editing]);

    const setField = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: undefined }));
        setSubmitError('');
    };

    const toggleRole = (roleId) => {
        setForm((prev) => ({
            ...prev,
            targetUserRoleIds: prev.targetUserRoleIds.includes(roleId)
                ? prev.targetUserRoleIds.filter((id) => id !== roleId)
                : [...prev.targetUserRoleIds, roleId],
        }));
        setErrors((prev) => ({ ...prev, targetUserRoleIds: undefined }));
        setSubmitError('');
    };

    // ── Files ────────────────────────────────────────────────────────────────
    const handleFilesChange = (e) => {
        const picked = Array.from(e.target.files || []);
        e.target.value = ''; // lets the same file be picked again after removing it
        if (!picked.length) return;

        const tooBig = picked.filter((f) => f.size > MAX_ATTACHMENT_BYTES);
        const empty = picked.filter((f) => f.size === 0);
        const accepted = picked.filter((f) => f.size > 0 && f.size <= MAX_ATTACHMENT_BYTES);

        setNewFiles((prev) => {
            const known = new Set(prev.map(fileKey));
            return [...prev, ...accepted.filter((f) => !known.has(fileKey(f)))];
        });

        const problems = [];
        if (tooBig.length) problems.push(`${tooBig.map((f) => f.name).join(', ')}: larger than ${fmtFileSize(MAX_ATTACHMENT_BYTES)}`);
        if (empty.length) problems.push(`${empty.map((f) => f.name).join(', ')}: empty file`);
        setFileError(problems.join('. '));
    };

    const removeNewFile = (file) => setNewFiles((prev) => prev.filter((f) => fileKey(f) !== fileKey(file)));

    const toggleRemoveExisting = (attachmentId) =>
        setRemovedAttachmentIds((prev) =>
            prev.includes(attachmentId) ? prev.filter((id) => id !== attachmentId) : [...prev, attachmentId]
        );

    // ── Save ─────────────────────────────────────────────────────────────────
    const validate = () => {
        const next = {};
        const publish = fromDateTimeLocalValue(form.publishDate);
        const expiry = fromDateTimeLocalValue(form.expiryDate);

        if (!form.title.trim()) next.title = 'Title is required';
        if (!form.content.trim()) next.content = 'Content is required';
        if (!publish) next.publishDate = 'Publish date is required';
        if (form.expiryDate && !expiry) next.expiryDate = 'Enter a valid expiry date';
        if (publish && expiry && expiry <= publish) next.expiryDate = 'Expiry must be after the publish date';
        if (!form.isPublicToAll && form.targetUserRoleIds.length === 0) {
            next.targetUserRoleIds = 'Select at least one role, or make it public to all';
        }

        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSave = async () => {
        if (saving) return;
        if (!validate()) return;

        const formData = buildAnnouncementFormData(
            {
                title: form.title,
                content: form.content,
                publishDate: fromDateTimeLocalValue(form.publishDate),
                expiryDate: fromDateTimeLocalValue(form.expiryDate),
                isPinned: form.isPinned,
                isPublicToAll: form.isPublicToAll,
                targetUserRoleIds: form.targetUserRoleIds,
                remarks: form.remarks,
            },
            { files: newFiles, removedAttachmentIds, isUpdate: isEdit }
        );

        const result = isEdit
            ? await dispatch(updateAnnouncement(editing.announcementId, formData))
            : await dispatch(createAnnouncement(formData));

        if (result.ok) {
            onSaved && onSaved(result.message || (isEdit ? 'Announcement updated.' : 'Announcement created.'));
        } else {
            setSubmitError(result.error || 'Failed to save the announcement. Please try again.');
        }
    };

    const handleClose = () => {
        if (saving) return;
        onClose();
    };

    return (
        <ModalComponent
            isOpen={isOpen}
            onClose={handleClose}
            title={isEdit ? 'Edit Announcement' : 'Create Announcement'}
            size="w-[760px]"
            body={
                <div className="space-y-4 text-left">
                    {/* Title */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Title <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={form.title}
                            onChange={(e) => setField('title', e.target.value)}
                            placeholder="Announcement title"
                            className={inputClass(errors.title)}
                        />
                        {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
                    </div>

                    {/* Content */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Content <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={form.content}
                            onChange={(e) => setField('content', e.target.value)}
                            rows={6}
                            placeholder="Write the announcement..."
                            className={`${inputClass(errors.content)} resize-y`}
                        />
                        {errors.content && <p className="text-red-500 text-xs mt-1">{errors.content}</p>}
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Publish Date <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="datetime-local"
                                value={form.publishDate}
                                onChange={(e) => setField('publishDate', e.target.value)}
                                className={inputClass(errors.publishDate)}
                            />
                            {errors.publishDate && <p className="text-red-500 text-xs mt-1">{errors.publishDate}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Expiry Date <span className="text-gray-400 font-normal">(optional)</span>
                            </label>
                            <input
                                type="datetime-local"
                                value={form.expiryDate}
                                onChange={(e) => setField('expiryDate', e.target.value)}
                                className={inputClass(errors.expiryDate)}
                            />
                            {errors.expiryDate && <p className="text-red-500 text-xs mt-1">{errors.expiryDate}</p>}
                        </div>
                    </div>

                    {/* Pin + audience */}
                    <div className="space-y-3">
                        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={form.isPinned}
                                onChange={(e) => setField('isPinned', e.target.checked)}
                                className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                            />
                            Pin to the top of the board
                        </label>

                        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={form.isPublicToAll}
                                onChange={(e) => setField('isPublicToAll', e.target.checked)}
                                className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                            />
                            Public to all roles
                        </label>

                        {!form.isPublicToAll && (
                            <div className={`border rounded-lg p-3 ${errors.targetUserRoleIds ? 'border-red-400' : 'border-gray-200'}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm font-medium text-gray-700">
                                        Who can see this <span className="text-red-500">*</span>
                                        <span className="ml-2 text-xs text-gray-500 font-normal">{form.targetUserRoleIds.length} selected</span>
                                    </p>
                                    <div className="flex gap-3 text-xs">
                                        <button
                                            type="button"
                                            onClick={() => setField('targetUserRoleIds', ROLE_OPTIONS.map((r) => r.id))}
                                            className="text-green-700 hover:underline"
                                        >
                                            Select all
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setField('targetUserRoleIds', [])}
                                            className="text-gray-500 hover:underline"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 max-h-48 overflow-y-auto pr-1">
                                    {ROLE_OPTIONS.map((role) => (
                                        <label key={role.id} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={form.targetUserRoleIds.includes(role.id)}
                                                onChange={() => toggleRole(role.id)}
                                                className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                                            />
                                            {role.name}
                                        </label>
                                    ))}
                                </div>
                                {errors.targetUserRoleIds && <p className="text-red-500 text-xs mt-2">{errors.targetUserRoleIds}</p>}
                            </div>
                        )}
                    </div>

                    {/* Remarks */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Remarks <span className="text-gray-400 font-normal">(optional)</span>
                        </label>
                        <input
                            type="text"
                            value={form.remarks}
                            onChange={(e) => setField('remarks', e.target.value)}
                            className={inputClass(false)}
                        />
                    </div>

                    {/* Attachments */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                            Attachments <span className="text-gray-400 font-normal">(optional)</span>
                        </label>

                        {isEdit && existingAttachments.length > 0 && (
                            <div className="space-y-2 mb-3">
                                {existingAttachments.map((file) => {
                                    const removed = removedAttachmentIds.includes(file.announcementAttachmentId);
                                    return (
                                        <div
                                            key={file.announcementAttachmentId}
                                            className={`flex items-center justify-between gap-3 p-2.5 border rounded-lg ${
                                                removed ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Paperclip className="w-4 h-4 text-green-600 flex-shrink-0" />
                                                <div className="min-w-0">
                                                    <p className={`text-sm truncate ${removed ? 'line-through text-gray-400' : 'text-gray-700'}`}>{file.fileName}</p>
                                                    <p className="text-xs text-gray-500">
                                                        {removed ? 'Will be removed when you save' : fmtFileSize(file.fileSizeBytes)}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => toggleRemoveExisting(file.announcementAttachmentId)}
                                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-white rounded-md flex-shrink-0"
                                                title={removed ? 'Keep this file' : 'Remove this file'}
                                            >
                                                {removed ? <RotateCcw className="w-4 h-4" /> : <X className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {newFiles.length > 0 && (
                            <div className="space-y-2 mb-3">
                                {newFiles.map((file) => (
                                    <div key={fileKey(file)} className="flex items-center justify-between gap-3 p-2.5 bg-green-50 border border-green-200 rounded-lg">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <Paperclip className="w-4 h-4 text-green-600 flex-shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-sm text-gray-700 truncate">{file.name}</p>
                                                <p className="text-xs text-gray-500">{fmtFileSize(file.size)} · new</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeNewFile(file)}
                                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-white rounded-md flex-shrink-0"
                                            title="Remove this file"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <label className="flex flex-col items-center justify-center w-full h-20 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                            <Paperclip className="w-5 h-5 mb-1 text-gray-400" />
                            <p className="text-sm text-gray-600">
                                <span className="font-semibold">Click to add files</span> (you can pick several)
                            </p>
                            <input type="file" multiple className="hidden" onChange={handleFilesChange} />
                        </label>
                        {fileError && <p className="text-red-500 text-xs mt-1">{fileError}</p>}
                    </div>

                    {submitError && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                            <p className="text-sm text-red-700">{submitError}</p>
                        </div>
                    )}
                </div>
            }
            buttons={[
                {
                    label: saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish',
                    type: 'green',
                    onClick: handleSave,
                    closeOnClick: false,
                },
                { label: 'Cancel', type: 'red', onClick: handleClose, closeOnClick: false },
            ]}
        />
    );
};

export default AnnouncementFormModalComponent;
