import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, RotateCcw, Save, Upload, VideoOff } from "lucide-react";
import { saveIdCardPhoto } from "../../states/SruState/Action";

// Square (1:1) ID photo, 600 x 600 JPEG. The preview box uses object-fit: cover + zoom, and the capture
// crops the same centered square, so what you see in the box is what gets saved.
const OUT = 600;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;   // the original file; it is shrunk to 600 x 600 before upload

const cameraError = (err) => {
    switch (err?.name) {
        case "NotAllowedError":
        case "SecurityError":
            return "Camera permission was blocked. Allow the camera from the icon in the browser's address bar, or use Upload Photo.";
        case "NotFoundError":
        case "OverconstrainedError":
            return "No camera was found. Connect a camera or use Upload Photo.";
        case "NotReadableError":
            return "The camera is being used by another app (Zoom, Teams, etc.). Close it and try again.";
        default:
            return `The camera could not be opened${err?.message ? `: ${err.message}` : ""}. Use Upload Photo instead.`;
    }
};

const cropToBlob = (el, srcW, srcH, zoom) => new Promise((resolve, reject) => {
    if (!srcW || !srcH) { reject(new Error("The camera is not ready yet.")); return; }
    const side = Math.min(srcW, srcH) / zoom;
    const canvas = document.createElement("canvas");
    canvas.width = OUT; canvas.height = OUT;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(el, (srcW - side) / 2, (srcH - side) / 2, side, side, 0, 0, OUT, OUT);
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The photo could not be created."))), "image/jpeg", 0.92);
});

const btn = "flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg disabled:opacity-40 disabled:cursor-not-allowed";

