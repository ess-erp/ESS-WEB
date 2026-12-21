import React from 'react';
import { BellRing, X } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  fetchUpdateNotificationStatusData,
  hideToast,
} from "../../states/NotificationState/Action";
import { NOTIFICATION_TYPES } from "../../GlobalFunction/notificationTypes";

// Every registered type gets its link (action.url) from SignalRListener, built from notificationTypes.js.

const NotificationToast = ({ toastData }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const plainText = typeof toastData === 'string'
    ? toastData
    : toastData?.Message || toastData?.message || "New notification received";

  const appId = toastData?.AppId || toastData?.appId;

  const typeOfNotification = toastData?.TypeOfNotification || toastData?.typeOfNotification;

  // New types (see notificationTypes.js): the page for this user's role, built by SignalRListener
  const notificationId = toastData?.NotificationId ?? toastData?.notificationId;
  const actionUrl = toastData?.action?.url;
  // Chat messages: show the sender and open the conversation (the message text is not shown)
  const isChat = toastData?.kind === "CHAT" || String(actionUrl || "").startsWith("/chat");
  const senderName = toastData?.senderName || toastData?.title || "Someone";
  const initials = senderName.split(/\s+/).filter(Boolean).map((w) => w[0]).filter((c) => /[A-Za-z]/.test(c)).slice(0, 2).join("").toUpperCase() || "?";
  const hasActionLink = Boolean((NOTIFICATION_TYPES[typeOfNotification] || isChat) && actionUrl);

  const handleToastClick = () => {
    // Registered types: mark read, then open the page
    if (hasActionLink) {
      if (notificationId) dispatch(fetchUpdateNotificationStatusData(notificationId));
      dispatch(hideToast());
      navigate(actionUrl);
      return;
    }

    // Old toasts without a link: an online application opens its form (the AppId came with the toast)
    if (typeOfNotification === "StudentOnlineApp" && appId) {
      if (notificationId) dispatch(fetchUpdateNotificationStatusData(notificationId));
      navigate(`/admission/studentappform?AppId=${appId}`);
    }

  };

  // X button: closes the toast without opening the notification (the click must not reach the toast link)
  const handleClose = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(hideToast());
  };

  // Determine if notification is clickable
  const isClickable = hasActionLink || (typeOfNotification === "StudentOnlineApp" && Boolean(appId));

  return (
    <div className="fixed top-4 right-4 z-[9999] pointer-events-none">
      <a
        onClick={handleToastClick}
        // 🪄 Added interactivity styles if clickable: cursor-pointer, hover scales, active states
        className={`animate-slide-down pointer-events-auto flex items-center gap-3 bg-white border border-gray-100 px-5 py-4 rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.08)] min-w-[320px] max-w-[450px] transition-all duration-200
                    ${isClickable
            ? 'cursor-pointer hover:shadow-[0_12px_40px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]'
            : ''
          }`}
      >

        {/* Visual Icon Alert Accent */}
        {isChat ? (
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-green-600 text-white text-sm font-semibold shrink-0">
            {initials}
          </div>
        ) : (
          <div className="flex items-center justify-center bg-blue-50 text-blue-600 rounded-lg p-2 shrink-0">
            <BellRing className="w-5 h-5 animate-bounce" style={{ animationDuration: '2s' }} />
          </div>
        )}

        {/* Main Notification Content */}
        <div className="flex flex-col flex-1">
          <div className="flex items-center justify-between gap-2">
            {isChat ? (
              <span className="text-sm font-semibold text-gray-800 truncate">{senderName}</span>
            ) : (
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                System Notice
              </span>
            )}
            <div className="flex items-center gap-1.5">
              {/* Little helper tag to clue the user in */}
              {isClickable && (
                <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-medium">
                  Click to View
                </span>
              )}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close notification"
                title="Close"
                className="p-1 -mr-2 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className={`text-sm mt-0.5 line-clamp-2 ${isChat ? "text-gray-500" : "font-medium text-gray-800"}`}>
            {plainText}
          </p>
        </div>
      </a>
    </div>
  );
};

export default NotificationToast;