import { useState, useEffect, useMemo, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { FaCheckCircle } from "react-icons/fa";
import RedBtn from "../ButtonsComponents/RedBtn";
import GreenBtn from "../ButtonsComponents/GreenBtn";
import RHFListbox from "../ButtonsComponents/RHFListbox";
import InputField from "../ButtonsComponents/InputField";
import RadioGroupField from "../ButtonsComponents/RadioGroupField";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    fetchNationalityData,
    fetchReligionData,
    fetchProvinceData,
    fetchCityData,
    fetchBarangayData,
    fetchCampusData,
    fetchDivisionData,
} from "../../states/OnlineApplicationState/Action";
import {
    fetchDepartmentListData,
    fetchPositionTemplateData,
    fetchGoldenRankTemplateData,
    createEmployeeData,
} from "../../states/HumanResourcesState/Action";

const stepTitle = {
    1: "Personal Information",
    2: "Other Personal Information",
    3: "Family Information",
    4: "Work Abroad and License",
    5: "Highest Educational Attainment",
    6: "Address Information",
    7: "Employment Details",
};
const stepShortTitle = {
    1: "Personal",
    2: "Civil Status",
    3: "Family",
    4: "License",
    5: "Education",
    6: "Address",
    7: "Employment",
};
const TOTAL_STEPS = 7;
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const civilStatusList = [
    { id: "single", civilName: "Single" },
    { id: "married", civilName: "Married" },
    { id: "single with child", civilName: "Single with child" },
    { id: "widow", civilName: "Widow" },
    { id: "seperated", civilName: "Separated" },
    { id: "legally seperated", civilName: "Legally Separated" },
];
const pregnantList = [
    { id: "yes", value: "Yes" },
    { id: "no", value: "No" },
    { id: "unsure", value: "Unsure" },
];
// The API accepts exactly these three values
const categoryList = [
    { id: "Faculty", label: "Faculty" },
    { id: "NTF", label: "Non-Teaching Staff (NTF)" },
    { id: "Staff", label: "Staff" },
];
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const todayString = () => new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd, local time

const buildDefaultValues = () => ({
    Fname: "",
    Mname: "",
    Lname: "",
    Nickname: "",
    Email: "",
    Position: "",
    Gender: "",
    Religion: null,
    OtherReligion: "",
    Nationality: null,
    DateOfBirth: "",
    PlaceOfBirth: "",
    CivilStatus: null,
    NameOfSpouse: "",
    SpouseOccupation: "",
    NoOfYearsMarried: "",
    NoOfChildren: "",
    AgeOfEldestChild: "",
    AgeOfYoungestChild: "",
    IsPregnant: null,
    FathersFullname: "",
    FathersAge: "",
    FathersOccupation: "",
    MothersFullname: "",
    MothersAge: "",
    MothersOccupation: "",
    NoOfSiblings: "",
    PrevEmployed: "",
    PlanToWorkAbroad: "",
    TargetYear: "",
    TeachingLicense: "",
    DateOfExamination: "",
    SchoolName: "",
    From: "",
    To: "",
    Degree: "",
    Province: null,
    City: null,
    Barangay: null,
    HomeStreet: "",
    // Employment details
    EmployeeNumber: "",
    Campus: null,
    Division: null,
    Department: null,
    EmploymentPosition: null,
    GoldenRank: null,
    EmployeeCategory: null,
    IsAdviser: false,
    DateHired: todayString(),
    CreateAccount: false,
});

