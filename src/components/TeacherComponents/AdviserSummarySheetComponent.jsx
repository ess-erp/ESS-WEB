import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Download, FileText } from "lucide-react";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    fetchGradeEncodingStatus,
    fetchMyAdvisorySections,
    generateMySummarySheet,
} from "../../states/TeacherState/Action";

const ordinal = (n) => {
    const suffix = n % 100 >= 11 && n % 100 <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th";
    return `${n}${suffix}`;
};
const termLabel = (n) => `${ordinal(n)} Term`;
const sectionLabel = (s) => [s.LevelName, s.SectionName].filter(Boolean).join(" - ");

// Adviser: Summary Sheet PDF of the adviser's own advisory section(s), to check the encoded grades.
// The API only serves sections where the user is the adviser (403 otherwise).
const AdviserSummarySheetComponent = () => {
    const dispatch = useDispatch();
    const encodingStatus = useSelector((state) => state.teacher.gradeEncodingStatusState?.data);

    const [sections, setSections] = useState([]);
    const [sectionsLoading, setSectionsLoading] = useState(true);
    const [sectionId, setSectionId] = useState("");
    const [termNo, setTermNo] = useState("");
    const [generating, setGenerating] = useState(false);
    const [pdfUrl, setPdfUrl] = useState("");
    const [isDraft, setIsDraft] = useState(false);
    const [fileName, setFileName] = useState("Summary_Sheet.pdf");
    const [warning, setWarning] = useState({ open: false, message: "" });

    useEffect(() => {
        dispatch(fetchGradeEncodingStatus());
    }, [dispatch]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const result = await dispatch(fetchMyAdvisorySections());
            if (cancelled) return;
            setSectionsLoading(false);
            if (result.ok) {
                setSections(result.data || []);
            } else {
                setWarning({ open: true, message: result.error || "Unable to load your advisory sections." });
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [dispatch]);

    // Terms of the school year; fall back to the usual three when the calendar has none yet
    const termOptions = useMemo(() => {
        const fromCalendar = encodingStatus?.CalendarTerms || [];
        return fromCalendar.length > 0 ? fromCalendar : [1, 2, 3];
    }, [encodingStatus]);

    // Default term: the latest open encoding term, else the calendar's current term, else the first one
    const defaultTerm = useMemo(() => {
        const open = encodingStatus?.OpenTerms || [];
        if (open.length > 0) return open[open.length - 1].Term;
        return encodingStatus?.CurrentTerm || termOptions[0];
    }, [encodingStatus, termOptions]);

    const selectedTerm = termNo === "" ? defaultTerm : Number(termNo);
    const selectedSectionId = sectionId !== "" ? sectionId : sections.length === 1 ? String(sections[0].SectionId) : "";

    // Release the Blob URL of the previous PDF
    useEffect(() => {
        return () => {
            if (pdfUrl) URL.revokeObjectURL(pdfUrl);
        };
    }, [pdfUrl]);

    const handleGenerate = async () => {
        if (!selectedSectionId) {
            setWarning({ open: true, message: "Select a section." });
            return;
        }
        setGenerating(true);
        const result = await dispatch(
            generateMySummarySheet({ Term: String(selectedTerm), SectionId: Number(selectedSectionId) })
        );
        setGenerating(false);
        if (!result.ok) {
            setWarning({ open: true, message: result.error || "Unable to generate the Summary Sheet." });
            return;
        }
        const base64 = result.data?.PdfBase64;
        if (!base64) {
            setWarning({ open: true, message: "The Summary Sheet has no PDF content." });
            return;
        }
        try {
            const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
            const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
            setPdfUrl(url);
            setIsDraft(Boolean(result.data?.IsDraft));
            const section = sections.find((s) => String(s.SectionId) === String(selectedSectionId));
            setFileName(`Summary_Sheet_${(section?.SectionName || "Section").replace(/\s+/g, "_")}_${termLabel(selectedTerm).replace(/\s+/g, "_")}.pdf`);
        } catch {
            setWarning({ open: true, message: "The Summary Sheet PDF could not be read." });
        }
    };

    const handleDownload = () => {
        if (!pdfUrl) return;
        const link = document.createElement("a");
        link.href = pdfUrl;
        link.download = fileName;
        link.click();
    };

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-end gap-4">
                <label className="flex flex-col text-sm font-medium text-gray-700 md:w-48">
                    Term
                    <select
                        className="mt-1 border border-gray-300 rounded-lg px-3 py-2 text-sm font-normal"
                        value={selectedTerm}
                        onChange={(e) => setTermNo(e.target.value)}
                        disabled={generating}
                    >
                        {termOptions.map((t) => (
                            <option key={t} value={t}>{termLabel(t)}</option>
                        ))}
                    </select>
                </label>
                <label className="flex flex-col text-sm font-medium text-gray-700 md:w-72">
                    Section
                    <select
                        className="mt-1 border border-gray-300 rounded-lg px-3 py-2 text-sm font-normal"
                        value={selectedSectionId}
                        onChange={(e) => setSectionId(e.target.value)}
                        disabled={generating || sectionsLoading}
                    >
                        {sections.length !== 1 && (
                            <option value="">{sectionsLoading ? "Loading..." : sections.length === 0 ? "No advisory section" : "-- Select Section --"}</option>
                        )}
                        {sections.map((s) => (
                            <option key={s.SectionId} value={s.SectionId}>{sectionLabel(s)}</option>
                        ))}
                    </select>
                </label>
                <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating || sectionsLoading || sections.length === 0}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <FileText size={16} />
                    {generating ? "Generating..." : "Generate"}
                </button>
                {pdfUrl && (
                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={generating}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg border border-green-600 text-green-700 text-sm font-semibold hover:bg-green-50 disabled:opacity-50"
                    >
                        <Download size={16} /> Download
                    </button>
                )}
            </div>

            {!sectionsLoading && sections.length === 0 && (
                <p className="mt-4 text-sm text-gray-500">You are not the adviser of any section in the active school year.</p>
            )}

            {pdfUrl && isDraft && (
                <p className="mt-4 text-sm text-amber-700 bg-amber-50 border border-amber-300 rounded px-3 py-2">
                    This Summary Sheet is a DRAFT: some grade sheets are not finalized yet.
                </p>
            )}

            <div className="mt-4">
                {generating ? (
                    <div className="flex items-center justify-center h-[300px]">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
                            <p className="text-gray-600 text-sm">Generating PDF...</p>
                        </div>
                    </div>
                ) : pdfUrl ? (
                    <iframe
                        src={pdfUrl}
                        className="w-full h-[800px] border border-gray-300 rounded"
                        title="Summary Sheet PDF"
                    />
                ) : null}
            </div>

            <ModalComponent
                isOpen={warning.open}
                onClose={() => setWarning({ open: false, message: "" })}
                title="Warning"
                body={<p className="text-sm text-gray-700">{warning.message}</p>}
                buttons={[{ label: "OK", type: "red", onClick: () => setWarning({ open: false, message: "" }) }]}
            />
        </div>
    );
};

export default AdviserSummarySheetComponent;
