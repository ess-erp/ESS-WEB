import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import OutlineGreenBtn from "../ButtonsComponents/OutlineGreenBtn";
import { motion, AnimatePresence } from "framer-motion";
import { Listbox } from "@headlessui/react";
import { ClipboardList, FileText } from "lucide-react";
import { FaUser, FaSchool, FaMapMarkerAlt, FaSave } from "react-icons/fa";
import FormSectionCard, { FormGrid } from "../SharedComponents/FormSectionCard";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import ExaminationSettingsComponent from "./ExaminationSettingsComponent";
import ExaminationResultComponent from "./ExaminationResultComponent";
import {
    fetchStudentByIdData
} from "../../states/AdmissionState/Action";
import {
    fetchCampusData,
    fetchDivisionData,
    fetchLevelData,
    fetchStrandData,
    fetchNationalityData,
    fetchReligionData,
    fetchProvinceData,
    fetchCityData,
    fetchBarangayData,
} from '../../states/OnlineApplicationState/Action';

const inputClass = (isEditing) =>
    `shadow-xs border text-sm rounded-lg block w-full p-2.5 focus:ring-blue-500 focus:border-blue-500 ${
        isEditing ? "bg-white border-gray-300 text-gray-900" : "bg-gray-100 text-gray-500 cursor-not-allowed"
    }`;

const TextField = ({ id, label, value, isEditing, onChange }) => (
    <div className="p-2">
        <label htmlFor={id} className="block mb-2 text-sm font-medium text-gray-900">
            <strong>{label}</strong>
        </label>
        <input
            type="text"
            id={id}
            className={inputClass(isEditing)}
            placeholder={label}
            value={value || ""}
            readOnly={!isEditing}
            onChange={isEditing ? onChange : undefined}
        />
    </div>
);

const SelectField = ({ label, placeholder, list, isEditing, displayValue, selected, valueKey, labelKey, onChange }) => (
    <div className="p-2">
        <label className="block mb-2 text-sm font-medium text-gray-900">
            <strong>{label}</strong>
        </label>
        {!isEditing ? (
            <input type="text" className={inputClass(false)} value={displayValue || ""} placeholder={label} readOnly />
        ) : (
            <Listbox value={selected} onChange={onChange}>
                <div className="relative">
                    <Listbox.Button className="w-full border rounded-md px-3 py-2 text-left bg-white shadow-sm text-sm">
                        {selected ? selected[labelKey] : displayValue || placeholder}
                    </Listbox.Button>
                    <Listbox.Options className="absolute mt-1 w-full border rounded-md bg-white shadow-lg max-h-60 overflow-auto z-50">
                        {list.length > 0 ? (
                            list.map((item, index) => (
                                <Listbox.Option
                                    key={`${item[valueKey]}-${index}`}
                                    value={item}
                                    className={({ active }) => `px-3 py-2 cursor-pointer text-sm ${active ? "bg-green-100 text-green-900" : ""}`}
                                >
                                    {item[labelKey]}
                                </Listbox.Option>
                            ))
                        ) : (
                            <div className="px-3 py-2 text-gray-500 text-sm">No {label.toLowerCase()} found</div>
                        )}
                    </Listbox.Options>
                </div>
            </Listbox>
        )}
    </div>
);

