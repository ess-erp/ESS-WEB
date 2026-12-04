import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertCircle, Archive, ChevronDown, ChevronUp, Megaphone, Paperclip, Pencil, Pin, PinOff } from 'lucide-react';
import {
    fetchAnnouncements,
    markAnnouncementRead,
} from '../../states/SharedState/Action';
import {
    fmtDateTime,
    fmtFileSize,
    getAnnouncementStatus,
    getAttachmentUrl,
    isImageAttachment,
    isVisibleAnnouncement,
    parseApiDate,
    sortAnnouncements,
} from '../../utils/announcementUtils';

const MAX_ROLE_CHIPS = 4;

const STATUS_BADGE = {
    SCHEDULED: { label: 'Scheduled', className: 'bg-yellow-100 text-yellow-700' },
    EXPIRED: { label: 'Expired', className: 'bg-gray-100 text-gray-600' },
};

// Who the announcement is for: "Everyone" or the first few role names
const AudienceChips = ({ announcement }) => {
    if (announcement.isPublicToAll) {
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">Everyone</span>;
    }
    const roles = announcement.targetRoles || [];
    const shown = roles.slice(0, MAX_ROLE_CHIPS);
    return (
        <>
            {shown.map((role) => (
                <span key={role.userRoleId} className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                    {role.userRoleName}
                </span>
            ))}
            {roles.length > MAX_ROLE_CHIPS && (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                    +{roles.length - MAX_ROLE_CHIPS} more
                </span>
            )}
        </>
    );
};