const StudentIdPhotoCaptureComponent = ({ student, calendarId, currentPhoto, onSaved, onError }) => {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const fileRef = useRef(null);
    const uploadImgRef = useRef(null);
    const [devices, setDevices] = useState([]);
    const [deviceId, setDeviceId] = useState("");
    const [cameraOn, setCameraOn] = useState(false);
    const [opening, setOpening] = useState(false);
    const [error, setError] = useState("");
    const [zoom, setZoom] = useState(1);
    const [upload, setUpload] = useState(null);       // { url } uploaded file shown in the box
    const [captured, setCaptured] = useState(null);   // { blob, url, source }
    const [saving, setSaving] = useState(false);
    const supported = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

    const stopCamera = useCallback(() => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setCameraOn(false);
    }, []);

    const openCamera = useCallback(async (id) => {
        if (!supported) { setError("This browser cannot use the camera here (the page must be opened over HTTPS). Use Upload Photo instead."); return; }
        setOpening(true); setError("");
        stopCamera();
        try {
            const video = id
                ? { deviceId: { exact: id }, width: { ideal: 1280 }, height: { ideal: 720 } }
                : { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } };
            const stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
            streamRef.current = stream;
            setUpload(null); setCaptured(null);
            setCameraOn(true);
            // Device names are only available after permission is granted
            const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
            setDevices(list);
            setDeviceId(stream.getVideoTracks()[0]?.getSettings()?.deviceId || id || "");
        } catch (err) {
            setError(cameraError(err));
        } finally {
            setOpening(false);
        }
    }, [supported, stopCamera]);

    // Attach the stream once the <video> is on screen
    useEffect(() => {
        if (cameraOn && videoRef.current && streamRef.current && videoRef.current.srcObject !== streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            videoRef.current.play().catch(() => undefined);
        }
    }, [cameraOn, captured]);

    useEffect(() => () => stopCamera(), [stopCamera]);
    useEffect(() => () => { if (captured?.url) URL.revokeObjectURL(captured.url); }, [captured]);
    useEffect(() => () => { if (upload?.url) URL.revokeObjectURL(upload.url); }, [upload]);

    const capture = async () => {
        try {
            if (upload) {
                const img = uploadImgRef.current;
                const blob = await cropToBlob(img, img.naturalWidth, img.naturalHeight, zoom);
                setCaptured({ blob, url: URL.createObjectURL(blob), source: "UPLOAD" });
            } else {
                const v = videoRef.current;
                const blob = await cropToBlob(v, v.videoWidth, v.videoHeight, zoom);
                setCaptured({ blob, url: URL.createObjectURL(blob), source: "CAMERA" });
            }
        } catch (err) {
            setError(err.message);
        }
    };

    const pickFile = (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!["image/jpeg", "image/png"].includes(file.type)) { setError("Choose a JPG or PNG photo."); return; }
        if (file.size > MAX_UPLOAD_BYTES) { setError("The photo must be 15 MB or smaller."); return; }
        stopCamera();
        setError(""); setCaptured(null); setZoom(1);
        setUpload({ url: URL.createObjectURL(file) });
    };

    const save = async () => {
        if (!captured || saving) return;
        setSaving(true);
        const res = await saveIdCardPhoto(student.StudentId, captured.blob, captured.source, calendarId);
        setSaving(false);
        if (res.ok) { stopCamera(); setCaptured(null); setUpload(null); onSaved?.(res.data); }
        else onError?.(res.message);
    };

    const live = cameraOn || !!upload;
    const zoomStyle = { transform: `scale(${zoom})`, transformOrigin: "center" };

    return (
        <div className="grid md:grid-cols-[320px_1fr] gap-5 text-left">
            <div>
                <div className="relative w-[320px] h-[320px] max-w-full rounded-xl overflow-hidden bg-gray-900 border-2 border-green-600">
                    {captured ? (
                        <img src={captured.url} alt="Captured" className="w-full h-full object-cover" />
                    ) : cameraOn ? (
                        <video ref={videoRef} muted playsInline className="w-full h-full object-cover" style={zoomStyle} />
                    ) : upload ? (
                        <img ref={uploadImgRef} src={upload.url} alt="Uploaded" className="w-full h-full object-cover" style={zoomStyle} />
                    ) : currentPhoto ? (
                        <img src={currentPhoto} alt="Current" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                            <VideoOff size={36} /><span className="text-xs">No photo yet</span>
                        </div>
                    )}
                    {live && !captured && (
                        // Face guide: keep the face inside the oval, shoulders at the bottom edge
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <div className="w-[52%] h-[66%] -mt-[6%] rounded-[50%] border-2 border-dashed border-white/80" />
                        </div>
                    )}
                    {captured && <span className="absolute top-2 left-2 text-[11px] font-semibold bg-green-600 text-white px-2 py-0.5 rounded">Preview 600 × 600</span>}
                    {!live && !captured && currentPhoto && <span className="absolute top-2 left-2 text-[11px] font-semibold bg-gray-800/80 text-white px-2 py-0.5 rounded">Current photo</span>}
                </div>
                {live && !captured && (
                    <label className="flex items-center gap-2 mt-3 text-xs text-gray-600">
                        Zoom
                        <input type="range" min="1" max="2.5" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-green-600" />
                        <span className="w-10 text-right">{zoom.toFixed(2)}×</span>
                    </label>
                )}
            </div>

            <div className="space-y-3 text-sm">
                <div className="bg-gray-50 rounded-lg p-3">
                    <p className="font-semibold">{student.FullName}</p>
                    <p className="text-xs text-gray-500">{student.StudentNumber} · {student.LevelName || "—"}{student.SectionName ? ` – ${student.SectionName}` : ""}</p>
                </div>

                {devices.length > 1 && (
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Camera</label>
                        <select className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg" value={deviceId} onChange={(e) => { setDeviceId(e.target.value); openCamera(e.target.value); }}>
                            {devices.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
                        </select>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                    <button type="button" className={`${btn} bg-green-600 text-white hover:bg-green-700`} disabled={opening || saving} onClick={() => openCamera(deviceId)}>
                        {opening ? <RefreshCw size={16} className="animate-spin" /> : <Camera size={16} />} {cameraOn ? "Restart Camera" : "Open Camera"}
                    </button>
                    <button type="button" className={`${btn} bg-gray-100 text-gray-700 hover:bg-gray-200`} disabled={saving} onClick={() => fileRef.current?.click()}>
                        <Upload size={16} /> Upload Photo
                    </button>
                    <button type="button" className={`${btn} bg-blue-600 text-white hover:bg-blue-700`} disabled={!live || !!captured || saving} onClick={capture}>
                        <Camera size={16} /> Capture Photo
                    </button>
                    <button type="button" className={`${btn} bg-yellow-500 text-white hover:bg-yellow-600`} disabled={!captured || saving} onClick={() => setCaptured(null)}>
                        <RotateCcw size={16} /> Retake
                    </button>
                    <button type="button" className={`${btn} col-span-2 bg-green-700 text-white hover:bg-green-800`} disabled={!captured || saving} onClick={save}>
                        {saving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />} {saving ? "Saving..." : "Save Photo"}
                    </button>
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={pickFile} />

                {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">{error}</p>}
                <ul className="text-xs text-gray-500 list-disc pl-4 space-y-0.5">
                    <li>Face the camera with a plain, light background and even lighting.</li>
                    <li>Keep the face inside the oval. Use Zoom to fill the square.</li>
                    <li>The photo is saved as a square 600 × 600 JPEG and replaces the current one.</li>
                </ul>
            </div>
        </div>
    );
};

export default StudentIdPhotoCaptureComponent;
