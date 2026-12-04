import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Megaphone, Plus } from 'lucide-react';
import AnnouncementFeedComponent from './AnnouncementFeedComponent';
import AnnouncementFormModalComponent from './AnnouncementFormModalComponent';
import ModalComponent from '../ButtonsComponents/ModalComponent';
import {
    fetchAnnouncements,
    updateAnnouncement,
    deleteAnnouncement,
} from '../../states/SharedState/Action';
import { extractUserRoles } from '../../utils/roleUtils';
import {
    announcementToValues,
    buildAnnouncementFormData,
    canManageAnnouncements,
} from '../../utils/announcementUtils';

// How many announcements show before "Show all"
const DASHBOARD_LIMIT = 5;

// "News & Announcements" block on the module dashboards (every module except Parent and Student).
// This is the only place announcements are read and posted.
// Everyone sees the announcements. Only SRU, HR and Super Admin can post, edit, pin and archive;
// the server checks the role again.
const AnnouncementDashboardWidget = () => {
    const dispatch = useDispatch();
    const { deleteAnnouncementState = { loading: false } } = useSelector((state) => state.shared || {});

    const canPost = useMemo(() => {
        try {
            return canManageAnnouncements(extractUserRoles(JSON.parse(localStorage.getItem('userData') || 'null')));
        } catch {
            return false;
        }
    }, []);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [archiveTarget, setArchiveTarget] = useState(null);
    const [pinningId, setPinningId] = useState(null);
    const [resultModal, setResultModal] = useState({ isOpen: false, ok: true, message: '' });

    const showResult = (ok, message) => setResultModal({ isOpen: true, ok, message });
    const reload = () => dispatch(fetchAnnouncements());

    // ── Create / edit ─────────────────────────────────────────────────────────
    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (announcement) => {
        setEditing(announcement);
        setFormOpen(true);
    };

    const closeForm = () => {
        setFormOpen(false);
        setEditing(null);
    };

    const handleSaved = (message) => {
        closeForm();
        showResult(true, message);
        reload();
    };

    // ── Pin / unpin: a PUT with the same values and the opposite isPinned ─────
    const handleTogglePin = async (announcement) => {
        if (pinningId) return;

        const values = announcementToValues({ ...announcement, isPinned: !announcement.isPinned });
        if (!values.publishDate) {
            showResult(false, 'This announcement has no valid publish date. Edit it and set one first.');
            return;
        }

        setPinningId(announcement.announcementId);
        const result = await dispatch(
            updateAnnouncement(announcement.announcementId, buildAnnouncementFormData(values, { isUpdate: true }))
        );
        setPinningId(null);

        if (result.ok) reload();
        else showResult(false, result.error || 'Failed to update the announcement.');
    };

    // ── Archive (soft delete) ─────────────────────────────────────────────────
    const confirmArchive = async () => {
        if (!archiveTarget || deleteAnnouncementState.loading) return;
        const target = archiveTarget;

        const result = await dispatch(deleteAnnouncement(target.announcementId));
        setArchiveTarget(null);

        if (result.ok) showResult(true, result.message || `"${target.title}" was archived.`);
        else showResult(false, result.error || 'Failed to archive the announcement.');
    };

    return (
        <>
            <hr className="border-t-1 border-solid border-gray-400 my-6" />

            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-2xl font-bold text-black flex items-center gap-2">
                        <Megaphone className="w-6 h-6 text-green-600" />
                        News &amp; Announcements
                    </h2>
                    {canPost && (
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-sm"
                        >
                            <Plus className="w-4 h-4" />
                            New Announcement
                        </button>
                    )}
                </div>

                <AnnouncementFeedComponent
                    limit={DASHBOARD_LIMIT}
                    canManage={canPost}
                    onEdit={openEdit}
                    onTogglePin={handleTogglePin}
                    onArchive={setArchiveTarget}
                    pinningId={pinningId}
                />
            </div>

            {canPost && (
                <>
                    {/* Create / edit */}
                    <AnnouncementFormModalComponent
                        isOpen={formOpen}
                        onClose={closeForm}
                        editing={editing}
                        onSaved={handleSaved}
                    />

                    {/* Archive confirmation */}
                    <ModalComponent
                        isOpen={Boolean(archiveTarget)}
                        onClose={() => !deleteAnnouncementState.loading && setArchiveTarget(null)}
                        title={<span className="text-red-600">Archive Announcement</span>}
                        body={
                            <div className="space-y-2">
                                <p>
                                    Archive <span className="font-semibold">"{archiveTarget?.title}"</span>?
                                </p>
                                <p className="text-sm text-gray-500">It will no longer show on the dashboards.</p>
                            </div>
                        }
                        buttons={[
                            {
                                label: deleteAnnouncementState.loading ? 'Archiving...' : 'Archive',
                                type: 'red',
                                onClick: confirmArchive,
                                closeOnClick: false,
                            },
                            { label: 'Cancel', type: 'blue', onClick: () => setArchiveTarget(null), closeOnClick: false },
                        ]}
                    />
                </>
            )}

            {/* Result of a save, pin or archive */}
            <ModalComponent
                isOpen={resultModal.isOpen}
                onClose={() => setResultModal((prev) => ({ ...prev, isOpen: false }))}
                title={<span className={resultModal.ok ? 'text-green-700' : 'text-red-600'}>{resultModal.ok ? 'Success' : 'Failed'}</span>}
                body={resultModal.message}
                buttons={[{ label: 'OK', type: resultModal.ok ? 'green' : 'red' }]}
            />
        </>
    );
};

export default AnnouncementDashboardWidget;