// Attachments: images get a thumbnail, everything opens in a new tab (the browser previews PDFs or downloads)
const AttachmentList = ({ attachments }) => {
    if (!attachments?.length) return null;
    return (
        <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-green-600" />
                Attachments ({attachments.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {attachments.map((file) => {
                    const url = getAttachmentUrl(file.filePath);
                    return (
                        <a
                            key={file.announcementAttachmentId}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                            {isImageAttachment(file) ? (
                                <img src={url} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0" loading="lazy" />
                            ) : (
                                <div className="w-10 h-10 rounded bg-white border border-gray-200 flex items-center justify-center flex-shrink-0">
                                    <Paperclip className="w-4 h-4 text-green-600" />
                                </div>
                            )}
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-gray-800 truncate">{file.fileName}</p>
                                <p className="text-xs text-gray-500">{fmtFileSize(file.fileSizeBytes)}</p>
                            </div>
                        </a>
                    );
                })}
            </div>
        </div>
    );
};

// The announcement board, shown on the module dashboards.
//   limit        show only the first N, with a "Show all" button for the rest
//   canManage    show Edit, Pin / Unpin and Archive on each announcement (HR, SRU, Super Admin only)
//   onEdit, onTogglePin, onArchive   called with the announcement; pinningId disables pin while one is saving
const AnnouncementFeedComponent = ({
    limit = null,
    canManage = false,
    onEdit,
    onTogglePin,
    onArchive,
    pinningId = null,
}) => {
    const dispatch = useDispatch();

    const { announcementsState = { loading: false, data: [], error: '' } } = useSelector((state) => state.shared || {});

    const [expandedId, setExpandedId] = useState(null);
    const [showAll, setShowAll] = useState(false);
    const markingRef = useRef(new Set()); // IDs whose "read" request is already on its way

    useEffect(() => {
        dispatch(fetchAnnouncements());
    }, [dispatch]);

    const announcements = useMemo(
        () => sortAnnouncements(announcementsState.data.filter(isVisibleAnnouncement)),
        [announcementsState.data]
    );
    const hasMore = Boolean(limit) && announcements.length > limit;
    const visibleAnnouncements = limit && !showAll ? announcements.slice(0, limit) : announcements;

    // Opening an unread announcement marks it read (once)
    const handleToggle = (announcement) => {
        const id = announcement.announcementId;
        const opening = expandedId !== id;
        setExpandedId(opening ? id : null);

        if (opening && !announcement.isRead && !markingRef.current.has(id)) {
            markingRef.current.add(id);
            dispatch(markAnnouncementRead(id)).then((result) => {
                if (!result.ok) markingRef.current.delete(id); // try again the next time it is opened
            });
        }
    };

    return (
        <div className="space-y-4">
            {announcementsState.error && (
                <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                    <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        Couldn't load announcements. {announcementsState.error}
                    </span>
                    <button type="button" onClick={() => dispatch(fetchAnnouncements())} className="font-semibold underline hover:text-red-800">
                        Retry
                    </button>
                </div>
            )}

            {announcementsState.loading && announcements.length === 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-sm text-gray-500">Loading announcements...</div>
            )}

            {!announcementsState.loading && !announcementsState.error && announcements.length === 0 && (
                <div className="bg-white rounded-xl border border-gray-200 py-12 text-center">
                    <Megaphone className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No announcements yet</p>
                </div>
            )}

            {visibleAnnouncements.map((announcement) => {
                const id = announcement.announcementId;
                const isExpanded = expandedId === id;
                const status = getAnnouncementStatus(announcement);
                const statusBadge = STATUS_BADGE[status];
                const pinning = pinningId === id;

                return (
                    <article
                        key={id}
                        className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
                            announcement.isPinned ? 'border-green-300' : 'border-gray-200'
                        } ${!announcement.isRead ? 'ring-1 ring-blue-200' : ''}`}
                    >
                        <div className="flex items-start">
                            <button
                                type="button"
                                onClick={() => handleToggle(announcement)}
                                aria-expanded={isExpanded}
                                className="flex-1 min-w-0 text-left p-5 hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                            {announcement.isPinned && (
                                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700">
                                                    <Pin className="w-3.5 h-3.5" /> Pinned
                                                </span>
                                            )}
                                            {!announcement.isRead && (
                                                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700">New</span>
                                            )}
                                            {statusBadge && (
                                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge.className}`}>{statusBadge.label}</span>
                                            )}
                                        </div>
                                        <h3 className={`text-base text-gray-900 break-words ${announcement.isRead ? 'font-semibold' : 'font-bold'}`}>
                                            {announcement.title}
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-1">
                                            {announcement.createdByName ? `${announcement.createdByName} · ` : ''}
                                            {fmtDateTime(parseApiDate(announcement.publishDate))}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                            <AudienceChips announcement={announcement} />
                                            {announcement.attachments?.length > 0 && (
                                                <span className="inline-flex items-center gap-1 text-xs text-gray-500 ml-1">
                                                    <Paperclip className="w-3.5 h-3.5" /> {announcement.attachments.length}
                                                </span>
                                            )}
                                        </div>
                                        {!isExpanded && (
                                            <p className="text-sm text-gray-600 mt-3 line-clamp-2 whitespace-pre-wrap">{announcement.content}</p>
                                        )}
                                    </div>
                                    {isExpanded ? (
                                        <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
                                    ) : (
                                        <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />
                                    )}
                                </div>
                            </button>

                            {/* Only HR, SRU and Super Admin get these (the dashboard widget passes canManage) */}
                            {canManage && (
                                <div className="flex items-center gap-0.5 pr-3 pt-4 flex-shrink-0">
                                    {onEdit && (
                                        <button
                                            type="button"
                                            onClick={() => onEdit(announcement)}
                                            className="text-blue-600 hover:text-blue-800 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                                            title="Edit"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                    )}
                                    {onTogglePin && (
                                        <button
                                            type="button"
                                            onClick={() => onTogglePin(announcement)}
                                            disabled={Boolean(pinningId)}
                                            className="text-green-600 hover:text-green-800 p-2 rounded-lg hover:bg-green-50 transition-colors disabled:opacity-50"
                                            title={announcement.isPinned ? 'Unpin' : 'Pin to top'}
                                        >
                                            {pinning ? (
                                                <span className="text-xs">...</span>
                                            ) : announcement.isPinned ? (
                                                <PinOff className="w-4 h-4" />
                                            ) : (
                                                <Pin className="w-4 h-4" />
                                            )}
                                        </button>
                                    )}
                                    {onArchive && (
                                        <button
                                            type="button"
                                            onClick={() => onArchive(announcement)}
                                            className="text-red-600 hover:text-red-800 p-2 rounded-lg hover:bg-red-50 transition-colors"
                                            title="Archive"
                                        >
                                            <Archive className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {isExpanded && (
                            <div className="px-5 pb-5">
                                <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap break-words">{announcement.content}</p>
                                {announcement.expiryDate && (
                                    <p className="text-xs text-gray-500 mt-3">Valid until {fmtDateTime(parseApiDate(announcement.expiryDate))}</p>
                                )}
                                <AttachmentList attachments={announcement.attachments} />
                            </div>
                        )}
                    </article>
                );
            })}

            {hasMore && (
                <div className="text-center">
                    <button
                        type="button"
                        onClick={() => setShowAll((value) => !value)}
                        className="text-sm font-semibold text-green-700 hover:text-green-800 hover:underline"
                    >
                        {showAll ? 'Show fewer' : `Show all ${announcements.length} announcements`}
                    </button>
                </div>
            )}
        </div>
    );
};

export default AnnouncementFeedComponent;