const EmployeeCreateComponent = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [step, setStep] = useState(1);
    const {
        register,
        handleSubmit,
        control,
        watch,
        reset,
        trigger,
        getValues,
        setValue,
        setError,
        formState: { errors },
    } = useForm({ mode: "onSubmit", defaultValues: buildDefaultValues() });

    // Dropdown data: same sources as the online application and the hiring screen
    const nationalityList = useSelector((state) => state.online.nationalityState?.data || []);
    const religionList = useSelector((state) => state.online.religionState?.data || []);
    const provinceList = useSelector((state) => state.online.provinceState?.data || []);
    const cityList = useSelector((state) => state.online.cityState?.data || []);
    const brgyList = useSelector((state) => state.online.barangayState?.data || []);
    const campusData = useSelector((state) => state.online.campusState?.data);
    const divisionData = useSelector((state) => state.online.divisionState?.data);
    const departmentData = useSelector((state) => state.hr.departmentListState?.data);
    const positionData = useSelector((state) => state.hr.positionState?.data);
    const goldenRankData = useSelector((state) => state.hr.goldenRankState?.data);

    const campusList = useMemo(() => (Array.isArray(campusData) ? campusData : []), [campusData]);
    const divisionList = useMemo(() => (Array.isArray(divisionData) ? divisionData : []), [divisionData]);
    // Department names can repeat across templates, so the label shows the template too
    const departmentList = useMemo(
        () =>
            (Array.isArray(departmentData) ? departmentData : []).map((d) => ({
                ...d,
                DepartmentLabel: d.DepTempName ? `${d.DepartmentName} (${d.DepTempName})` : d.DepartmentName,
            })),
        [departmentData]
    );
    const positionList = useMemo(
        () =>
            (Array.isArray(positionData) ? positionData : []).map((p) => ({
                ...p,
                PositionLabel: `${p.PositionCode} - ${p.PositionName}`,
            })),
        [positionData]
    );
    const goldenRankList = useMemo(
        () =>
            (Array.isArray(goldenRankData) ? goldenRankData : []).map((g) => ({
                ...g,
                GoldenRankLabel: `${g.GoldenRankCode} - ${g.GoldenRankName}`,
            })),
        [goldenRankData]
    );

    useEffect(() => {
        dispatch(fetchNationalityData());
        dispatch(fetchReligionData());
        dispatch(fetchProvinceData());
        dispatch(fetchCampusData());
        dispatch(fetchDivisionData());
        dispatch(fetchDepartmentListData());
        dispatch(fetchPositionTemplateData());
        dispatch(fetchGoldenRankTemplateData());
    }, [dispatch]);

    const selectedReligion = watch("Religion");
    const selectedCivilStatus = watch("CivilStatus");
    const selectedDepartment = watch("Department");
    const province = watch("Province");
    const city = watch("City");

    useEffect(() => {
        if (!province?.province_code) return;
        dispatch(fetchCityData(province.province_code));
        setValue("City", null);
        setValue("Barangay", null);
    }, [province?.province_code, dispatch, setValue]);

    useEffect(() => {
        if (!city?.city_code) return;
        dispatch(fetchBarangayData(city.city_code));
        setValue("Barangay", null);
    }, [city?.city_code, dispatch, setValue]);

    // Suggest the employee category from the department (HR can still change it)
    useEffect(() => {
        const suggested = categoryList.find(
            (c) => c.id.toLowerCase() === String(selectedDepartment?.ApplicantCategory ?? "").trim().toLowerCase()
        );
        if (suggested && !getValues("EmployeeCategory")) setValue("EmployeeCategory", suggested);
    }, [selectedDepartment, getValues, setValue]);

    const [resumeFile, setResumeFile] = useState(null);
    const [fileInputKey, setFileInputKey] = useState(0);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [successOpen, setSuccessOpen] = useState(false);
    const [errorModal, setErrorModal] = useState({ open: false, message: "" });
    const [formData, setFormData] = useState(null);
    const [result, setResult] = useState(null);
    const [saving, setSaving] = useState(false);
    const savingRef = useRef(false); // the shared modal buttons ignore `disabled`, so block double clicks here

    const showError = (message) => setErrorModal({ open: true, message });

    const handleNext = async () => {
        let fieldsToValidate = [];
        if (step === 1) fieldsToValidate = ["Fname", "Lname", "Gender", "Email", "DateOfBirth", "OtherReligion"];
        const valid = await trigger(fieldsToValidate);
        if (!valid) return;
        if (step === 1) {
            const dob = getValues("DateOfBirth");
            if (dob && dob >= todayString()) {
                setError("DateOfBirth", { type: "validate", message: "Date of birth must be in the past." });
                return;
            }
        }
        setStep((s) => Math.min(TOTAL_STEPS, s + 1));
    };
    const handleBack = () => setStep((s) => Math.max(1, s - 1));

    const handleResumeChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        if (file && file.size > MAX_RESUME_BYTES) {
            e.target.value = "";
            setResumeFile(null);
            showError("Resume file size must be less than 5MB.");
            return;
        }
        setResumeFile(file);
    };

    const onSubmit = (data) => {
        setFormData(data);
        setConfirmOpen(true);
    };

    const buildPayload = (d) => {
        const payload = new FormData();
        const add = (key, value) => payload.append(key, value ?? "");
        // Personal fields: same names as the online application
        add("Fname", d.Fname);
        add("Mname", d.Mname);
        add("Lname", d.Lname);
        add("Nickname", d.Nickname);
        add("Email", d.Email);
        add("Position", d.Position);
        add("Gender", d.Gender);
        add("ReligionId", d.Religion?.ReligionId);
        add("OtherReligion", d.Religion?.ReligionId === 18 ? d.OtherReligion : "");
        add("NationalityId", d.Nationality?.NationalityId);
        add("DateOfBirth", d.DateOfBirth);
        add("PlaceOfBirth", d.PlaceOfBirth);
        if (resumeFile) payload.append("Resume", resumeFile);
        add("CivilStatus", d.CivilStatus?.civilName);
        if (d.CivilStatus?.id === "married" || d.CivilStatus?.id === "legally seperated") {
            add("NameOfSpouse", d.NameOfSpouse);
            add("SpouseOccupation", d.SpouseOccupation);
            add("NoOfYearsMarried", d.NoOfYearsMarried);
            add("NoOfChildren", d.NoOfChildren);
            add("AgeOfEldestChild", d.AgeOfEldestChild);
            add("AgeOfYoungestChild", d.AgeOfYoungestChild);
        }
        add("IsPregnant", d.IsPregnant?.value);
        add("FathersFullname", d.FathersFullname);
        add("FathersAge", d.FathersAge);
        add("FathersOccupation", d.FathersOccupation);
        add("MothersFullname", d.MothersFullname);
        add("MothersAge", d.MothersAge);
        add("MothersOccupation", d.MothersOccupation);
        add("NoOfSiblings", d.NoOfSiblings);
        add("PrevEmployed", d.PrevEmployed);
        add("PlanToWorkAbroad", d.PlanToWorkAbroad);
        add("TargetYear", d.TargetYear);
        add("TeachingLicense", d.TeachingLicense);
        add("DateOfExamination", d.DateOfExamination);
        add("SchoolName", d.SchoolName);
        add("From", d.From);
        add("To", d.To);
        add("Degree", d.Degree);
        add("ProvinceCode", d.Province?.province_code);
        add("ProvinceName", d.Province?.province_name);
        add("CityCode", d.City?.city_code);
        add("CityName", d.City?.city_name);
        add("BrgyCode", d.Barangay?.brgy_code);
        add("BrgyName", d.Barangay?.brgy_name);
        add("HomeStreet", d.HomeStreet);
        // Employment details
        add("EmployeeNumber", (d.EmployeeNumber || "").trim());
        add("CampusId", d.Campus?.CampusId);
        add("DivId", d.Division?.DivId);
        add("DepChildId", d.Department?.DepChildId);
        add("PosChildId", d.EmploymentPosition?.PosChildId);
        add("GoldenRankChildId", d.GoldenRank?.GoldenRankChildId);
        add("EmployeeCategory", d.EmployeeCategory?.id);
        add("IsAdviser", d.IsAdviser ? "true" : "false");
        add("DateHired", d.DateHired);
        add("CreateAccount", d.CreateAccount ? "true" : "false");
        return payload;
    };

    const handleConfirmSubmit = async () => {
        if (!formData || savingRef.current) return;
        savingRef.current = true;
        setSaving(true);
        const res = await dispatch(createEmployeeData(buildPayload(formData)));
        savingRef.current = false;
        setSaving(false);
        if (res.ok) {
            setResult(res.data);
            setSuccessOpen(true);
        } else {
            showError(res.error || "Could not create the employee. Please try again.");
        }
    };

    const handleAddAnother = () => {
        setSuccessOpen(false);
        setResult(null);
        setFormData(null);
        setResumeFile(null);
        setFileInputKey((k) => k + 1);
        reset(buildDefaultValues());
        setStep(1);
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden max-w-4xl mx-auto">
            <div className="bg-gradient-to-r from-green-600 to-green-500 px-6 py-4">
                <h3 className="text-lg font-bold text-white">Add Employee</h3>
                <p className="text-green-100 text-xs mt-0.5">
                    Manually create an employee record. The employee is saved as hired.
                </p>
            </div>

            <div className="p-4 sm:p-6">
                <p className="text-center text-gray-600 mb-4 text-sm sm:text-base font-medium">
                    Step {step} of {TOTAL_STEPS}: {stepTitle[step]}
                </p>

                {/* Progress steps */}
                <div className="flex justify-between items-center mb-6">
                    {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((s) => (
                        <div key={s} className="flex flex-col items-center flex-1">
                            <div
                                className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm sm:text-base ${
                                    step >= s ? "bg-green-500 text-white" : "bg-gray-200 text-gray-500"
                                }`}
                            >
                                {s}
                            </div>
                            <p className="text-xs mt-1 text-gray-600 hidden sm:block">{stepShortTitle[s]}</p>
                        </div>
                    ))}
                </div>

                <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                    {/* Step 1: Personal Information */}
                    {step === 1 && (
                        <div>
                            <div className="space-y-4">
                                <InputField name="Fname" label="First Name" register={register} isEditing={true} placeholder="Enter first name" required errors={errors.Fname} errorMessage={errors.Fname?.message} />
                                <InputField name="Mname" label="Middle Name" register={register} isEditing={true} placeholder="Enter middle name (optional)" />
                                <InputField name="Lname" label="Last Name" register={register} isEditing={true} placeholder="Enter last name" required errors={errors.Lname} errorMessage={errors.Lname?.message} />
                                <InputField name="Nickname" label="Nickname" register={register} isEditing={true} placeholder="Enter nickname" />
                                <InputField name="Email" label="Email Address" register={register} isEditing={true} placeholder="name@example.com" errors={errors.Email} errorMessage={errors.Email?.message} type="email" isValidEmail={isValidEmail} />
                                <InputField name="Position" label="Desired Position" register={register} isEditing={true} placeholder="Optional. Defaults to the position selected in Employment Details" />
                                <RadioGroupField
                                    name="Gender"
                                    label="Gender"
                                    register={register}
                                    isEditing={true}
                                    required
                                    options={[
                                        { label: "Male", value: "male" },
                                        { label: "Female", value: "female" },
                                    ]}
                                    error={errors.Gender}
                                />
                                <RHFListbox name="Religion" control={control} list={religionList} label="Religion" labelKey="ReligionName" error={errors.Religion} />
                                {selectedReligion?.ReligionId === 18 && (
                                    <InputField name="OtherReligion" label="Please Specify Religion" register={register} isEditing={true} placeholder="Enter religion" required errors={errors.OtherReligion} errorMessage={errors.OtherReligion?.message} />
                                )}
                                <RHFListbox name="Nationality" control={control} list={nationalityList} label="Nationality" labelKey="NationalityName" error={errors.Nationality} />
                                <InputField name="DateOfBirth" label="Date of Birth" register={register} isEditing={true} type="date" required errors={errors.DateOfBirth} errorMessage={errors.DateOfBirth?.message} />
                                <InputField name="PlaceOfBirth" label="Place of Birth" register={register} isEditing={true} placeholder="Enter place of birth" />

                                {/* Resume upload (optional) */}
                                <div className="p-2">
                                    <label className="block mb-2 text-sm font-medium text-gray-900">
                                        <strong>Upload Resume</strong>
                                    </label>
                                    <input
                                        key={fileInputKey}
                                        type="file"
                                        accept=".pdf,.doc,.docx"
                                        onChange={handleResumeChange}
                                        className="shadow-xs border text-sm rounded-lg block w-full p-2.5"
                                    />
                                    {resumeFile && (
                                        <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                                            <FaCheckCircle className="text-green-600" />
                                            <span className="text-sm text-green-700 font-medium">
                                                {resumeFile.name} ({(resumeFile.size / 1024).toFixed(2)} KB)
                                            </span>
                                        </div>
                                    )}
                                    <p className="text-xs text-gray-500 mt-1">Optional. Accepted formats: PDF, DOC, DOCX (Max 5MB)</p>
                                </div>
                            </div>
                            <div className="pt-2">
                                <GreenBtn label="Next →" onClick={handleNext} />
                            </div>
                        </div>
                    )}

                    {/* Step 2: Other Personal Information */}
                    {step === 2 && (
                        <div>
                            <div className="space-y-4">
                                <RHFListbox name="CivilStatus" control={control} list={civilStatusList} label="Civil Status" labelKey="civilName" error={errors.CivilStatus} />
                                {(selectedCivilStatus?.id === "married" || selectedCivilStatus?.id === "legally seperated") && (
                                    <>
                                        <InputField name="NameOfSpouse" label="Name of Spouse" register={register} isEditing={true} placeholder="Enter spouse's full name" />
                                        <InputField name="SpouseOccupation" label="Spouse's Occupation" register={register} isEditing={true} placeholder="Enter spouse's occupation" />
                                        <InputField name="NoOfYearsMarried" label="No. of Years Married" register={register} isEditing={true} placeholder="e.g., 5" />
                                        <InputField name="NoOfChildren" label="No. of Children" register={register} isEditing={true} placeholder="e.g., 2" />
                                        <InputField name="AgeOfEldestChild" label="Age of Eldest Child" register={register} isEditing={true} placeholder="e.g., 10" />
                                        <InputField name="AgeOfYoungestChild" label="Age of Youngest Child" register={register} isEditing={true} placeholder="e.g., 5" />
                                    </>
                                )}
                                <hr />
                                <h2 className="text-xl font-bold text-green-800 mb-6">For Female Employee Only</h2>
                                <RHFListbox name="IsPregnant" control={control} list={pregnantList} label="Pregnant" labelKey="value" />
                            </div>
                            <div className="pt-2">
                                <RedBtn label="← Back" onClick={handleBack} />
                                <GreenBtn label="Next →" onClick={handleNext} />
                            </div>
                        </div>
                    )}

                    {/* Step 3: Family Information */}
                    {step === 3 && (
                        <div>
                            <div className="space-y-4">
                                <h2 className="text-xl font-bold text-green-800 mb-6">Father Information</h2>
                                <InputField name="FathersFullname" label="Fullname" register={register} isEditing={true} placeholder="Enter father's full name" />
                                <InputField name="FathersAge" label="Age" register={register} isEditing={true} placeholder="Enter father's age" />
                                <InputField name="FathersOccupation" label="Occupation" register={register} isEditing={true} placeholder="Enter father's occupation" />
                                <hr />
                                <h2 className="text-xl font-bold text-green-800 mb-6">Mother Information</h2>
                                <InputField name="MothersFullname" label="Fullname" register={register} isEditing={true} placeholder="Enter mother's full name" />
                                <InputField name="MothersAge" label="Age" register={register} isEditing={true} placeholder="Enter mother's age" />
                                <InputField name="MothersOccupation" label="Occupation" register={register} isEditing={true} placeholder="Enter mother's occupation" />
                                <InputField name="NoOfSiblings" label="No. of siblings" register={register} isEditing={true} placeholder="Enter number of siblings" />
                            </div>
                            <div className="pt-2">
                                <RedBtn label="← Back" onClick={handleBack} />
                                <GreenBtn label="Next →" onClick={handleNext} />
                            </div>
                        </div>
                    )}

                    {/* Step 4: Work abroad and license */}
                    {step === 4 && (
                        <div>
                            <div className="space-y-4">
                                <RadioGroupField
                                    name="PrevEmployed"
                                    label="Has the employee been previously employed by Elizabeth Seton School?"
                                    register={register}
                                    isEditing={true}
                                    options={[
                                        { label: "Yes", value: "Y" },
                                        { label: "No", value: "N" },
                                    ]}
                                />
                                <RadioGroupField
                                    name="PlanToWorkAbroad"
                                    label="Does the employee plan to work abroad?"
                                    register={register}
                                    isEditing={true}
                                    options={[
                                        { label: "Yes", value: "Y" },
                                        { label: "No", value: "N" },
                                    ]}
                                />
                                <InputField name="TargetYear" label="Target Year (if yes, please specify)" register={register} isEditing={true} placeholder="e.g., 2025" />
                                <InputField name="TeachingLicense" label="Teaching License No." register={register} isEditing={true} placeholder="Enter license number" />
                                <InputField name="DateOfExamination" label="Date of Examination" register={register} isEditing={true} type="date" errors={errors.DateOfExamination} />
                            </div>
                            <div className="pt-2">
                                <RedBtn label="← Back" onClick={handleBack} />
                                <GreenBtn label="Next →" onClick={handleNext} />
                            </div>
                        </div>
                    )}

                    {/* Step 5: Highest Educational Attainment */}
                    {step === 5 && (
                        <div>
                            <div className="space-y-4">
                                <InputField name="SchoolName" label="Name of School" register={register} isEditing={true} placeholder="Enter school name" />
                                <InputField name="From" label="From (Date)" register={register} isEditing={true} type="date" />
                                <InputField name="To" label="To (Date)" register={register} isEditing={true} type="date" />
                                <InputField name="Degree" label="Degree/Course" register={register} isEditing={true} placeholder="e.g., Bachelor of Elementary Education" />
                            </div>
                            <div className="pt-2">
                                <RedBtn label="← Back" onClick={handleBack} />
                                <GreenBtn label="Next →" onClick={handleNext} />
                            </div>
                        </div>
                    )}

                    {/* Step 6: Address Information */}
                    {step === 6 && (
                        <div>
                            <div className="space-y-4">
                                <RHFListbox name="Province" control={control} list={provinceList} label="Province" labelKey="province_name" error={errors.Province} />
                                <RHFListbox name="City" control={control} list={cityList} label="City/Municipality" labelKey="city_name" error={errors.City} />
                                <RHFListbox name="Barangay" control={control} list={brgyList} label="Barangay" labelKey="brgy_name" error={errors.Barangay} />
                                <InputField name="HomeStreet" label="House No. / Street" register={register} isEditing={true} placeholder="e.g., Block 1 Lot 5, Main Street" />
                            </div>
                            <div className="pt-2">
                                <RedBtn label="← Back" onClick={handleBack} />
                                <GreenBtn label="Next →" onClick={handleNext} />
                            </div>
                        </div>
                    )}

                    {/* Step 7: Employment Details */}
                    {step === 7 && (
                        <div>
                            <div className="space-y-4">
                                <div>
                                    <InputField name="EmployeeNumber" label="Employee Number" register={register} isEditing={true} placeholder="Leave blank to assign automatically" />
                                    <p className="text-xs text-gray-500 px-2 -mt-1">
                                        Leave blank to assign automatically. Use the number registered in the biometric scanner for existing employees.
                                    </p>
                                </div>
                                <RHFListbox name="Campus" control={control} list={campusList} label="Campus" labelKey="CampusName" required error={errors.Campus} />
                                <RHFListbox name="Division" control={control} list={divisionList} label="Division" labelKey="DivName" required error={errors.Division} />
                                <RHFListbox name="Department" control={control} list={departmentList} label="Department" labelKey="DepartmentLabel" required error={errors.Department} />
                                <RHFListbox name="EmploymentPosition" control={control} list={positionList} label="Position" labelKey="PositionLabel" required error={errors.EmploymentPosition} />
                                <RHFListbox name="GoldenRank" control={control} list={goldenRankList} label="Golden Rank (Salary)" labelKey="GoldenRankLabel" error={errors.GoldenRank} />
                                <RHFListbox name="EmployeeCategory" control={control} list={categoryList} label="Employee Category" labelKey="label" required error={errors.EmployeeCategory} />
                                <div className="p-2">
                                    <label className="flex items-center gap-2 text-sm text-gray-900 cursor-pointer">
                                        <input type="checkbox" {...register("IsAdviser")} className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500" />
                                        <strong>Adviser</strong>
                                    </label>
                                </div>
                                <InputField name="DateHired" label="Date Hired" register={register} isEditing={true} type="date" />
                                <div className="p-2 rounded-lg border border-yellow-300 bg-yellow-50">
                                    <label className="flex items-center gap-2 text-sm text-gray-900 cursor-pointer">
                                        <input type="checkbox" {...register("CreateAccount")} className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500" />
                                        <strong>Create Google account and ERP login</strong>
                                    </label>
                                    <p className="text-xs text-yellow-800 mt-1">
                                        Leave unchecked to save only the employee record. When checked, a real @ess.edu.ph Google account
                                        (lastname.firstname@ess.edu.ph) and an ERP login are created right after the record is saved.
                                    </p>
                                </div>
                            </div>
                            <div className="pt-2 flex flex-col sm:flex-row gap-2">
                                <RedBtn label="← Back" onClick={handleBack} />
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={handleSubmit(onSubmit)}
                                    className="px-5 py-2.5 rounded-lg font-medium text-white shadow-sm bg-[#038006] disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {saving ? "Saving..." : "Submit"}
                                </button>
                            </div>
                        </div>
                    )}
                </form>
            </div>

            {/* Confirmation */}
            <ModalComponent
                isOpen={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                title="Warning"
                body="Are you sure you want to continue?"
                buttons={[
                    { label: "Yes", type: "green", onClick: handleConfirmSubmit, disabled: saving },
                    { label: "No", type: "red", onClick: () => setConfirmOpen(false) },
                ]}
            />

            {/* Success */}
            <ModalComponent
                isOpen={successOpen}
                onClose={handleAddAnother}
                title={<span className="font-bold text-lg text-green-700">Employee Created</span>}
                body={
                    <div className="text-center space-y-2">
                        <FaCheckCircle className="mx-auto text-5xl text-green-500 mb-2" />
                        <p>The employee record was saved.</p>
                        <p className="text-sm text-gray-700">
                            Employee Number: <strong>{result?.employeeNumber}</strong>
                        </p>
                        {result?.accountCreated && (
                            <p className="text-sm text-gray-600">The Google account and ERP login were created.</p>
                        )}
                        {result?.warning && (
                            <p className="text-sm text-yellow-800 bg-yellow-50 border border-yellow-300 rounded-lg p-2">
                                {result.warning}
                            </p>
                        )}
                    </div>
                }
                buttons={[
                    {
                        label: "View Employee",
                        type: "blue",
                        closeOnClick: false,
                        onClick: () => navigate(`/hrd/employeedatamanagement/${result?.employeeId}`),
                    },
                    { label: "Add Another", type: "green", onClick: () => {} },
                ]}
            />

            {/* Error */}
            <ModalComponent
                isOpen={errorModal.open}
                onClose={() => setErrorModal({ open: false, message: "" })}
                title="Warning"
                body={errorModal.message}
                buttons={[{ label: "OK", type: "red", onClick: () => {} }]}
            />
        </div>
    );
};

export default EmployeeCreateComponent;