const StudentAppFormComponent = () => {

    const { search } = useLocation();
    const query = new URLSearchParams(search);
    const dispatch = useDispatch();
    const studentDataState = useSelector((state) => state.admission.studentDataState || {});
    const studentData = studentDataState.data || {};
    const TempAppId = query.get("AppId");
    useEffect(() => {
        // Only fetch if AppId is valid (not null, not empty string, not 'null' string)
        if (TempAppId && TempAppId !== 'null' && TempAppId.trim() !== '') {
            dispatch(fetchStudentByIdData(TempAppId));
        }
    }, [dispatch, TempAppId]);

    console.log(studentData);
    const campusState = useSelector((state) => state.online.campusState || {});
    const divisionState = useSelector((state) => state.online.divisionState || {});
    const levelState = useSelector((state) => state.online.levelState || {});
    const strandState = useSelector((state) => state.online.strandState || {});
    const nationalityState = useSelector((state) => state.online.nationalityState || {});
    const religionState = useSelector((state) => state.online.religionState || {});
    const provinceState = useSelector((state) => state.online.provinceState || {});
    const cityState = useSelector((state) => state.online.cityState || {});
    const barangayState = useSelector((state) => state.online.barangayState || {});
    const campuses = campusState.data || [];
    const [selectedCampus, setSelectedCampus] = useState(null);
    const divisions = divisionState.data || [];
    const [selectedDivision, setSelectedDivision] = useState(null);

    const [selectedLevel, setSelectedLevel] = useState(null);
    const levels = levelState.data || [];


    const [selectedStrand, setSelectedStrand] = useState(null);
    const strand = strandState.data || [];

    const nationality = nationalityState.data || [];
    const [selectedNationlity, setSelectedNationality] = useState(null);

    const religion = religionState.data || [];
    const [selectedReligion, setSelectedReligion] = useState(null);

    const province = provinceState.data || [];
    const [selectedProvince, setSelectedProvince] = useState(null);
    console.log(province);
    const city = cityState.data || [];
    const [selectedCity, setSelectedCity] = useState(null);

    console.log(city);

    const barangay = barangayState.data || [];
    const [selectedBarangay, setSelectedBarangay] = useState(null);

    useEffect(() => {
        dispatch(fetchCampusData());
        dispatch(fetchDivisionData());
        dispatch(fetchNationalityData());
        dispatch(fetchReligionData());
        dispatch(fetchProvinceData());
    }, [dispatch]);

    const handleDivisionChange = (division) => {
        setSelectedDivision(division);
        console.log(division);

    };

    const handleLevelChange = (level) => {
        setSelectedLevel(level);
        console.log(level);

    };

    const handleProvinceChange = (province) => {
        setSelectedProvince(province);
    };

    const handleCityChange = (city) => {
        setSelectedCity(city);
    };

    useEffect(() => {

        if (selectedDivision && selectedDivision.DivId) {
            dispatch(fetchLevelData(selectedDivision.DivId));
        }

        if (selectedLevel && selectedLevel.LevelId === 15) {
            dispatch(fetchStrandData(selectedLevel.LevelId));
        }

        if (selectedProvince && selectedProvince.province_code) {
            dispatch(fetchCityData(selectedProvince.province_code));
        }

        if (selectedCity && selectedCity.city_code) {
            dispatch(fetchBarangayData(selectedCity.city_code));
        }
    }, [selectedDivision, selectedLevel, selectedProvince, selectedCity, dispatch]);


    const [formData, setFormData] = useState({});


    useEffect(() => {
        // Only update formData if studentData actually has content and is different
        if (studentData && typeof studentData === 'object' && Object.keys(studentData).length > 0) {
            // Check if studentData.AppId exists and is different from current formData.AppId
            if (!formData || studentData.AppId !== formData.AppId) {
                setFormData(studentData);
            }
        }
    }, [studentData?.AppId]); // Only trigger when the AppId changes, not the whole object

    // const handleChange = (e) => {
    //     const { id, value } = e.target;
    //     setFormData((prev) => ({ ...prev, [id]: value }));
    // };
    const handleChange = (e) => {
        const { id, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [id]: value,
        }));
    };

    const [active, setActive] = useState("one");


    const btnBase =
        "w-full rounded-2xl py-2 px-4 text-sm font-medium shadow transition hover:shadow-md focus:outline-none focus:ring";


    const isActive = (key) =>
        active === key
            ? " bg-black text-white"
            : " bg-white text-black border";

    const [isEditing, setIsEditing] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleSubmit = () => {
        setIsModalOpen(true);
        console.log(formData);
    };

    const tabs = [
        { key: "one", label: "Examination Settings", icon: ClipboardList },
        { key: "two", label: "Examination Result", icon: FileText },
    ];

    const Spinner = ({ text }) => (
        <div className="flex flex-col items-center justify-center gap-3 py-12">
            <svg className="animate-spin h-8 w-8 text-green-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
            </svg>
            <span className="text-gray-600 text-sm">{text}</span>
        </div>
    );

    const pick = (setter, idKey, nameKey, idField, nameField, extra) => (item) => {
        extra?.(item);
        setter((prev) => ({
            ...prev,
            [idKey]: item?.[idField] ?? (typeof prev[idKey] === "string" ? "" : 0),
            [nameKey]: item?.[nameField] || "",
        }));
    };

    return (
        <div className="space-y-3">
            <FormSectionCard icon={<FaUser />} title="Applicant Information" color="green">
                <FormGrid>
                    <TextField id="AppNumber" label="Application Number" value={formData.AppNumber} isEditing={isEditing} onChange={handleChange} />
                    <TextField id="Lrn" label="LRN" value={formData.Lrn} isEditing={isEditing} onChange={handleChange} />
                    <TextField id="Fname" label="First Name" value={formData.Fname} isEditing={isEditing} onChange={handleChange} />
                    <TextField id="Mname" label="Middle Name" value={formData.Mname} isEditing={isEditing} onChange={handleChange} />
                    <TextField id="Lname" label="Last Name" value={formData.Lname} isEditing={isEditing} onChange={handleChange} />
                    <TextField
                        id="DateOfBirth"
                        label="Date of birth"
                        value={formData.DateOfBirth ? formData.DateOfBirth.split("T")[0] : ""}
                        isEditing={isEditing}
                        onChange={handleChange}
                    />
                    <SelectField
                        label="Nationality" placeholder="Select nationality" list={nationality}
                        isEditing={isEditing} displayValue={formData.NationalityName}
                        selected={nationality.find((r) => r.NationalityId === formData.NationalityId) || null}
                        valueKey="NationalityId" labelKey="NationalityName"
                        onChange={pick(setFormData, "NationalityId", "NationalityName", "NationalityId", "NationalityName")}
                    />
                    <SelectField
                        label="Religion" placeholder="Select religion" list={religion}
                        isEditing={isEditing} displayValue={formData.ReligionName}
                        selected={religion.find((r) => r.ReligionId === formData.ReligionId) || null}
                        valueKey="ReligionId" labelKey="ReligionName"
                        onChange={pick(setFormData, "ReligionId", "ReligionName", "ReligionId", "ReligionName")}
                    />
                </FormGrid>
            </FormSectionCard>

            <FormSectionCard icon={<FaSchool />} title="Enrollment Information" color="cyan">
                <FormGrid>
                    <SelectField
                        label="Campus" placeholder="Select campus" list={campuses}
                        isEditing={isEditing} displayValue={formData.CampusName}
                        selected={campuses.find((r) => r.CampusId === formData.CampusId) || null}
                        valueKey="CampusId" labelKey="CampusName"
                        onChange={(c) => setFormData((prev) => ({ ...prev, CampusId: c?.CampusId || 0, CampusName: c?.CampusName || "" }))}
                    />
                    <SelectField
                        label="Division" placeholder="Select division" list={divisions}
                        isEditing={isEditing} displayValue={formData.DivName}
                        selected={divisions.find((r) => r.DivId === formData.DivId) || null}
                        valueKey="DivId" labelKey="DivName"
                        onChange={(d) => {
                            handleDivisionChange(d);
                            setFormData((prev) => ({ ...prev, DivId: d?.DivId || 0, DivName: d?.DivName || "" }));
                        }}
                    />
                    <SelectField
                        label="Level" placeholder="Select level" list={levels}
                        isEditing={isEditing} displayValue={formData.LevelName}
                        selected={levels.find((r) => r.LevelId === formData.LevelId) || null}
                        valueKey="LevelId" labelKey="LevelName"
                        onChange={(l) => {
                            handleLevelChange(l);
                            setFormData((prev) => ({ ...prev, LevelId: l?.LevelId || 0, LevelName: l?.LevelName || "" }));
                        }}
                    />
                    {formData.LevelId === 15 && (
                        <SelectField
                            label="Strand" placeholder="Select strand" list={strand}
                            isEditing={isEditing} displayValue={formData.StrandName}
                            selected={strand.find((r) => r.StrandId === formData.StrandId) || null}
                            valueKey="StrandId" labelKey="StrandName"
                            onChange={(s) => setFormData((prev) => ({ ...prev, StrandId: s?.StrandId || 0, StrandName: s?.StrandName || "" }))}
                        />
                    )}
                </FormGrid>
            </FormSectionCard>

            <FormSectionCard icon={<FaMapMarkerAlt />} title="Address Information" color="blue">
                <FormGrid>
                    <SelectField
                        label="Province" placeholder="Select province" list={province}
                        isEditing={isEditing} displayValue={formData.ProvinceName}
                        selected={province.find((r) => r.province_code === formData.ProvinceCode) || null}
                        valueKey="province_code" labelKey="province_name"
                        onChange={(p) => {
                            handleProvinceChange(p);
                            setFormData((prev) => ({ ...prev, ProvinceCode: p?.province_code || "", ProvinceName: p?.province_name || "" }));
                        }}
                    />
                    <SelectField
                        label="City/Municipality" placeholder="Select city" list={city}
                        isEditing={isEditing} displayValue={formData.CityName}
                        selected={city.find((r) => r.city_code === formData.CityCode) || null}
                        valueKey="city_code" labelKey="city_name"
                        onChange={(c) => {
                            handleCityChange(c);
                            setFormData((prev) => ({ ...prev, CityCode: c?.city_code || "", CityName: c?.city_name || "" }));
                        }}
                    />
                    <SelectField
                        label="Barangay" placeholder="Select barangay" list={barangay}
                        isEditing={isEditing} displayValue={formData.BrgyName}
                        selected={barangay.find((r) => r.brgy_code === formData.BrgyCode) || null}
                        valueKey="brgy_code" labelKey="brgy_name"
                        onChange={(b) => setFormData((prev) => ({ ...prev, BrgyCode: b?.brgy_code || "", BrgyName: b?.brgy_name || "" }))}
                    />
                    <TextField id="HomeStreetAddress" label="Home No | Street" value={formData.HomeStreetAddress} isEditing={isEditing} onChange={handleChange} />
                </FormGrid>
            </FormSectionCard>

            {isEditing && (
                <div className="flex justify-end gap-2 pt-2">
                    <button
                        type="submit"
                        onClick={handleSubmit}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg shadow hover:shadow-lg transition-all duration-200 flex items-center gap-2"
                    >
                        <FaSave className="text-xs" />
                        <span>Save Changes</span>
                    </button>
                </div>
            )}

            <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                <div className="px-4 pt-3">
                    <h3 className="text-sm font-bold text-gray-800">Other Information</h3>
                    <div className="mt-2 flex flex-wrap gap-2 border-b border-gray-200">
                        {tabs.map(({ key, label, icon: TabIcon }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setActive(key)}
                                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 -mb-px transition
                                    ${active === key
                                        ? "border-green-600 text-green-700 bg-green-50"
                                        : "border-transparent text-gray-500 hover:text-green-700 hover:bg-gray-50"}`}
                            >
                                <TabIcon size={16} />
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="p-4 min-h-[150px]">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={active}
                            initial={{ x: 30, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -30, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                        >
                            {active === "one" && (studentData?.AppId && studentData?.LevelId
                                ? <ExaminationSettingsComponent AppId={studentData.AppId} levelId={studentData.LevelId} />
                                : <Spinner text="Loading examination settings..." />)}
                            {active === "two" && (studentData?.AppId
                                ? <ExaminationResultComponent AppId={studentData.AppId} />
                                : <Spinner text="Loading examination results..." />)}
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            <ModalComponent
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={<span className="font-bold text-lg text-red-700">Warning</span>}
                body="Are you sure you want to submit?"
                buttons={[
                    { label: "Yes", type: "green", onClick: handleSubmit },
                    { label: "No", type: "red" },
                ]}
            />
        </div>
    );
};

export default StudentAppFormComponent;
