import { useSelector, useDispatch } from "react-redux";
import { useEffect, useRef } from "react";
import NotificationToast from "../components/SharedComponents/NotificationToast";
import { hideToast } from "../states/NotificationState/Action";
import notificationSound from "../../public/assets/soundEffects/notification-sounds.wav";

const GlobalToastHandler = () => {
    const dispatch = useDispatch();

    const toastData = useSelector(
        (state) => state.notification.toastData
    );
    const audioRef = useRef(new Audio(notificationSound));
    // Each new notification replaces the old pop-up: a new key closes the old one and shows the latest fresh
    const toastKey = useSelector((state) => state.notification.toastSeq || 0);
    // Browsers block sound until the user interacts with the page. On the first click or key press,
    // play the sound muted once so every later pop-up (chat messages included) can play it.
    useEffect(() => {
        const audio = audioRef.current;
        const unlock = () => {
            audio.muted = true;
            audio.play().then(() => {
                audio.pause();
                audio.currentTime = 0;
                audio.muted = false;
            }).catch(() => { audio.muted = false; });
            window.removeEventListener("pointerdown", unlock);
            window.removeEventListener("keydown", unlock);
        };
        window.addEventListener("pointerdown", unlock);
        window.addEventListener("keydown", unlock);
        return () => {
            window.removeEventListener("pointerdown", unlock);
            window.removeEventListener("keydown", unlock);
        };
    }, []);

    useEffect(() => {
        if (!toastKey || toastData.length === 0) return;

        // Play the notification sound for every new pop-up (system notices and chat messages)
        audioRef.current.muted = false;
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((err) => {
            console.log("Audio play blocked until user clicks somewhere first:", err);
        });

        // Optional: Auto-hide toast after 7 seconds
        // const timer = setTimeout(() => {
        //     dispatch(hideToast());
        // }, 7000);

        // return () => clearTimeout(timer);
    }, [toastKey, dispatch]);

    if (toastData.length === 0) return null;

    return <NotificationToast key={toastKey} toastData={toastData} />;
};

export default GlobalToastHandler;