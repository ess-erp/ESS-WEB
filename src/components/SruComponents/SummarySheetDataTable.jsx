import { useEffect, useState, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import GreenBtn from "../ButtonsComponents/GreenBtn";
import BlueBtn from "../ButtonsComponents/BlueBtn";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import SchoolYearDropdown from "../ButtonsComponents/SchoolYearDropdown";
import { Download, X } from "lucide-react";
import {
    fetchGenerateSummarySheetData,
    fetchSectionListByLevelIdData,
} from "../../states/SruState/Action";
import {
    fetchDivisionData,
    fetchLevelData,
} from "../../states/OnlineApplicationState/Action";

const FILTER_BY_GRADES_LIST = [
    { value: "grades", label: "Grades" },
    { value: "ecqms", label: "ECQ-Ms" },
    { value: "all", label: "Select All" }
];

const GRADE_FORMAT_LIST = [
    { value: "numeric", label: "Numeric Grade" },
    { value: "letter", label: "Letter Grade" }
];

const SummarySheetDataTable = () => {
    const dispatch = useDispatch();
    const pdfSectionRef = useRef(null);

    // Generate summary sheet state (for PDF)
    const generateSummarySheetState = useSelector((state) => state.sru?.generateSummarySheetState || {});
    const pdfData = generateSummarySheetState.data?.PdfBase64 || null;
    const pdfLoading = generateSummarySheetState.loading || false;

    // The PDF preview stays hidden until the user generates a report on this visit
    const [showPdf, setShowPdf] = useState(false);
    const [generateError, setGenerateError] = useState("");

    // Divisions are needed by the form, which is always visible now
    useEffect(() => {
        dispatch(fetchDivisionData());
    }, [dispatch]);

    // --- Filter Toggles ---
    const [enableLevel, setEnableLevel] = useState(false);
    const [enableSection, setEnableSection] = useState(false);
    const [enableFilterByGrades, setEnableFilterByGrades] = useState(false);
    const [enableGradeFormat, setEnableGradeFormat] = useState(false);

    // --- Selected Values ---
    const [selectedDivision, setSelectedDivision] = useState(null);
    const [selectedLevel, setSelectedLevel] = useState(null);
    const [selectedSection, setSelectedSection] = useState(null);
    const [selectedCalendarId, setSelectedCalendarId] = useState(""); // School calendar (CalendarId)
    const [selectedFilterByGrades, setSelectedFilterByGrades] = useState(null);
    const [selectedGradeFormat, setSelectedGradeFormat] = useState(null);
    const [sectionList, setSectionList] = useState([]);

    // Selectors
    const divisionData = useSelector((state) => state.online?.divisionState?.data || []);
    const levelData = useSelector((state) => state.online?.levelState?.data || []);

    // Option Lists
    const divisionList = useMemo(() => {
        if (!divisionData.length) return [];
        return divisionData.map(item => ({ value: item.DivId, label: item.DivName }));
    }, [divisionData]);

    const levelList = useMemo(() => {
        if (!levelData.length) return [];
        // Levels are already filtered by Division from the API call
        return levelData.map(item => ({ value: item.LevelId, label: item.LevelName }));
    }, [levelData]);

    const scrollToPdf = () => {
        // Wait for the preview to render before scrolling to it
        setTimeout(() => pdfSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    };

    const handleGenerate = async () => {
        if (pdfLoading) return;

        if (!selectedCalendarId || !selectedDivision) {
            setGenerateError("Please select a School Year and Division.");
            return;
        }

        const payload = {
            calendarId: Number(selectedCalendarId),
            divId: selectedDivision?.value ?? 0,
            levelId: selectedLevel?.value ?? 0,
            term: "",
            sectionId: selectedSection?.value ?? 0,
            filterByGrades: selectedFilterByGrades?.value ?? "",
            gradeFormat: selectedGradeFormat?.value ?? ""
        };

        setGenerateError("");
        setShowPdf(true);
        scrollToPdf();

        const result = await dispatch(fetchGenerateSummarySheetData(payload));

        if (!result.ok) {
            setGenerateError(result.error || "Failed to generate the summary sheet.");
        }
    };

    const handleResetFilters = () => {
        setEnableLevel(false);
        setEnableSection(false);
        setEnableFilterByGrades(false);
        setEnableGradeFormat(false);

        setSelectedDivision(null);
        setSelectedLevel(null);
        setSelectedSection(null);
        setSelectedCalendarId("");
        setSelectedFilterByGrades(null);
        setSelectedGradeFormat(null);
        setSectionList([]);
        setGenerateError("");
    };

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = `data:application/pdf;base64,${pdfData}`;
        link.download = `Summary_Sheet_${new Date().getTime()}.pdf`;
        link.click();
    };

    // Helper for placeholder state UI
    const getPlaceholder = (isEnabled, selectedVal, labelName) => {
        if (!isEnabled) return "Disabled";
        if (selectedVal?.value === "ALL") return "All Selected";
        return `-- Select ${labelName} --`;
    };

    const handleDivisionChange = async (divisionValue) => {
        setSelectedDivision(divisionValue);
        setSelectedLevel(null); // Reset level when division changes
        setSectionList([]);
        setSelectedSection(null);

        if (divisionValue && divisionValue.value) {
            // Fetch levels for the selected division
            await dispatch(fetchLevelData(divisionValue.value));
        }
    };

    const handleLevelChange = async (data) => {
        const levelId = data?.value;

        // Reset section selection when Level changes
        setSelectedSection(null);

        if (!levelId || levelId === "ALL") {
            setSectionList([]);
            return;
        }

        const res = await dispatch(fetchSectionListByLevelIdData(levelId));
        if (res?.ok && Array.isArray(res.data)) {
            // Map raw backend keys (SectionId, SectionName) into { value, label }
            setSectionList([
                { value: "ALL", label: "Select All" },
                ...res.data.map((item) => ({
                    value: item.SectionId,
                    label: item.SectionName,
                }))
            ]);
        } else {
            setSectionList([]);
        }
    };

    useEffect(() => {
        if (!enableLevel) {
            setSectionList([]);
            setSelectedSection(null);
        }
    }, [enableLevel]);

    const checkboxClass = "w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer";
    const toggleLabelClass = "flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer select-none";

    return (
        <div className="space-y-4">
            {/* ── Generate Form ─────────────────────────────────────────────── */}
            <div className="bg-white rounded-lg shadow border border-gray-200">
                <div className="px-4 py-3 border-b">
                    <h3 className="text-lg font-bold text-green-600">Generate Summary Sheet</h3>
                </div>

                <div className="p-4 space-y-6">
                    {/* ROW 1: School Year, Division, Level */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                        <div className="flex flex-col space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                                School Year <span className="text-red-500">*</span>
                            </label>
                            <SchoolYearDropdown
                                value={selectedCalendarId}
                                onChange={(e) => setSelectedCalendarId(e.target.value)}
                                includeAll={false}
                                className="w-full min-h-[38px] px-3 py-2 border border-gray-300 rounded bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                                Division <span className="text-red-500">*</span>
                            </label>
                            <SearchableSelect
                                options={divisionList}
                                value={selectedDivision}
                                onChange={handleDivisionChange}
                                placeholder="Select Division"
                                isDisabled={false}
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label className={toggleLabelClass}>
                                <input
                                    type="checkbox"
                                    checked={enableLevel}
                                    onChange={(e) => {
                                        setEnableLevel(e.target.checked);
                                        if (!e.target.checked) setSelectedLevel(null);
                                    }}
                                    className={checkboxClass}
                                />
                                <span>Filter by Level</span>
                            </label>
                            <SearchableSelect
                                options={enableLevel ? levelList : []}
                                value={selectedLevel}
                                onChange={(val) => {
                                    setSelectedLevel(val);
                                    handleLevelChange(val);
                                }}
                                placeholder={getPlaceholder(enableLevel, selectedLevel, "Level")}
                                isDisabled={!enableLevel || !selectedDivision}
                            />
                        </div>
                    </div>

                    {/* ROW 2: Section, Filter By Grades, Grade Format */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                        <div className="flex flex-col space-y-2">
                            <label className={toggleLabelClass}>
                                <input
                                    type="checkbox"
                                    checked={enableSection}
                                    onChange={(e) => {
                                        setEnableSection(e.target.checked);
                                        if (!e.target.checked) setSelectedSection(null);
                                    }}
                                    className={checkboxClass}
                                />
                                <span>Filter by Section</span>
                            </label>
                            <SearchableSelect
                                options={enableSection ? sectionList : []}
                                value={selectedSection}
                                onChange={setSelectedSection}
                                placeholder={getPlaceholder(enableSection, selectedSection, "Section")}
                                isDisabled={!enableSection || !enableLevel}
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label className={toggleLabelClass}>
                                <input
                                    type="checkbox"
                                    checked={enableFilterByGrades}
                                    onChange={(e) => {
                                        setEnableFilterByGrades(e.target.checked);
                                        if (!e.target.checked) setSelectedFilterByGrades(null);
                                    }}
                                    className={checkboxClass}
                                />
                                <span>Filter by Grades or ECQ-Ms</span>
                            </label>
                            <SearchableSelect
                                options={enableFilterByGrades ? FILTER_BY_GRADES_LIST : []}
                                value={selectedFilterByGrades}
                                onChange={setSelectedFilterByGrades}
                                placeholder={getPlaceholder(enableFilterByGrades, selectedFilterByGrades, "Filter Type")}
                                isDisabled={!enableFilterByGrades}
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label className={toggleLabelClass}>
                                <input
                                    type="checkbox"
                                    checked={enableGradeFormat}
                                    onChange={(e) => {
                                        setEnableGradeFormat(e.target.checked);
                                        if (!e.target.checked) setSelectedGradeFormat(null);
                                    }}
                                    className={checkboxClass}
                                />
                                <span>Filter by Grade Format</span>
                            </label>
                            <SearchableSelect
                                options={enableGradeFormat ? GRADE_FORMAT_LIST : []}
                                value={selectedGradeFormat}
                                onChange={setSelectedGradeFormat}
                                placeholder={getPlaceholder(enableGradeFormat, selectedGradeFormat, "Grade Format")}
                                isDisabled={!enableGradeFormat}
                            />
                        </div>
                    </div>

                    {generateError && (
                        <p className="text-sm text-red-600">{generateError}</p>
                    )}

                    {/* Form actions */}
                    <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
                        <BlueBtn label="Reset" onClick={handleResetFilters} disabled={pdfLoading} />
                        <GreenBtn
                            label={pdfLoading ? "Generating..." : "Generate Summary Sheet"}
                            onClick={handleGenerate}
                        />
                    </div>
                </div>
            </div>

            {/* ── PDF Preview ───────────────────────────────────────────────── */}
            {showPdf && (
                <div ref={pdfSectionRef} className="bg-white rounded-lg shadow border border-gray-200 scroll-mt-4">
                    <div className="px-4 py-3 border-b flex items-center justify-between">
                        <h3 className="text-lg font-bold text-green-600">Summary Sheet Report PDF</h3>
                        <div className="flex items-center gap-2">
                            {pdfData && !pdfLoading && (
                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 border border-blue-600 rounded hover:bg-blue-50"
                                >
                                    <Download size={16} /> Download
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setShowPdf(false)}
                                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
                                title="Close preview"
                            >
                                <X size={18} />
                            </button>
                        </div>
                    </div>
                    <div className="p-4">
                        {pdfLoading ? (
                            <div className="flex items-center justify-center h-[600px]">
                                <div className="text-center">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                                    <p className="text-gray-600">Generating PDF...</p>
                                </div>
                            </div>
                        ) : pdfData && !generateError ? (
                            <iframe
                                src={`data:application/pdf;base64,${pdfData}`}
                                className="w-full h-[800px] border border-gray-300 rounded"
                                title="Summary Sheet PDF"
                            />
                        ) : (
                            <div className="flex items-center justify-center h-[200px]">
                                <p className="text-gray-500">{generateError || "No PDF data available"}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SummarySheetDataTable;
