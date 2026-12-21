import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { 
    FaUser, FaRing, FaUsers, FaGraduationCap, FaBriefcase, 
    FaSave, FaMapMarkerAlt, FaTimes, FaFileAlt, FaSitemap 
} from 'react-icons/fa';
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
import InputField from "../ButtonsComponents/InputField";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import Breadcrumb from "../SharedComponents/Breadcrumb";
import {
    fetchNationalityData,
    fetchReligionData,
    fetchProvinceData,
    fetchCityData,
    fetchBarangayData,
    fetchDivisionData,
} from "../../states/OnlineApplicationState/Action";
import {
    fetchEmployeeData,
    updateEmployeeData,
    fetchEmployeeResume,
    fetchDepartmentTemplateData,
    fetchGoldenRankTemplateData,
} from "../../states/HumanResourcesState/Action";
import { getFormatDate, getDateInputValue } from "../../GlobalFunction/FormatDate";
import { toTitleCase } from "../../GlobalFunction/TextFormat";

// Searchable dropdown bound to react-hook-form. The form keeps the whole picked object (e.g. the department row),
// so the payload code reads its fields directly.
const FormSearchSelect = ({ name, control, list, label, labelKey, valueKey, onPicked }) => {
    const items = Array.isArray(list) ? list : [];
    const options = items.map((item) => ({ value: item[valueKey], label: String(item[labelKey] ?? ""), item }));
    return (
        <Controller
            name={name}
            control={control}
            render={({ field }) => (
                <SearchableSelect
                    label={label}
                    options={options}
                    value={field.value ? options.find((o) => o.value === field.value[valueKey]) || null : null}
                    onChange={(opt) => {
                        field.onChange(opt?.item ?? null);
                        onPicked?.(opt?.item ?? null);
                    }}
                    placeholder={`Search ${label.toLowerCase()}...`}
                    noOptionsMessage={`No ${label.toLowerCase()} found`}
                    isClearable
                    showSearchIcon={false}
                />
            )}
        />
    );
};

const EMPTY_EMPLOYEE = {};

// Sets a dropdown field to the list row whose `key` equals the saved id (compared as text: 7 and "7" match).
// Leaves the field alone when there is no saved id or the list has no such row.
// `record` is the loaded employee: a reload re-applies the value after the form reset cleared it.
// Text fields shown and saved in word case (toTitleCase). Email, mobile no., ages, dates and license no. are not changed.
const TITLE_CASE_FIELDS = [
    "Fname", "Mname", "Lname", "Nickname", "Gender", "PlaceOfBirth", "DesiredPosition", "HomeStreet", "CivilStatus",
    "NameOfSpouse", "SpouseOccupation", "FathersFullname", "FathersOccupation", "MothersFullname", "MothersOccupation",
    "SchoolName", "Degree",
];
const titleCaseFields = (values) => {
    const out = { ...values };
    TITLE_CASE_FIELDS.forEach((key) => { if (typeof out[key] === "string") out[key] = toTitleCase(out[key]); });
    return out;
};
const usePrefill = (setValue, name, list, key, id, record) => {
    useEffect(() => {
        if (id === null || id === undefined || id === "" || !Array.isArray(list) || list.length === 0) return;
        const item = list.find((row) => String(row?.[key]) === String(id));
        if (item) setValue(name, item);
    }, [setValue, name, list, key, id, record]);
};
/**
 * EmployeeDataManagementComponent - Standalone page component for editing employee information
 * Gets employeeId from URL params
 */
