import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import GreenBtn from "../ButtonsComponents/GreenBtn";
import BlueBtn from "../ButtonsComponents/BlueBtn";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import SchoolYearDropdown from "../ButtonsComponents/SchoolYearDropdown";
import {
    fetchDivisionData,
    fetchLevelData,
} from "../../states/AdmissionState/Action";
import { fetchSectionListByLevelIdData } from "../../states/SruState/Action";

const HonorListReportComponent = () => {
    const dispatch = useDispatch();

    // ── Redux state ──────────────────────────────────────────────────────────
    const divisionState = useSelector((state) => state.admission?.divisionState || {});
    const levelState = useSelector((state) => state.admission?.levelState || {});

    // ── Filter toggles ───────────────────────────────────────────────────────
    const [enableLevel, setEnableLevel] = useState(false);
    const [enableSection, setEnableSection] = useState(false);

    // ── Selected values ──────────────────────────────────────────────────────
    const [selectedCalendarId, setSelectedCalendarId] = useState("");
    const [selectedDivision, setSelectedDivision] = useState(null);
    const [selectedLevel, setSelectedLevel] = useState(null);
    const [selectedSection, setSelectedSection] = useState(null);
    const [sectionList, setSectionList] = useState([]);
    const [formError, setFormError] = useState("");

    // ── Fetch functions ──────────────────────────────────────────────────────
    // School Calendar list is fetched by SchoolYearDropdown itself (SharedState)
    const fetchDivisionList = useCallback(() => dispatch(fetchDivisionData()), [dispatch]);
    const fetchLevelList = useCallback(() => dispatch(fetchLevelData()), [dispatch]);

    const fetchSectionList = async (levelId) => {
        if (!levelId) {
            setSectionList([]);
            return;
        }

        const res = await dispatch(fetchSectionListByLevelIdData(levelId));
        if (res?.ok && Array.isArray(res.data)) {
            setSectionList([
                { value: "ALL", label: "Select All" },
                ...res.data.map((item) => ({ value: item.SectionId, label: item.SectionName })),
            ]);
        } else {
            setSectionList([]);
        }
    };

    useEffect(() => {
        fetchDivisionList();
        fetchLevelList();
    }, [fetchDivisionList, fetchLevelList]);

    // ── Option lists ─────────────────────────────────────────────────────────
    const divisionList = useMemo(() => {
        const data = Array.isArray(divisionState.data) ? divisionState.data : [];
        return data.map((item) => ({ value: item.DivId, label: item.DivName }));
    }, [divisionState.data]);

    // admission/get-level returns every level; narrow it to the selected division when levels carry DivId
    const levelList = useMemo(() => {
        const data = Array.isArray(levelState.data) ? levelState.data : [];
        const divId = selectedDivision?.value;
        const filtered = divId && data.some((item) => item.DivId !== undefined)
            ? data.filter((item) => item.DivId === divId)
            : data;
        return filtered.map((item) => ({ value: item.LevelId, label: item.LevelName }));
    }, [levelState.data, selectedDivision]);

    // ── Handlers ─────────────────────────────────────────────────────────────
    const getPlaceholder = (isEnabled, selectedVal, labelName) => {
        if (!isEnabled) return "Disabled";
        if (selectedVal?.value === "ALL") return "All Selected";
        return `-- Select ${labelName} --`;
    };

    const handleDivisionChange = (division) => {
        setSelectedDivision(division);
        setSelectedLevel(null);
        setSelectedSection(null);
        setSectionList([]);
    };

    const handleLevelChange = (level) => {
        setSelectedLevel(level);
        setSelectedSection(null);
        fetchSectionList(level?.value);
    };

    const handleToggleLevel = (checked) => {
        setEnableLevel(checked);
        if (!checked) {
            setSelectedLevel(null);
            setEnableSection(false);
            setSelectedSection(null);
            setSectionList([]);
        }
    };

    const handleToggleSection = (checked) => {
        setEnableSection(checked);
        if (!checked) setSelectedSection(null);
    };

    const handleResetFilters = () => {
        setEnableLevel(false);
        setEnableSection(false);
        setSelectedCalendarId("");
        setSelectedDivision(null);
        setSelectedLevel(null);
        setSelectedSection(null);
        setSectionList([]);
        setFormError("");
    };

    const handleGenerate = () => {
        if (!selectedCalendarId || !selectedDivision) {
            setFormError("Please select a School Year and Division.");
            return;
        }
        setFormError("");

        const payload = {
            calendarId: Number(selectedCalendarId),
            divId: selectedDivision?.value ?? 0,
            levelId: selectedLevel?.value ?? 0,
            sectionId: selectedSection?.value ?? 0,
        };

        // TODO: dispatch the Honor List generate action here once the backend endpoint is available
        console.log("Honor List payload:", payload);
    };

    const checkboxClass = "w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer";
    const toggleLabelClass = "flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer select-none";

    return (
        <div className="space-y-4">
            {/* ── Generate Form ─────────────────────────────────────────────── */}
            <div className="bg-white rounded-lg shadow border border-gray-200">
                <div className="px-4 py-3 border-b">
                    <h3 className="text-lg font-bold text-green-600">Generate Honor List</h3>
                </div>

                <div className="p-4 space-y-6">
                    {/* ROW 1: School Year, Division */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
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
                                placeholder={divisionState.loading ? "Loading divisions..." : "Select Division"}
                                isDisabled={false}
                            />
                        </div>
                    </div>

                    {/* ROW 2: Level, Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        <div className="flex flex-col space-y-2">
                            <label className={toggleLabelClass}>
                                <input
                                    type="checkbox"
                                    checked={enableLevel}
                                    onChange={(e) => handleToggleLevel(e.target.checked)}
                                    className={checkboxClass}
                                />
                                <span>Filter by Level</span>
                            </label>
                            <SearchableSelect
                                options={enableLevel ? levelList : []}
                                value={selectedLevel}
                                onChange={handleLevelChange}
                                placeholder={getPlaceholder(enableLevel, selectedLevel, "Level")}
                                isDisabled={!enableLevel || !selectedDivision}
                            />
                        </div>

                        <div className="flex flex-col space-y-2">
                            <label className={toggleLabelClass}>
                                <input
                                    type="checkbox"
                                    checked={enableSection}
                                    onChange={(e) => handleToggleSection(e.target.checked)}
                                    disabled={!enableLevel}
                                    className={checkboxClass}
                                />
                                <span>Filter by Section</span>
                            </label>
                            <SearchableSelect
                                options={enableSection ? sectionList : []}
                                value={selectedSection}
                                onChange={setSelectedSection}
                                placeholder={getPlaceholder(enableSection, selectedSection, "Section")}
                                isDisabled={!enableSection || !selectedLevel}
                            />
                        </div>
                    </div>

                    {formError && <p className="text-sm text-red-600">{formError}</p>}

                    {/* Form actions */}
                    <div className="flex justify-end gap-2 pt-4 border-t border-gray-200">
                        <BlueBtn label="Reset" onClick={handleResetFilters} />
                        <GreenBtn label="Generate Honor List" onClick={handleGenerate} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HonorListReportComponent;