const EmployeeDataManagementComponent = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { employeeId } = useParams(); // Get from URL
    const formatDate = getFormatDate;
    const toDateInputValue = getDateInputValue;

    // ─── Form Setup ───────────────────────────────────────────────────────────
    const {
        register,
        handleSubmit,
        reset,
        control,
        watch,
        setValue,
        formState: { errors, isDirty }
    } = useForm({
        mode: "onChange",
        defaultValues: {
            EmployeeId: "",
            EmployeeNumber: "",
            EmployeeAppId: "",
            Fname: "",
            Mname: "",
            Lname: "",
            Nickname: "",
            Gender: "",
            TempEmail: "",
            DesiredPosition: "",
            EmployeeCategory: "",
            // Organizational Assignment
            DepartmentId: "",
            DepartmentName: "",
            GoldenRankChildId: "",
            GoldenRankName: "",
            DivisionId: "",
            DivisionName: "",
            // Personal Information
            DateOfBirth: "",
            PlaceOfBirth: "",
            MobilePhoneNo: "",
            ReligionId: "",
            ReligionName: "",
            NationalityId: "",
            NationalityName: "",
            CivilStatus: "",
            NameOfSpouse: "",
            SpouseOccupation: "",
            NoOfyearsMarried: "",
            NoOfChildren: "",
            AgeEldestChild: "",
            AgeYoungestChild: "",
            IsPregnant: "",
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
            ProvinceCode: "",
            ProvinceName: "",
            CityCode: "",
            CityName: "",
            BrgyCode: "",
            BrgyName: "",
            HomeStreet: "",
            DateCreated: "",
            ActiveStatus: "",
            Nationality: null,
            Religion: null,
            Province: null,
            City: null,
            Barangay: null,
            Department: null,
            GoldenRank: null,
            Division: null,
        }
    });

    // ─── Redux State ──────────────────────────────────────────────────────────
    // Loaded by EmployeeId (the Employee Directory opens this page with the EmployeeId)
    const employeeData = useSelector(state => state.hr.employeeDataState?.data) || EMPTY_EMPLOYEE;
    const employeeLoading = useSelector(state => state.hr.employeeDataState?.loading || false);
    const employeeError = useSelector(state => state.hr.employeeDataState?.error || "");
    const saving = useSelector(state => state.hr.updateEmployeeDataState?.loading || false);
    const divisionList = useSelector(state => state.online.divisionState?.data || []);
    const nationalityList = useSelector(state => state.online.nationalityState?.data || []);
    const religionList = useSelector(state => state.online.religionState?.data || []);
    const provinceList = useSelector(state => state.online.provinceState?.data || []);
    const cityList = useSelector(state => state.online.cityState?.data || []);
    const brgyList = useSelector(state => state.online.barangayState?.data || []);
    const departmentList = useSelector(state => state.hr.departmentState?.data || []);
    // Golden Rank (HR Templates): saved as EmployeePositionsTable.GoldenRankChildId; it drives the basic salary
    const goldenRankList = useSelector(state => state.hr.goldenRankState?.data || []);

    // ─── Modal State ──────────────────────────────────────────────────────────
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [formData, setFormData] = useState(null);
    const [saveError, setSaveError] = useState("");

    // ─── Fetch Initial Data ───────────────────────────────────────────────────
    useEffect(() => {
        if (employeeId) {
            dispatch(fetchEmployeeData(employeeId));
            dispatch(fetchNationalityData());
            dispatch(fetchReligionData());
            dispatch(fetchProvinceData());
            dispatch(fetchDepartmentTemplateData());
            dispatch(fetchGoldenRankTemplateData());
            dispatch(fetchDivisionData());
        }
    }, [employeeId, dispatch]);

    // ─── Populate Form with Employee Data ────────────────────────────────────
    useEffect(() => {
        if (!employeeData || !employeeId) return;

        reset(titleCaseFields({
            EmployeeId: employeeData.EmployeeId ?? "",
            EmployeeNumber: employeeData.EmployeeNumber ?? "",
            EmployeeAppId: employeeData.EmployeeAppId ?? "",
            Fname: employeeData.Fname ?? "",
            Mname: employeeData.Mname ?? "",
            Lname: employeeData.Lname ?? "",
            Nickname: employeeData.Nickname ?? "",
            Gender: employeeData.Gender ?? "",
            TempEmail: employeeData.TempEmail ?? "",
            DesiredPosition: employeeData.DesiredPosition ?? "",
            EmployeeCategory: employeeData.EmployeeCategory ?? "",
            // Organizational Assignment
            DepartmentId: employeeData.DepartmentId ?? "",
            DepartmentName: employeeData.DepartmentName ?? "",
            GoldenRankChildId: employeeData.GoldenRankChildId ?? "",
            GoldenRankName: employeeData.GoldenRankName ?? "",
            DivisionId: employeeData.DivisionId ?? "",
            DivisionName: employeeData.DivisionName ?? "",
            // Personal Information
            DateOfBirth: toDateInputValue(employeeData.DateOfBirth),
            PlaceOfBirth: employeeData.PlaceOfBirth ?? "",
            MobilePhoneNo: employeeData.MobilePhoneNo ?? "",
            ReligionId: employeeData.ReligionId ?? "",
            ReligionName: employeeData.ReligionName ?? "",
            NationalityId: employeeData.NationalityId ?? "",
            NationalityName: employeeData.NationalityName ?? "",
            CivilStatus: employeeData.CivilStatus ?? "",
            NameOfSpouse: employeeData.NameOfSpouse ?? "",
            SpouseOccupation: employeeData.SpouseOccupation ?? "",
            NoOfyearsMarried: employeeData.NoOfyearsMarried ?? "",
            NoOfChildren: employeeData.NoOfChildren ?? "",
            AgeEldestChild: employeeData.AgeEldestChild ?? "",
            AgeYoungestChild: employeeData.AgeYoungestChild ?? "",
            IsPregnant: employeeData.IsPregnant ?? "",
            FathersFullname: employeeData.FathersFullname ?? "",
            FathersAge: employeeData.FathersAge ?? "",
            FathersOccupation: employeeData.FathersOccupation ?? "",
            MothersFullname: employeeData.MothersFullname ?? "",
            MothersAge: employeeData.MothersAge ?? "",
            MothersOccupation: employeeData.MothersOccupation ?? "",
            NoOfSiblings: employeeData.NoOfSiblings ?? "",
            PrevEmployed: employeeData.PrevEmployed ?? "",
            PlanToWorkAbroad: employeeData.PlanToWorkAbroad ?? "",
            TargetYear: employeeData.TargetYear ?? "",
            TeachingLicense: employeeData.TeachingLicense ?? "",
            DateOfExamination: toDateInputValue(employeeData.DateOfExamination),
            SchoolName: employeeData.SchoolName ?? "",
            From: toDateInputValue(employeeData.From),
            To: toDateInputValue(employeeData.To),
            Degree: employeeData.Degree ?? "",
            ProvinceCode: employeeData.ProvinceCode ?? "",
            ProvinceName: employeeData.ProvinceName ?? "",
            CityCode: employeeData.CityCode ?? "",
            CityName: employeeData.CityName ?? "",
            BrgyCode: employeeData.BrgyCode ?? "",
            BrgyName: employeeData.BrgyName ?? "",
            HomeStreet: employeeData.HomeStreet ?? "",
            DateCreated: employeeData.DateCreated ?? "",
            ActiveStatus: employeeData.ActiveStatus ?? "",
            Nationality: null,
            Religion: null,
            Province: null,
            City: null,
            Barangay: null,
            Department: null,
            GoldenRank: null,
            Division: null,
        }));
    }, [employeeData, employeeId, reset]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Word case (GlobalFunction/TextFormat): "arkite" -> "Arkite" ─────────
    // Applied when the record loads, when the user leaves the field, and again on save.
    const titleCaseRules = (name) => ({
        onBlur: (e) => {
            const formatted = toTitleCase(e.target.value);
            if (formatted !== e.target.value) setValue(name, formatted, { shouldDirty: true });
        },
    });

    // ─── Pre-fill the dropdowns from the saved IDs / codes ───────────────────
    // Matched by ID or code (names can differ in spelling or case). Runs after the form reset above,
    // and again when a list arrives later (e.g. cities load after the province is set).
    usePrefill(setValue, "Nationality", nationalityList, "NationalityId", employeeData.NationalityId, employeeData);
    usePrefill(setValue, "Religion", religionList, "ReligionId", employeeData.ReligionId, employeeData);
    usePrefill(setValue, "Province", provinceList, "province_code", employeeData.ProvinceCode, employeeData);
    usePrefill(setValue, "City", cityList, "city_code", employeeData.CityCode, employeeData);
    usePrefill(setValue, "Barangay", brgyList, "brgy_code", employeeData.BrgyCode, employeeData);
    usePrefill(setValue, "Department", departmentList, "DepChildId", employeeData.DepChildId, employeeData);
    usePrefill(setValue, "GoldenRank", goldenRankList, "GoldenRankChildId", employeeData.GoldenRankChildId, employeeData);
    usePrefill(setValue, "Division", divisionList, "DivId", employeeData.DivId, employeeData);

    // ─── Watch Form Fields ────────────────────────────────────────────────────
    const province = watch("Province");
    const city = watch("City");
    const civilStatus = watch("CivilStatus");

    // ─── Fetch Cities when Province Changes ──────────────────────────────────
    useEffect(() => {
        if (!province?.province_code) return;
        dispatch(fetchCityData(province.province_code));
    }, [province?.province_code, dispatch]);

    // ─── Fetch Barangays when City Changes ───────────────────────────────────
    useEffect(() => {
        if (!city?.city_code) return;
        dispatch(fetchBarangayData(city.city_code));
    }, [city?.city_code, dispatch]);


    // The head shown is the selected department's head (set per department in HR Templates)
    const selectedDepartment = watch("Department");
    // ─── Handle View Resume ───────────────────────────────────────────────────
    const handleViewResume = async () => {
        if (employeeData?.EmployeeId) {
            const result = await dispatch(fetchEmployeeResume(employeeData.EmployeeId));
            if (!result.ok) {
                alert('Failed to open resume. Please try again.');
            }
        } else {
            alert('No resume file available for this employee.');
        }
    };

    // ─── Handle Form Submit ───────────────────────────────────────────────────
    // A field failed validation (e.g. an invalid email): say why instead of doing nothing
    const onInvalid = (fieldErrors) => {
        const messages = Object.values(fieldErrors || {}).map((err) => err?.message).filter(Boolean);
        setSaveError(messages.length ? `Please fix the form: ${[...new Set(messages)].join(", ")}.` : "Please check the form for errors.");
    };
    const onSubmit = (data) => {
        setFormData(data);
        setIsConfirmModalOpen(true);
    };

    // ─── Handle Confirm Submit ────────────────────────────────────────────────
    // POST hr/update-employee-data (UpdateEmployeeDataDto)
    const handleConfirmSubmit = async () => {
        if (!formData || saving) return;
        const date = (value) => (value ? value : null);
        const payload = titleCaseFields({
            EmployeeId: Number(employeeData.EmployeeId || employeeId),
            Fname: formData.Fname,
            Mname: formData.Mname,
            Lname: formData.Lname,
            Nickname: formData.Nickname,
            Gender: formData.Gender,
            TempEmail: formData.TempEmail,
            DateOfBirth: date(formData.DateOfBirth),
            PlaceOfBirth: formData.PlaceOfBirth,
            MobilePhoneNo: formData.MobilePhoneNo,
            ReligionId: formData.Religion?.ReligionId ?? null,
            NationalityId: formData.Nationality?.NationalityId ?? null,
            DesiredPosition: formData.DesiredPosition,
            DepChildId: formData.Department?.DepChildId ?? null,
            // Position is no longer edited here: send the saved one back unchanged (work schedules use it)
            PosChildId: employeeData.PosChildId ?? null,
            GoldenRankChildId: formData.GoldenRank?.GoldenRankChildId ?? null,
            DivId: formData.Division?.DivId ?? null,
            ProvinceCode: formData.Province?.province_code ?? null,
            ProvinceName: formData.Province?.province_name ?? null,
            CityCode: formData.City?.city_code ?? null,
            CityName: formData.City?.city_name ?? null,
            BrgyCode: formData.Barangay?.brgy_code ?? null,
            BrgyName: formData.Barangay?.brgy_name ?? null,
            HomeStreet: formData.HomeStreet,
            CivilStatus: formData.CivilStatus,
            NameOfSpouse: formData.NameOfSpouse,
            SpouseOccupation: formData.SpouseOccupation,
            NoOfyearsMarried: formData.NoOfyearsMarried,
            NoOfChildren: formData.NoOfChildren,
            AgeEldestChild: formData.AgeEldestChild,
            AgeYoungestChild: formData.AgeYoungestChild,
            IsPregnant: formData.IsPregnant,
            FathersFullname: formData.FathersFullname,
            FathersAge: formData.FathersAge,
            FathersOccupation: formData.FathersOccupation,
            MothersFullname: formData.MothersFullname,
            MothersAge: formData.MothersAge,
            MothersOccupation: formData.MothersOccupation,
            NoOfSiblings: formData.NoOfSiblings,
            PrevEmployed: formData.PrevEmployed,
            PlanToWorkAbroad: formData.PlanToWorkAbroad,
            TargetYear: formData.TargetYear,
            TeachingLicense: formData.TeachingLicense,
            DateOfExamination: date(formData.DateOfExamination),
            SchoolName: formData.SchoolName,
            From: date(formData.From),
            To: date(formData.To),
            Degree: formData.Degree,
        });

        const res = await dispatch(updateEmployeeData(payload));
        setIsConfirmModalOpen(false);
        if (!res.ok) {
            setSaveError(res.error || "Could not save the employee. Please try again.");
            return;
        }
        setIsSuccessModalOpen(true);
        dispatch(fetchEmployeeData(employeeId));   // show what was stored
    };
    // ─── Handle Back Navigation ───────────────────────────────────────────────
    const handleBack = () => {
        if (isDirty) {
            const confirmLeave = window.confirm('You have unsaved changes. Are you sure you want to leave?');
            if (!confirmLeave) return;
        }
        navigate(-1); // Go back to previous page
    };

    // ─── Handle Success ───────────────────────────────────────────────────────
    const handleSuccessClose = () => {
        setIsSuccessModalOpen(false);
        navigate(-1); // Go back to employee list
    };

    if (!employeeId) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <p className="text-red-600 font-semibold">No employee ID provided</p>
                    <button
                        onClick={() => navigate(-1)}
                        className="mt-4 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    const breadcrumbItems = [
        { label: 'Human Resources', href: '/hrd/dashboard' },
        { label: 'Employee Directory', href: '/hrd/employee-list' },
        { label: 'Employee Data Management', href: `/hrd/employeedatamanagement/${employeeId}` },
    ];

    return (
        <div className="flex-1 min-h-screen bg-gray-50 px-4 py-2">
            {/* Breadcrumb */}
            <div className="mb-2">
                <Breadcrumb items={breadcrumbItems} />
                <div className="flex items-center justify-between mt-1">
                    <h2 className="text-sm font-bold text-black">
                        Employee Data Management - {employeeData.EmployeeNumber || 'N/A'}
                    </h2>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleBack}
                            className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-medium rounded-lg flex items-center gap-2 transition-all duration-200"
                        >
                            <FaTimes size={14} />
                            <span>Back</span>
                        </button>
                        {employeeData?.EmployeeId && (
                            <button
                                type="button"
                                onClick={handleViewResume}
                                className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg flex items-center gap-2 transition-all duration-200"
                            >
                                <FaFileAlt size={14} />
                                <span>View Resume</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-full mx-auto">
                {employeeLoading ? (
                    <div className="flex items-center justify-center py-20 bg-white rounded-lg shadow">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
                            <p className="mt-4 text-gray-600">Loading employee data...</p>
                        </div>
                    </div>
                ) : employeeError ? (
                    <div className="py-12 bg-white rounded-lg shadow text-center">
                        <p className="text-red-600 font-semibold">{employeeError}</p>
                        <button
                            type="button"
                            onClick={() => dispatch(fetchEmployeeData(employeeId))}
                            className="mt-4 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                        >
                            Try again
                        </button>
                    </div>
                ) : (
                    <div>
                        {/* Main Content Area */}
                        <div className="flex-1">
                        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-3">
                                {/* Personal Information Card */}
                                <div className="bg-white rounded-lg shadow border border-gray-200">
                                    <div className="bg-gradient-to-r from-blue-50 to-green-50 px-3 py-2 border-b border-gray-200">
                                        <div className="flex items-center gap-2">
                                            <div className="bg-green-600 p-1 rounded">
                                                <FaUser className="text-white text-xs" />
                                            </div>
                                            <h3 className="text-sm font-bold text-gray-800">Personal Information</h3>
                                        </div>
                                    </div>
                                    <div className="p-3">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                            <InputField name="Fname" label="First Name" register={register} rules={titleCaseRules("Fname")} isEditing={true} />
                                            <InputField name="Mname" label="Middle Name" register={register} rules={titleCaseRules("Mname")} isEditing={true} />
                                            <InputField name="Lname" label="Last Name" register={register} rules={titleCaseRules("Lname")} isEditing={true} />
                                            <InputField name="Nickname" label="Nickname" register={register} rules={titleCaseRules("Nickname")} isEditing={true} />
                                            <InputField name="Gender" label="Gender" register={register} rules={titleCaseRules("Gender")} isEditing={true} />
                                            <InputField name="DateOfBirth" label="Date of Birth" register={register} isEditing={true} type="date" />
                                            <InputField name="PlaceOfBirth" label="Place of Birth" register={register} rules={titleCaseRules("PlaceOfBirth")} isEditing={true} />
                                            <InputField name="TempEmail" label="Email Address" register={register} isEditing={true} type="email" />
                                            <InputField name="MobilePhoneNo" label="Mobile Phone No." register={register} isEditing={true} />
                                            <FormSearchSelect name="Nationality" control={control} list={nationalityList} label="Nationality" labelKey="NationalityName" valueKey="NationalityId" />
                                            <FormSearchSelect name="Religion" control={control} list={religionList} label="Religion" labelKey="ReligionName" valueKey="ReligionId" />
                                            <InputField name="DesiredPosition" label="Desired Position" register={register} rules={titleCaseRules("DesiredPosition")} isEditing={true} />
                                        </div>
                                    </div>
                                </div>

                                {/* Organizational Assignment Card */}
                                <div className="bg-white rounded-lg shadow border border-gray-200">
                                    <div className="bg-gradient-to-r from-cyan-50 to-teal-50 px-3 py-2 border-b border-gray-200">
                                        <div className="flex items-center gap-2">
                                            <div className="bg-cyan-600 p-1 rounded">
                                                <FaSitemap className="text-white text-xs" />
                                            </div>
                                            <h3 className="text-sm font-bold text-gray-800">Organizational Assignment</h3>
                                        </div>
                                    </div>
                                    <div className="p-3">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                            <FormSearchSelect
                                                name="Department"
                                                control={control}
                                                list={departmentList}
                                                label="Department"
                                                labelKey="DepartmentName"
                                                valueKey="DepChildId"
                                            />
                                            <FormSearchSelect
                                                name="GoldenRank"
                                                control={control}
                                                list={goldenRankList}
                                                label="Golden Rank"
                                                labelKey="GoldenRankName"
                                                valueKey="GoldenRankChildId"
                                            />
                                            <FormSearchSelect
                                                name="Division"
                                                control={control}
                                                list={divisionList}
                                                label="Division"
                                                labelKey="DivName"
                                                valueKey="DivId"
                                            />
                                            <div>
                                                <label className="block mb-2 text-sm font-medium text-gray-900"><strong>Department Head</strong></label>
                                                <div className="px-3 py-2.5 border border-gray-200 bg-gray-50 rounded-lg text-sm text-gray-700 min-h-[40px]">
                                                    {selectedDepartment?.DepartmentHeadName || "No head assigned to this department"}
                                                </div>
                                                <p className="text-[11px] text-gray-500 mt-1">Set per department in HR Templates.</p>
                                            </div>
                                            
                                        </div>
                                    </div>
                                </div>

                                {/* Address Information Card */}
                                <div className="bg-white rounded-lg shadow border border-gray-200">
                                    <div className="bg-gradient-to-r from-blue-50 to-green-50 px-3 py-2 border-b border-gray-200">
                                        <div className="flex items-center gap-2">
                                            <div className="bg-blue-600 p-1 rounded">
                                                <FaMapMarkerAlt className="text-white text-xs" />
                                            </div>
                                            <h3 className="text-sm font-bold text-gray-800">Address Information</h3>
                                        </div>
                                    </div>
                                    <div className="p-3">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                            <FormSearchSelect
                                                name="Province" control={control} list={provinceList} label="Province"
                                                labelKey="province_name" valueKey="province_code"
                                                onPicked={() => { setValue("City", null, { shouldDirty: true }); setValue("Barangay", null, { shouldDirty: true }); }}
                                            />
                                            <FormSearchSelect
                                                name="City" control={control} list={cityList} label="City/Municipality"
                                                labelKey="city_name" valueKey="city_code"
                                                onPicked={() => setValue("Barangay", null, { shouldDirty: true })}
                                            />
                                            <FormSearchSelect name="Barangay" control={control} list={brgyList} label="Barangay" labelKey="brgy_name" valueKey="brgy_code" />
                                            <div className="md:col-span-2 lg:col-span-4">
                                                <InputField name="HomeStreet" label="House No. / Street" register={register} rules={titleCaseRules("HomeStreet")} isEditing={true} />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Civil Status Field */}
                                <div className="bg-white rounded-lg shadow border border-gray-200 p-3">
                                    <InputField name="CivilStatus" label="Civil Status" register={register} rules={titleCaseRules("CivilStatus")} isEditing={true} />
                                </div>

                                {/* Spouse Information Card - Conditional */}
                                {civilStatus && civilStatus.toLowerCase() !== "single" && (
                                    <div className="bg-white rounded-lg shadow border border-gray-200">
                                        <div className="bg-gradient-to-r from-pink-50 to-purple-50 px-3 py-2 border-b border-gray-200">
                                            <div className="flex items-center gap-2">
                                                <div className="bg-pink-600 p-1 rounded">
                                                    <FaRing className="text-white text-xs" />
                                                </div>
                                                <h3 className="text-sm font-bold text-gray-800">Spouse Information</h3>
                                            </div>
                                        </div>
                                        <div className="p-3">
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                                <InputField name="NameOfSpouse" label="Full Name" register={register} rules={titleCaseRules("NameOfSpouse")} isEditing={true} />
                                                <InputField name="SpouseOccupation" label="Occupation" register={register} rules={titleCaseRules("SpouseOccupation")} isEditing={true} />
                                                <InputField name="NoOfyearsMarried" label="Years Married" register={register} isEditing={true} />
                                                <InputField name="NoOfChildren" label="Number of Children" register={register} isEditing={true} />
                                                <InputField name="AgeEldestChild" label="Age of Eldest Child" register={register} isEditing={true} />
                                                <InputField name="AgeYoungestChild" label="Age of Youngest Child" register={register} isEditing={true} />
                                                <InputField name="IsPregnant" label="Is Pregnant?" register={register} isEditing={true} />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Parents Information Card */}
                                <div className="bg-white rounded-lg shadow border border-gray-200">
                                    <div className="bg-gradient-to-r from-indigo-50 to-blue-50 px-3 py-2 border-b border-gray-200">
                                        <div className="flex items-center gap-2">
                                            <div className="bg-indigo-600 p-1 rounded">
                                                <FaUsers className="text-white text-xs" />
                                            </div>
                                            <h3 className="text-sm font-bold text-gray-800">Parents Information</h3>
                                        </div>
                                    </div>
                                    <div className="p-3 space-y-3">
                                        {/* Father's Information */}
                                        <div>
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-5 h-5 flex items-center justify-center rounded-full bg-blue-600 text-white text-xs font-bold">
                                                    F
                                                </div>
                                                <h4 className="text-xs font-semibold text-gray-700">Father's Information</h4>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pl-7">
                                                <InputField name="FathersFullname" label="Full Name" register={register} rules={titleCaseRules("FathersFullname")} isEditing={true} />
                                                <InputField name="FathersAge" label="Age" register={register} isEditing={true} />
                                                <InputField name="FathersOccupation" label="Occupation" register={register} rules={titleCaseRules("FathersOccupation")} isEditing={true} />
                                            </div>
                                        </div>

                                        <div className="border-t border-gray-200 my-2"></div>

                                        {/* Mother's Information */}
                                        <div>
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-5 h-5 flex items-center justify-center rounded-full bg-pink-600 text-white text-xs font-bold">
                                                    M
                                                </div>
                                                <h4 className="text-xs font-semibold text-gray-700">Mother's Information</h4>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pl-7">
                                                <InputField name="MothersFullname" label="Full Name" register={register} rules={titleCaseRules("MothersFullname")} isEditing={true} />
                                                <InputField name="MothersAge" label="Age" register={register} isEditing={true} />
                                                <InputField name="MothersOccupation" label="Occupation" register={register} rules={titleCaseRules("MothersOccupation")} isEditing={true} />
                                                <InputField name="NoOfSiblings" label="Number of Siblings" register={register} isEditing={true} />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Educational Background Card */}
                                <div className="bg-white rounded-lg shadow border border-gray-200">
                                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 px-3 py-2 border-b border-gray-200">
                                        <div className="flex items-center gap-2">
                                            <div className="bg-purple-600 p-1 rounded">
                                                <FaGraduationCap className="text-white text-xs" />
                                            </div>
                                            <h3 className="text-sm font-bold text-gray-800">Highest Educational Attainment</h3>
                                        </div>
                                    </div>
                                    <div className="p-3">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                            <div className="lg:col-span-2">
                                                <InputField name="SchoolName" label="School Name" register={register} rules={titleCaseRules("SchoolName")} isEditing={true} />
                                            </div>
                                            <InputField name="From" label="From (Year)" register={register} isEditing={true} type="date" />
                                            <InputField name="To" label="To (Year)" register={register} isEditing={true} type="date" />
                                            <div className="lg:col-span-4">
                                                <InputField name="Degree" label="Degree/Course" register={register} rules={titleCaseRules("Degree")} isEditing={true} />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Employment Information Card */}
                                <div className="bg-white rounded-lg shadow border border-gray-200">
                                    <div className="bg-gradient-to-r from-orange-50 to-yellow-50 px-3 py-2 border-b border-gray-200">
                                        <div className="flex items-center gap-2">
                                            <div className="bg-orange-600 p-1 rounded">
                                                <FaBriefcase className="text-white text-xs" />
                                            </div>
                                            <h3 className="text-sm font-bold text-gray-800">Employment Information</h3>
                                        </div>
                                    </div>
                                    <div className="p-3">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                            <InputField name="PrevEmployed" label="Previously Employed" register={register} isEditing={true} />
                                            <InputField name="PlanToWorkAbroad" label="Plan to Work Abroad" register={register} isEditing={true} />
                                            <InputField name="TargetYear" label="Target Year" register={register} isEditing={true} />
                                            <InputField name="TeachingLicense" label="Teaching License No." register={register} isEditing={true} />
                                            <InputField name="DateOfExamination" label="Date of Examination" register={register} isEditing={true} type="date" />
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={handleBack}
                                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg shadow hover:shadow-lg transition-all duration-200 flex items-center gap-2"
                                    >
                                        <FaSave className="text-xs" />
                                        <span>Save Changes</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>

            {/* Confirmation Modal */}
            <ModalComponent
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                title={<span className="font-bold text-lg text-blue-700">Confirm Changes</span>}
                body="Are you sure you want to save these changes to the employee information?"
                buttons={[
                    { label: saving ? "Saving..." : "Yes, Save Changes", type: "green", onClick: handleConfirmSubmit, closeOnClick: false },
                    { label: "Cancel", type: "red", onClick: () => { if (!saving) setIsConfirmModalOpen(false); }, closeOnClick: false },
                ]}
            />

            {/* Error Modal */}
            <ModalComponent
                isOpen={Boolean(saveError)}
                onClose={() => setSaveError("")}
                title={<span className="font-bold text-lg text-red-700">Could not save</span>}
                body={saveError}
                buttons={[{ label: "OK", type: "red", onClick: () => setSaveError(""), closeOnClick: false }]}
            />

            {/* Success Modal */}
            <ModalComponent
                isOpen={isSuccessModalOpen}
                onClose={handleSuccessClose}
                title={<span className="font-bold text-lg text-green-700">Success!</span>}
                body="Employee information has been updated successfully!"
                buttons={[
                    { label: "OK", type: "green", onClick: handleSuccessClose },
                ]}
            />
        </div>
    );
};

export default EmployeeDataManagementComponent;
