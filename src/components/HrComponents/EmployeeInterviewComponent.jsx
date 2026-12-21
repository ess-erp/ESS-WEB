import { useEffect, useState, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { FaUser, FaClipboardCheck, FaTable, FaBriefcase, FaCheckCircle } from 'react-icons/fa';
import RHFListbox from "../ButtonsComponents/RHFListbox";
import InputField from "../ButtonsComponents/InputField";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import DataTable from "react-data-table-component";
import RadioGroupField from "../ButtonsComponents/RadioGroupField";
import SearchableSelect from "../ButtonsComponents/SearchableSelect";
// Removed unused imports
import {
    fetchEmployeeApplicationInfoData,
    fetchEmployeeApplicationScreeningData,
    fetchCriteriaTableData,
    fetchUpdateEmployeeScreeningData,
    fetchDepartmentTemplateData,
    fetchPositionTemplateData,
    fetchGoldenRankTemplateData,
    fetchInsertHiredEmployeeData,
    fetchDepartmentListData,
    fetchNtfCriteriaTableData,
    hireNtfApplicant,
} from "../../states/HumanResourcesState/Action";
import NtfInterviewSection, { NTF_RECOMMENDATIONS } from "./NtfInterviewSection";


// HrCriteriaTempMasterTable.AssignToUserRole of the Initial Interview criteria (rated by HR)
const HR_INTERVIEW_ROLE_ID = 10;
// Faculty criteria tables: HR Head (10), SAC (11), Assistant Principal (12), Principal (13)
const FACULTY_CRITERIA_ROLE_IDS = [10, 11, 12, 13];
// Employee Category values (lowercase) that use the HR Head + Department Head interview
const NON_FACULTY_CATEGORIES = ["non-teaching staff", "ntf", "staff"];
import { fetchDivisionData, fetchCampusData } from "../../states/OnlineApplicationState/Action";

const customStyles = {
    headRow: {
        style: {
            backgroundColor: '#027407',
            color: '#ffffff',
            fontWeight: 'bold',
            fontSize: '14px',
        },
    },
    headCells: {
        style: {
            color: '#ffffff',
        },
    },
};

const EmployeeInterviewComponent = ({ isEditing, employeeAppId, userId, userRoleId }) => {

    const currUserId = userId;
    const currUserRoleId = userRoleId;
    const dispatch = useDispatch();
    const {
        register,
        handleSubmit,
        reset,
        control,
        watch,
        setValue,
        formState: { errors },
    } = useForm({
        mode: "onSubmit",
        defaultValues: {
            EmployeeId: "",
            EmployeeNumber: "",
            EmployeeAppId: "",
            EmployeeAppNo: "",
            Fullname: "",
            Nickname: "",
            Position: "",
            ApplicationThru: "",
            ApplicationThruOthers: "",
            ApplicationType: "",
            WorkExperience: "",
            NoOfYearMonth: "",
            SacFullname: "",
            ApFullname: "",
            PrincipalFullname: "",
            Campus: null,
            EmployeeCategory: null,
            EmployeeCategoryName: null,
            Recommendation: null,
            Remarks: "",
            SacUser: null,
            // SacUserId: "",
            ApUser: null,
            // ApUserId: "",
            PrincipalUser: null,
            // PrincipalUserId: "",
            Department: null,
        }
    });

    const positionList = [
        { EmployeeCategoryId: 1, EmployeeCategory: "Faculty" },
        { EmployeeCategoryId: 2, EmployeeCategory: "Non-Teaching Staff" },
        { EmployeeCategoryId: 3, EmployeeCategory: "Staff" },
        { EmployeeCategoryId: 4, EmployeeCategory: "Others" }
    ];
    
    console.log('positionList:', positionList);

    const recommendationList = [
        { RecommendationId: 1, RecommendationName: "Recommended for Teaching Demonstration (Faculty)" },
        { RecommendationId: 2, RecommendationName: "Recommended for Demonstration with reservations due to" },
        { RecommendationId: 3, RecommendationName: "Not Recommended" },
    ];

    const employeeData = useSelector(state => state.hr.employeeInfoState?.data || {});
    const employeScreeningData = useSelector(state => state.hr.employeeScreeningState?.data || {});
    const campusList = useSelector(state => state.online.campusState?.data || []);
    const departmentListState = useSelector(state => state.hr.departmentListState);
    // Label shows the template too, since department names can repeat across templates
    const departmentList = useMemo(() => {
        const rows = Array.isArray(departmentListState?.data) ? departmentListState.data : [];
        return rows.map(d => ({
            ...d,
            DepartmentLabel: d.DepTempName ? `${d.DepartmentName} (${d.DepTempName})` : d.DepartmentName,
        }));
    }, [departmentListState?.data]);
    // Saved department: the screening record first, then the applicant record (both read EmployeePositionsTable)
    const savedDepChildId = employeScreeningData?.DepChildId ?? employeeData?.DepChildId ?? null;

    // Which criteria tables show is decided by the Employee Category dropdown (the saved category until HR changes it):
    // - none / "Others": only the HR Head criteria table
    // - "Faculty": HR Head, SAC, Assistant Principal and Principal criteria tables
    // - "Non-Teaching Staff" (NTF) or "Staff": HR Head + Department Head (NtfInterviewSection)
    const ntfState = useSelector(state => state.hr.ntfCriteriaTableState);
    const ntfData = ntfState?.data;
    const selectedDepartment = watch("Department");
    const selectedCategory = watch("EmployeeCategory");
    const employeeCategoryName = String(selectedCategory?.EmployeeCategory ?? employeeData?.EmployeeCategory ?? "")
        .trim().toLowerCase();
    const isFaculty = employeeCategoryName === "faculty";
    const isNonFaculty = NON_FACULTY_CATEGORIES.includes(employeeCategoryName);
    const recommendationOptions = isNonFaculty ? NTF_RECOMMENDATIONS : recommendationList;

    useEffect(() => {
        dispatch(fetchCampusData());
        dispatch(fetchDepartmentListData());
    }, [dispatch]);

    useEffect(() => {
        dispatch(fetchEmployeeApplicationInfoData(employeeAppId));
        dispatch(fetchEmployeeApplicationScreeningData(employeeAppId));
    }, [dispatch, employeeAppId]);
    // NTF / Staff tables depend on the department: reload when HR picks another one (before it is saved)
    const selectedDepChildId = selectedDepartment?.DepChildId ?? null;
    useEffect(() => {
        if (employeeAppId) dispatch(fetchNtfCriteriaTableData(employeeAppId, selectedDepChildId));
    }, [dispatch, employeeAppId, selectedDepChildId]);
    console.log(employeeData);
    useEffect(() => {
        if (!employeeData || !isEditing) return;

        reset({
            EmployeeId: employeeData.EmployeeId ?? "",
            EmployeeNumber: employeeData.EmployeeNumber ?? "",
            EmployeeAppId: employeeData.EmployeeAppId ?? "",
            EmployeeAppNo: employeeData.EmployeeAppNo ?? "",
            Fullname: `${employeeData.Fname ?? ""} ${employeeData.Mname ?? ""} ${employeeData.Lname ?? ""}`,
            Nickname: employeeData.Nickname ?? "",
            DesiredPosition: employeeData.DesiredPosition ?? "",
            ApplicationThru: employeScreeningData.ApplicationThru ?? "",
            ApplicationThruOthers: employeScreeningData.ApplicationThruOthers ?? "",
            ApplicationType: employeScreeningData.ApplicationType ?? "",
            WorkExperience: employeScreeningData.WorkExperience ?? "",
            NoOfYearMonth: employeScreeningData.NoOfYearMonth ?? "",
            Remarks: "",
            Recommendation: "",
            Campus: null,
            EmployeeCategory: null,
            EmployeeCategoryName: null,
            SacUser: null,
            // SacUserId: "",
            ApUser: null,
            // ApUserId: "",
            PrincipalUser: null,
            // PrincipalUserId: "",
            // SetPosition: null,
        });
    }, [employeeData, employeScreeningData, isEditing, reset]);

    useEffect(() => {
        if (!isEditing || !employeeData?.CampusName || !campusList.length) return;

        const campus = campusList.find(
            c => c.CampusName === employeeData.CampusName
        );

        if (campus) {
            setValue("Campus", campus);
        }
        // employeScreeningData is a dependency because the reset above clears Campus when it arrives
    }, [campusList, employeeData?.CampusName, employeScreeningData, isEditing, setValue]);

    // Pre-select the saved department (runs after the reset above for the same reason)
    useEffect(() => {
        if (!isEditing || !savedDepChildId || !departmentList.length) return;
        const department = departmentList.find(d => d.DepChildId === savedDepChildId);
        if (department) setValue("Department", department);
    }, [departmentList, savedDepChildId, employeScreeningData, isEditing, setValue]);

    useEffect(() => {
        if (!employeeData?.EmployeeCategory) return;

        const position = positionList.find(
            p => p.EmployeeCategory === employeeData.EmployeeCategory
        );

        if (position) {
            setValue("EmployeeCategory", position);
        }
    }, [employeeData, employeScreeningData, setValue]);

    console.log(employeeData);

    const selectedApplicationThru = watch("ApplicationThru");
    const selectedApplicationType = watch("ApplicationType");
    const selectedWorkExperience = watch("WorkExperience");

    const [criteriaList, setCriteriaList] = useState([]);
    const criteriaTableState = useSelector((state) => state.hr.criteriaTableState || {});
    const criteriaTable = useMemo(() => {
        return criteriaTableState.data?.data || criteriaTableState.data || [];
    }, [criteriaTableState.data]);
    const criteriaTableTotalRows = criteriaTableState.data?.totalRecords || 0;
    const criteriaTableLoading = criteriaTableState.loading || false;
    const [criteriaTableCurrentPage, setCriteriaTableCurrentPage] = useState(1);
    const [criteriaTableRowsPerPage, setCriteriaTableRowsPerPage] = useState(10);
    const [isRatingExist, setIsRatingExist] = useState(false);
    
    console.log('employeeAppId:', employeeAppId);
    console.log('criteriaTableState:', criteriaTableState);
    console.log('criteriaTable:', criteriaTable);
    console.log('criteriaTable length:', criteriaTable?.length);
    
    useEffect(() => {
        if (!employeeAppId) return;

        // if (criterialTable.length == 0) return;

        dispatch(fetchCriteriaTableData(employeeAppId, criteriaTableCurrentPage, criteriaTableRowsPerPage));
    }, [employeeAppId, criteriaTableCurrentPage, criteriaTableRowsPerPage, dispatch]);

    // useEffect(() => {
    //     if (!criteriaTable.length) return;

    //     let nameOrderMap = null;

    //     if (employeeData?.EmployeeCategory == "Faculty") {
    //         nameOrderMap = {
    //             "Initial Interview": 1,
    //             "Teaching Demonstration": 2,
    //             "Assistant Principal Interview": 3,
    //             "Principal Interview": 4
    //         };
    //     } else {
    //         nameOrderMap = {
    //             "Initial Interview": 1,
    //             "Department Head Interview": 2
    //         };
    //     }

    //     // const hasRatings = criteriaTable?.some(master =>
    //     //     master.CriteriaChildTableDtos?.some(child => child.Rating != null)
    //     // );

    //     // console.log(hasRatings);
    //     // let flattened = [];

    //     // if (!hasRatings) {

    //     //     flattened = criteriaTable
    //     //         .sort((a, b) =>
    //     //             nameOrderMap[a.CriteriaTempName] - nameOrderMap[b.CriteriaTempName]
    //     //         )
    //     //         .flatMap(master =>
    //     //             master.CriteriaChildTableDtos.map(child => ({
    //     //                 ...child,
    //     //                 CriteriaId: master.CriteriaId,
    //     //                 CriteriaTempName: master.CriteriaTempName
    //     //             }))
    //     //         );
    //     //     setIsRatingExist(false);
    //     // } else {
    //     //     flattened = criteriaTable
    //     //         .sort((a, b) =>
    //     //             nameOrderMap[a.CriteriaTempName] - nameOrderMap[b.CriteriaTempName]
    //     //         )
    //     //         .flatMap(master =>
    //     //             master.CriteriaChildTableDtos.map(child => ({
    //     //                 ...child,
    //     //                 CriteriaId: master.CriteriaId,
    //     //                 CriteriaTempName: master.CriteriaTempName,
    //     //                 Rating: child.Rating // 👈 important
    //     //             }))
    //     //         );
    //     //     setIsRatingExist(true);
    //     // }

    //     // setCriteriaList(flattened);

    // }, [criteriaTable, employeeData]);

    // const [ratings, setRatings] = useState({});
    
    // // Initialize ratings from existing data when criteriaTable changes
    // useEffect(() => {
    //     if (criteriaTable.length == 0) return;

    //     const initialRatings = {};

    //     criteriaTable.forEach(master => {
    //         master.CriteriaChildTableDtos?.forEach(child => {
    //             if (child.Rating != null) {
    //                 initialRatings[child.CriteriaChildId] = Number(child.Rating);
    //             }
    //         });
    //     });

    //     setRatings(initialRatings);
    // }, [criteriaTable]);

    console.log('Criteria Table:', criteriaTable);

    // Faculty-table templates shown for the chosen category: Faculty -> HR Head, SAC, AP, Principal;
    // otherwise (no category / Others) -> HR Head only. NTF / Staff use NtfInterviewSection instead.
    const visibleCriteria = useMemo(() => {
        const roleIds = isFaculty ? FACULTY_CRITERIA_ROLE_IDS : [HR_INTERVIEW_ROLE_ID];
        return criteriaTable.filter(c => roleIds.includes(Number(c.UserRoleId)));
    }, [criteriaTable, isFaculty]);

    // Step 3: Add state for ratings
    const [ratings, setRatings] = useState({});

    // Initialize ratings from backend data
    useEffect(() => {
        // NTF / Staff ratings come from the NTF table (HR's own rating set), see the effect below
        if (isNonFaculty || !visibleCriteria.length) return;

        const initialRatings = {};
        visibleCriteria.forEach(master => {
            master.CriteriaChildTableDtos?.forEach(child => {
                if (child.Rating != null) {
                    initialRatings[child.CriteriaChildId] = String(child.Rating);
                }
            });
        });

        setRatings(initialRatings);
    }, [visibleCriteria, isNonFaculty]);

    // NTF / Staff: HR's ratings are HR's own rating set (the Department Head's set is separate)
    useEffect(() => {
        if (!isNonFaculty || !ntfData?.HrCriteria) return;
        const initialRatings = {};
        ntfData.HrCriteria.forEach(c => Object.assign(initialRatings, c.Rating?.Ratings || {}));
        setRatings(initialRatings);
    }, [isNonFaculty, ntfData]);

    // HR's own criteria: Faculty -> the Initial Interview templates of the faculty table;
    // NTF / Staff -> the HR Head templates from the NTF table, with HR's rating set
    const hrCriteria = useMemo(() => {
        if (isNonFaculty) {
            return (ntfData?.HrCriteria || []).map(c => ({
                CriteriaId: c.CriteriaId,
                CriteriaTempName: c.CriteriaTempName,
                UserRoleId: HR_INTERVIEW_ROLE_ID,
                CriteriaChildTableDtos: c.CriteriaChildTableDtos || [],
                Recommendation: c.Rating?.Recommendation,
                Remarks: c.Rating?.Remarks,
            }));
        }
        return criteriaTable.filter(c => Number(c.UserRoleId) === HR_INTERVIEW_ROLE_ID);
    }, [criteriaTable, isNonFaculty, ntfData]);
    // Saved Recommendation and Remarks fill the HR inputs
    useEffect(() => {
        const saved = hrCriteria.find(c => c.Recommendation || c.Remarks);
        if (!saved) return;
        const recommendation = recommendationOptions.find(r => r.RecommendationName === saved.Recommendation);
        if (recommendation) setValue("Recommendation", recommendation);
        if (saved.Remarks) setValue("Remarks", saved.Remarks);
        // employeScreeningData: re-apply after the reset effect clears these fields
    }, [hrCriteria, employeScreeningData, setValue]); // eslint-disable-line react-hooks/exhaustive-deps

    // Handler for rating changes
    const handleRatingChange = (criteriaChildId, ratingValue) => {
        setRatings(prev => ({
            ...prev,
            [criteriaChildId]: ratingValue
        }));
    };

    // Step 4: Add interactive radio buttons
    const criteriaColumn = [
        {
            name: 'Criteria Name',
            selector: row => row.CriteriaName,
            sortable: true,
            wrap: true,
            width: '40%'
        },
        {
            name: 'Poor (1)',
            cell: (row) => (
                <input
                    type="radio"
                    name={`rating-${row.CriteriaChildId}`}
                    value="1"
                    checked={ratings[row.CriteriaChildId] === "1"}
                    onChange={() => handleRatingChange(row.CriteriaChildId, "1")}
                    disabled={!isEditing}
                    className="cursor-pointer w-4 h-4"
                />
            ),
            center: true,
            width: '15%'
        },
        {
            name: 'Marginal (2)',
            cell: (row) => (
                <input
                    type="radio"
                    name={`rating-${row.CriteriaChildId}`}
                    value="2"
                    checked={ratings[row.CriteriaChildId] === "2"}
                    onChange={() => handleRatingChange(row.CriteriaChildId, "2")}
                    disabled={!isEditing}
                    className="cursor-pointer w-4 h-4"
                />
            ),
            center: true,
            width: '15%'
        },
        {
            name: 'Good (3)',
            cell: (row) => (
                <input
                    type="radio"
                    name={`rating-${row.CriteriaChildId}`}
                    value="3"
                    checked={ratings[row.CriteriaChildId] === "3"}
                    onChange={() => handleRatingChange(row.CriteriaChildId, "3")}
                    disabled={!isEditing}
                    className="cursor-pointer w-4 h-4"
                />
            ),
            center: true,
            width: '15%'
        },
        {
            name: 'Excellent (4)',
            cell: (row) => (
                <input
                    type="radio"
                    name={`rating-${row.CriteriaChildId}`}
                    value="4"
                    checked={ratings[row.CriteriaChildId] === "4"}
                    onChange={() => handleRatingChange(row.CriteriaChildId, "4")}
                    disabled={!isEditing}
                    className="cursor-pointer w-4 h-4"
                />
            ),
            center: true,
            width: '15%'
        }
    ];


    // Commented out: These selectors depend on removed fetch calls
    // const sacUserList = useSelector((state) => state.hr.sacUserState?.data || []);
    // const apUserList = useSelector((state) => state.hr.apUserState?.data || []);
    // const principalUserList = useSelector((state) => state.hr.principalUserState?.data || []);

    // Removed: fetchSacUserData, fetchApUserData, fetchPrincipalUserData

    // console.log(sacUserList);
    // console.log(apUserList);
    // console.log(principalUserList);
    // const userLists = {
    //     11: sacUserList,
    //     12: apUserList,
    //     13: principalUserList
    // };

    const departmentTemplateList = useSelector((state) => state.hr.departmentState.data || []);
    const positionStatusList = useSelector((state) => state.hr.positionState.data || []);
    const goldenRankList = useSelector((state) => state.hr.goldenRankState.data || []);
    const divisionList = useSelector((state) => state.online.divisionState.data || []);
    
    const [depList, setDepList] = useState([]);
    const [posList, setPosList] = useState([]);
    const [golList, setGolList] = useState([]);
    const [divList, setDivList] = useState([]);

    console.log(divisionList);

    useEffect(() => {
        dispatch(fetchDepartmentTemplateData());
        dispatch(fetchPositionTemplateData());
        dispatch(fetchGoldenRankTemplateData());
        dispatch(fetchDivisionData());
    }, [dispatch]);

    useEffect(() => {
        const depMappedOptions = departmentTemplateList.map((i) => ({
            value: i.DepChildId,
            label: `${i.DepartmentCode} - ${i.DepartmentName}`,
        }));
        setDepList(depMappedOptions);

        const posMappedOptions = positionStatusList.map((i) => ({
            value: i.PosChildId,
            label: `${i.PositionCode} - ${i.PositionName}`,
        }));
        setPosList(posMappedOptions);

        const golMappedOptions = goldenRankList.map((i) => ({
            value: i.GoldenRankChildId,
            label: `${i.GoldenRankCode} - ${i.GoldenRankName}`,
        }));
        setGolList(golMappedOptions);

        const divMappedOptions = divisionList.map((i) => ({
            value: i.DivId,
            label: i.DivName,
        }));
        setDivList(divMappedOptions);
    }, [departmentTemplateList, positionStatusList, goldenRankList, divisionList]);

    const [hiringData, setHiringData] = useState({
        DepartmentId: null,
        DivId: null,
        PositionId: null,
        GoldenRankId: null,
    });

    const getDropdownUser = (criteria) => {
        if (criteria.UserRoleId === 11) return "SacUser";
        if (criteria.UserRoleId === 12) return "ApUser";
        return "PrincipalUser";
    };

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

    // NTF / Staff: once the Department Head has rated (EmployeeAppTable.ActiveStatus "O-COMPLETED") the HR Head hires the
    // applicant here. Golden rank, division and department are assigned afterwards in Employee Data Management.
    const applicationStatus = ntfData?.ApplicationStatus;
    const readyToHire = isNonFaculty && applicationStatus === "O-COMPLETED";
    const isHired = isNonFaculty && applicationStatus === "Y";
    const [isHireConfirmOpen, setIsHireConfirmOpen] = useState(false);
    const [hireResult, setHireResult] = useState(null);   // { EmployeeNumber, Message }
    const isHiring = useRef(false);
    const handleHire = async () => {
        if (isHiring.current) return;
        isHiring.current = true;
        const res = await hireNtfApplicant(employeeAppId);
        isHiring.current = false;
        setIsHireConfirmOpen(false);
        if (res.ok) {
            setHireResult(res.data);
            dispatch(fetchNtfCriteriaTableData(employeeAppId, selectedDepChildId));
            dispatch(fetchEmployeeApplicationInfoData(employeeAppId));
        } else {
            setErrorModal({ open: true, message: res.message || "Could not hire the applicant. Please try again." });
        }
    };
    const [formData, setFormData] = useState(null);
    const [isHiringModalOpen, setIsHiringModalOpen] = useState(false);

    const onSubmit = (data) => {
        setFormData(data);
        setIsModalOpen(true);
        console.log(data);
        console.log(formData);
    };

    const [errorModal, setErrorModal] = useState({ open: false, message: "" });
    const isSubmitting = useRef(false); // the shared modal buttons ignore `disabled`, so block double clicks here
    const showError = (message) => setErrorModal({ open: true, message });

    // Saves the Initial Interview: screening answers, department, HR's ratings, recommendation and remarks.
    // Backend: POST hr/update-employee-screening (UpdateEmployeeScreeningDto)
    const handleConfirmSubmit = async () => {
        if (!formData || isSubmitting.current) return;

        if (!formData.Department?.DepChildId) {
            setIsModalOpen(false);
            showError("Please assign a department.");
            return;
        }
        if (!hrCriteria.length) {
            setIsModalOpen(false);
            showError("No HR Head interview criteria template is set up. Add one in HR Templates.");
            return;
        }

        // Every criteria item of HR's own template must be rated
        const CriteriaRatingDtos = [];
        const unrated = [];
        hrCriteria.forEach(criteria => {
            (criteria.CriteriaChildTableDtos || []).forEach(child => {
                const rating = ratings[child.CriteriaChildId];
                if (rating) {
                    CriteriaRatingDtos.push({
                        CriteriaId: criteria.CriteriaId,
                        CriteriaChildId: child.CriteriaChildId,
                        Rating: String(rating),
                    });
                } else {
                    unrated.push(child.CriteriaName);
                }
            });
        });
        if (unrated.length) {
            setIsModalOpen(false);
            showError(`Please rate every Initial Interview criteria. Missing: ${unrated.join(", ")}`);
            return;
        }
        if (!formData.Recommendation?.RecommendationName) {
            setIsModalOpen(false);
            showError("Please select a recommendation.");
            return;
        }

        // HR rates its own criteria; other interviewers are assigned when their user is picked
        const assignedUsers = {
            11: formData.SacUser?.UserId,
            12: formData.ApUser?.UserId,
            13: formData.PrincipalUser?.UserId,
        };
        const AssignRoleDtos = [];
        // NTF / Staff: only HR's templates are saved here; the Department Head saves their own rating.
        // Faculty / default: only the tables on screen for the chosen category.
        (isNonFaculty ? hrCriteria : visibleCriteria).forEach(criteria => {
            const roleId = Number(criteria.UserRoleId);
            if (roleId === HR_INTERVIEW_ROLE_ID) {
                AssignRoleDtos.push({
                    CriteriaId: criteria.CriteriaId,
                    UserId: currUserId,
                    Recommendation: formData.Recommendation.RecommendationName,
                    Remarks: (formData.Remarks || "").trim(),
                });
            } else if (assignedUsers[roleId]) {
                AssignRoleDtos.push({ CriteriaId: criteria.CriteriaId, UserId: assignedUsers[roleId] });
            }
        });

        const payload = {
            EmployeeAppId: Number(employeeAppId),
            ApplicationThru: formData.ApplicationThru,
            ApplicationThruOthers: formData.ApplicationThru === "5" ? formData.ApplicationThruOthers : "",
            ApplicationType: formData.ApplicationType,
            WorkExperience: formData.WorkExperience,
            NoOfYearMonth: formData.WorkExperience === "3" ? formData.NoOfYearMonth : "",
            CampusId: formData.Campus?.CampusId ?? null,
            EmployeeCategoryName: formData.EmployeeCategory?.EmployeeCategory ?? null,
            DepChildId: formData.Department.DepChildId,
            CreatedByUserId: currUserId,
            CriteriaRatingDtos,
            AssignRoleDtos,
        };

        isSubmitting.current = true;
        const res = await dispatch(fetchUpdateEmployeeScreeningData(payload));
        isSubmitting.current = false;
        setIsModalOpen(false);

        if (!res.ok) {
            showError(res.error || "Could not save the interview. Please try again.");
            return;
        }
        setIsSuccessModalOpen(true);
        // Reload the saved data so the page shows what was stored
        dispatch(fetchEmployeeApplicationInfoData(employeeAppId));
        dispatch(fetchEmployeeApplicationScreeningData(employeeAppId));
        dispatch(fetchCriteriaTableData(employeeAppId, criteriaTableCurrentPage, criteriaTableRowsPerPage));
        dispatch(fetchNtfCriteriaTableData(employeeAppId, selectedDepChildId));
    };

    // Removed: fetchDepartmentTemplateData, fetchPositionTemplateData, fetchGoldenRankTemplateData, fetchDivisionData

    // Commented out: these selectors depend on removed fetch calls
    // const departmentTemplateList = useSelector((state) => state.hr.departmentState.data || []);
    // const positionStatusList = useSelector((state) => state.hr.positionState.data || []);
    // const goldenRankList = useSelector((state) => state.hr.goldenRankState.data || []);
    // const divisionList = useSelector((state) => state.online.divisionState.data || []);
    // const departmentList = [];
    // const positionStatusList = [];
    // const goldenRankList = [];
    // const divisionList = [];
    // const [depList, setDepList] = useState([]);
    // const [posList, setPosList] = useState([]);
    // const [golList, setGolList] = useState([]);
    // const [divList, setDivList] = useState([]);

    // console.log(divisionList);

    // useEffect(() => {

    //     const depMappedOptions = departmentTemplateList.map((i) => ({
    //         value: i.DepChildId,
    //         label: `${i.DepartmentCode} - ${i.DepartmentName}`,
    //     }));
    //     setDepList(depMappedOptions);

    //     const posMappedOptions = positionStatusList.map((i) => ({
    //         value: i.PosChildId,
    //         label: `${i.PositionCode} - ${i.PositionName}`,
    //     }));
    //     setPosList(posMappedOptions);

    //     const golMappedOptions = goldenRankList.map((i) => ({
    //         value: i.GoldenRankChildId,
    //         label: `${i.GoldenRankCode} - ${i.GoldenRankName}`,
    //     }));
    //     setGolList(golMappedOptions);

    //     const divMappedOptions = divisionList.map((i) => ({
    //         value: i.DivId,
    //         label: i.DivName,
    //     }));
    //     setDivList(divMappedOptions);

    // }, [departmentTemplateList, positionStatusList, goldenRankList, divisionList]);

    // const advList = [
    //     { value: "Yes", label: "Yes" },
    //     { value: "No", label: "No" },
    // ];

    // const [hiringData, setHiringData] = useState({
    //     DepartmentId: null,
    //     DivId: null,
    //     PositionId: null,
    //     GoldenRankId: null,
    //     // IsAdviser: null,
    // });
    const handleSubmitHiring = async () => {
        const payload = {
            EmployeeAppId: employeeAppId,
            DepChildId: hiringData.DepartmentId,
            DivId: hiringData.DivId,
            PosChildId: hiringData.PositionId,
            GoldenRankChildId: hiringData.GoldenRankId,
        };

        console.log(payload);

        const res = await dispatch(fetchInsertHiredEmployeeData(payload));
        if (res.ok) {
            setIsSuccessModalOpen(true);
            if (isSuccessModalOpen == false) {
                setTimeout(() => window.location.reload(), 3000);
            }
        }
    };
    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Header Section with Status Badge */}
            <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-lg shadow p-4 text-white">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-md font-bold">Employee Interview Process</h3>
                        <p className="text-green-100 text-md mt-1">Application No: <span className="font-semibold">{employeeData?.EmployeeAppNo}</span></p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded text-xs font-medium flex items-center gap-1.5">
                            <FaCheckCircle className="text-xs" />
                            <span>Editing On</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Applicant Information Card */}
            <div className="bg-white rounded-lg shadow">
                <div className="bg-gradient-to-r from-blue-50 to-green-50 px-4 py-2 border-b border-gray-200 rounded-t-lg">
                    <div className="flex items-center gap-2">
                        <div className="bg-green-600 p-1.5 rounded">
                            <FaUser className="text-white text-sm" />
                        </div>
                        <h2 className="text-base font-bold text-gray-800">Applicant Information</h2>
                    </div>
                </div>
                <div className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <InputField name="EmployeeAppNo" label="Employee Application Number" register={register} isEditing={isEditing} displayValue={employeeData?.EmployeeAppNo} />
                        <InputField name="Fullname" label="Full Name" register={register} isEditing={isEditing} displayValue={`${employeeData.Fname ?? ""} ${employeeData.Mname ?? ""} ${employeeData.Lname ?? ""}`} />
                        <InputField name="Nickname" label="Nick Name" register={register} isEditing={isEditing} displayValue={employeeData?.Nickname} />
                        <InputField name="DesiredPosition" label="Desired Position" register={register} isEditing={isEditing} displayValue={employeeData?.DesiredPosition} />
                        <RHFListbox
                            name="Campus"
                            control={control}
                            list={campusList}
                            label="Campus"
                            labelKey="CampusName"
                            isEditing={!isEditing}
                            displayValue={employeeData.CampusName}
                        />
                        <RHFListbox
                            name="EmployeeCategory"
                            control={control}
                            list={positionList}
                            label="Employee Category"
                            labelKey="EmployeeCategory"
                            isEditing={!isEditing}
                            displayValue={employeeData.EmployeeCategory}
                        />
                        <div>
                            <RHFListbox
                                name="Department"
                                control={control}
                                list={departmentList}
                                label="Assign Department"
                                labelKey="DepartmentLabel"
                                isEditing={!isEditing}
                                displayValue={departmentList.find(d => d.DepChildId === savedDepChildId)?.DepartmentLabel || "Not assigned"}
                                required
                                error={errors.Department}
                            />
                            {departmentListState?.loading && (
                                <p className="px-2 text-xs text-gray-500">Loading departments...</p>
                            )}
                            {departmentListState?.error && !departmentListState?.loading && (
                                <p className="px-2 text-xs text-red-500">
                                    {departmentListState.error}{" "}
                                    <button type="button" className="underline" onClick={() => dispatch(fetchDepartmentListData())}>Retry</button>
                                </p>
                            )}
                            {!departmentListState?.loading && !departmentListState?.error && departmentList.length === 0 && (
                                <p className="px-2 text-xs text-gray-500">No departments found. Add them in HR Templates.</p>
                            )}
                        </div>
                        {employeScreeningData?.DateHired != null && (
                            <InputField name="DateHired" label="Date Hired" register={register} isEditing={false} displayValue={employeScreeningData?.DateHired} />
                        )}
                    </div>
                </div>
            </div>

            {/* Screening Section Card */}
            <div className="bg-white rounded-lg shadow">
                <div className="bg-gradient-to-r from-purple-50 to-blue-50 px-4 py-2 border-b border-gray-200 rounded-t-lg">
                    <div className="flex items-center gap-2">
                        <div className="bg-purple-600 p-1.5 rounded">
                            <FaClipboardCheck className="text-white text-sm" />
                        </div>
                        <h2 className="text-base font-bold text-gray-800">Screening</h2>
                    </div>
                </div>
                <div className="p-4 space-y-6">
                    {/* Application Thru Section */}
                    <div className="space-y-3">
                        <RadioGroupField
                            name="ApplicationThru"
                            label="Application Thru"
                            register={register}
                            isEditing={isEditing}
                            required
                            options={[
                                { label: "Active File", value: "1" },
                                { label: "Email", value: "2" },
                                { label: "Dropped-Off", value: "3" },
                                { label: "Job Fair", value: "4" },
                                { label: "Others", value: "5" },
                            ]}
                            error={errors.ApplicationThru}
                        />
                        {selectedApplicationThru === "5" && (
                            <div className="pl-4 border-l-2 border-purple-300">
                                <InputField
                                    name="ApplicationThruOthers"
                                    label="Please Specify"
                                    register={register}
                                    isEditing={isEditing}
                                    rules={{
                                        required:
                                            selectedApplicationThru === "5"
                                                ? "Please specify others"
                                                : false
                                    }}
                                    errors={errors.ApplicationThruOthers}
                                    errorMessage={errors.ApplicationThruOthers?.message}
                                />
                            </div>
                        )}
                    </div>

                    {/* ESS Application Type Section */}
                    <div className="space-y-3">
                        <RadioGroupField
                            name="ApplicationType"
                            label="ESS Application"
                            register={register}
                            isEditing={isEditing}
                            required
                            options={[
                                { label: "First Time Applicant", value: "1" },
                                { label: "Previous Applicant", value: "2" },
                                { label: "Returning Employee", value: "3" },
                            ]}
                            error={errors.ApplicationType}
                        />
                        {selectedApplicationType === "3" && (
                            <div className="pl-4 border-l-2 border-purple-300">
                                <InputField
                                    name="EmployeeNumber"
                                    label="Employee Number"
                                    register={register}
                                    isEditing={isEditing}
                                    displayValue={employeeData?.EmployeeNumber ?? ""}
                                />
                            </div>
                        )}
                    </div>

                    {/* Work Experience Section */}
                    <div className="space-y-3">
                        <RadioGroupField
                            name="WorkExperience"
                            label="Work Experience"
                            register={register}
                            isEditing={isEditing}
                            required
                            options={[
                                { label: "Fresh Graduate", value: "1" },
                                { label: "Experience in other industries", value: "2" },
                                { label: "With Experience", value: "3" },
                            ]}
                            error={errors.WorkExperience}
                        />
                        {selectedWorkExperience === "3" && (
                            <div className="pl-4 border-l-2 border-purple-300">
                                <InputField
                                    name="NoOfYearMonth"
                                    label="No. of Years and Months"
                                    register={register}
                                    isEditing={isEditing}
                                    rules={{
                                        required:
                                            selectedWorkExperience === "3"
                                                ? "Please specify work experience"
                                                : false
                                    }}
                                    errors={errors.NoOfYearMonth}
                                    errorMessage={errors.NoOfYearMonth?.message}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Criteria Tables Section: Faculty uses the faculty criteria table; NTF / Staff uses HR Head + Department Head */}
            {isNonFaculty && (
                <NtfInterviewSection
                    data={ntfData}
                    loading={ntfState?.loading}
                    error={ntfState?.error}
                    employeeAppId={employeeAppId}
                    hrEditable={isEditing}
                    hrRatings={ratings}
                    onHrRatingChange={handleRatingChange}
                    control={control}
                    register={register}
                    errors={errors}
                    departmentHeadName={selectedDepartment?.DepartmentHeadName}
                    depChildId={selectedDepartment?.DepChildId ?? savedDepChildId}
                    onSaved={() => dispatch(fetchNtfCriteriaTableData(employeeAppId, selectedDepChildId))}
                />
            )}
            {!isNonFaculty && visibleCriteria.map((criteria, index) => (
                <div key={criteria.CriteriaId} className="bg-white rounded-lg shadow">
                    <div className="bg-gradient-to-r from-indigo-50 to-purple-50 px-4 py-2 border-b border-gray-200 rounded-t-lg">
                        <div className="flex items-center gap-2">
                            <div className="bg-indigo-600 p-1.5 rounded">
                                <FaTable className="text-white text-sm" />
                            </div>
                            <h2 className="text-base font-bold text-gray-800">{index + 1}. {criteria.CriteriaTempName}</h2>
                        </div>
                    </div>
                    <div className="p-4">
                        {/* Show "Assign to" dropdown only if NO data exists yet (not assigned) */}
                        {!criteria.UserFullname && criteria.UserRoleId != 10 && (
                            <div className="mb-4 flex justify-end">
                                <div className="w-full md:w-80">
                                    <RHFListbox
                                        name={getDropdownUser(criteria)}
                                        control={control}
                                        list={[] /* userLists[criteria.UserRoleId] || [] */}
                                        label="Assign to"
                                        labelKey={"Fullname"}
                                        isEditing={!isEditing}
                                        divClassName="w-full"
                                    />
                                </div>
                            </div>
                        )}
                        <DataTable
                            columns={criteriaColumn}
                            data={criteria.CriteriaChildTableDtos}
                            progressPending={criteriaTableLoading}
                            pagination
                            paginationServer
                            paginationTotalRows={criteriaTableTotalRows}
                            paginationDefaultPage={criteriaTableCurrentPage}
                            onChangePage={(page) => setCriteriaTableCurrentPage(page)}
                            onChangeRowsPerPage={(newPerPage, page) => {
                                setCriteriaTableRowsPerPage(newPerPage);
                                setCriteriaTableCurrentPage(page);
                            }}
                            highlightOnHover
                            responsive
                            customStyles={customStyles}
                        />
                        
                        {/* Always show assigned user and recommendation/remarks */}
                        <div className="mt-4 space-y-3">
                            {/* Assigned User Info */}
                            {criteria.UserFullname && (
                                <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded">
                                    <p className="text-sm">
                                        <span className="font-semibold text-gray-700">Assigned to:</span>{' '}
                                        <span className="text-gray-900">{criteria.UserFullname}</span>
                                        {criteria.DateCreated && (
                                            <span className="ml-3 text-gray-600 text-xs">
                                                ({new Date(criteria.DateCreated).toLocaleString()})
                                            </span>
                                        )}
                                    </p>
                                </div>
                            )}

                            {/* Recommendation and Remarks: editable for HR's own criteria, read-only for the others */}
                            {isEditing && Number(criteria.UserRoleId) === HR_INTERVIEW_ROLE_ID ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <RHFListbox
                                    name="Recommendation"
                                    control={control}
                                    list={recommendationList}
                                    label="Recommendation"
                                    labelKey="RecommendationName"
                                    isEditing={false}
                                    divClassName=""
                                    required
                                    error={errors.Recommendation}
                                />
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-900"><strong>Remarks</strong></label>
                                    <textarea
                                        {...register("Remarks", { maxLength: { value: 500, message: "Remarks must be at most 500 characters" } })}
                                        rows={3}
                                        maxLength={500}
                                        placeholder="Enter remarks"
                                        className="w-full mt-2 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                            ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Recommendation
                                    </label>
                                    <div className="p-2 bg-gray-50 border border-gray-300 rounded text-sm">
                                        {criteria.Recommendation || 'Not yet provided'}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Remarks
                                    </label>
                                    <div className="p-2 bg-gray-50 border border-gray-300 rounded text-sm">
                                        {criteria.Remarks || 'No remarks'}
                                    </div>
                                </div>
                            </div>
                            )}
                        </div>
                    </div>
                </div>
            ))}

            {/* Submit Button Section */}
            <div className="flex justify-end gap-2">
                {/* NTF / Staff rated by the Department Head: "Hired" replaces Submit Interview */}
                {isEditing && readyToHire && (
                    <button
                        type="button"
                        className="px-6 py-2.5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-lg shadow-md hover:shadow-lg flex items-center gap-2"
                        onClick={() => setIsHireConfirmOpen(true)}
                    >
                        <FaCheckCircle className="text-sm" />
                        <span>Hired</span>
                    </button>
                )}
                {isHired && (
                    <span className="px-4 py-2.5 rounded-lg bg-green-50 border border-green-300 text-green-800 font-semibold flex items-center gap-2">
                        <FaCheckCircle className="text-sm" />
                        Hired{ntfData?.EmployeeNumber ? ` · Employee No. ${ntfData.EmployeeNumber}` : ""}
                    </span>
                )}
                {isEditing && !readyToHire && !isHired && (
                    <>
                        {/* Show "Proceed to Hiring" button if Department Head or last criteria has data */}
                        {(() => {
                            // Find the last criteria (highest UserRoleId or specific role like Department Head)
                            const lastCriteria = visibleCriteria.reduce((max, curr) => 
                                curr.UserRoleId > max.UserRoleId ? curr : max, 
                                visibleCriteria[0] || {}
                            );
                            
                            // Faculty: the last (Principal) criteria has an assigned user.
                            // NTF / Staff: the Department Head has rated. No category: not ready for hiring yet.
                            // NTF / Staff use the "Hired" button above once the status is O-COMPLETED.
                            const readyForHiring = !isNonFaculty && isFaculty && Boolean(lastCriteria?.UserFullname);
                            return readyForHiring && (
                                <button
                                    type="button"
                                    className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2"
                                    onClick={() => {
                                        // Start from the department assigned at the initial interview
                                        setHiringData(prev => ({ ...prev, DepartmentId: prev.DepartmentId ?? savedDepChildId }));
                                        setIsHiringModalOpen(true);
                                    }}
                                >
                                    <FaBriefcase className="text-sm" />
                                    <span>Proceed to Hiring</span>
                                </button>
                            );
                        })()}
                        <button
                            type="submit"
                            className="px-6 py-2.5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2"
                        >
                            <FaBriefcase className="text-sm" />
                            <span>Submit Interview</span>
                        </button>
                    </>
                )}
            </div>

            <ModalComponent
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={<span className="font-bold text-lg text-red-700">Warning</span>}
                body="Are you sure you want to submit?"
                buttons={[
                    { label: "Yes", type: "green", onClick: handleConfirmSubmit, },
                    { label: "No", type: "red", onClick: () => setIsModalOpen(false) },
                ]}
            />
            <ModalComponent
                isOpen={isSuccessModalOpen}
                onClose={() => setIsSuccessModalOpen(false)}
                title={
                    <span className="font-bold text-lg text-green-700">
                        Success
                    </span>
                }
                body="Done saving the initial interview details."
                buttons={[
                    {
                        label: "OK",
                        type: "green",
                        onClick: () => setIsSuccessModalOpen(false)
                    },
                ]}
            />
            <ModalComponent
                isOpen={errorModal.open}
                onClose={() => setErrorModal({ open: false, message: "" })}
                title={<span className="font-bold text-lg text-red-700">Error</span>}
                body={errorModal.message}
                buttons={[
                    { label: "OK", type: "red", onClick: () => setErrorModal({ open: false, message: "" }) },
                ]}
            />
            <ModalComponent
                isOpen={isHiringModalOpen}
                onClose={() => setIsHiringModalOpen(false)}
                title={<span className="font-bold text-lg text-blue-700">For hiring process</span>}
                body={
                    <div>
                        <div className="grid grid-cols-2 gap-2 pt-4 w-full">
                            <SearchableSelect
                                options={depList}
                                value={depList.find(x => x.value === hiringData.DepartmentId)}
                                onChange={(selected) =>
                                    setHiringData(prev => ({
                                        ...prev,
                                        DepartmentId: selected?.value || null
                                    }))
                                }
                                placeholder="-- Select Department --"
                                label="Assign Department"
                            />

                            <SearchableSelect
                                options={divList}
                                value={divList.find(x => x.value === hiringData.DivId)}
                                onChange={(selected) =>
                                    setHiringData(prev => ({
                                        ...prev,
                                        DivId: selected?.value || null
                                    }))
                                }
                                placeholder="-- Select Division --"
                                label="Assign Division"
                            />

                            <SearchableSelect
                                options={posList}
                                value={posList.find(x => x.value === hiringData.PositionId)}
                                onChange={(selected) =>
                                    setHiringData(prev => ({
                                        ...prev,
                                        PositionId: selected?.value || null
                                    }))
                                }
                                placeholder="-- Select Position --"
                                label="Assign Position"
                            />

                            <SearchableSelect
                                options={golList}
                                value={golList.find(x => x.value === hiringData.GoldenRankId)}
                                onChange={(selected) =>
                                    setHiringData(prev => ({
                                        ...prev,
                                        GoldenRankId: selected?.value || null
                                    }))
                                }
                                placeholder="-- Select Golden Ranking --"
                                label="Assign Golden Ranking"
                            />
                        </div>
                    </div>
                }
                buttons={[
                    { label: "Submit", type: "green", onClick: handleSubmitHiring, },
                    { label: "Cancel", type: "red", onClick: () => setIsHiringModalOpen(false) },
                ]}
                size="w-[800px]"
                maxHeight="100vh"
            />
            <ModalComponent
                isOpen={isHireConfirmOpen}
                onClose={() => setIsHireConfirmOpen(false)}
                title={<span className="font-bold text-lg text-green-700">Hire this applicant?</span>}
                body={
                    <div className="space-y-2 text-sm text-gray-700">
                        <p>The applicant will be marked as <strong>Hired</strong> and given the next employee number.</p>
                        <p className="text-gray-500">Assign the golden rank, division and department afterwards in Employee Data Management.</p>
                    </div>
                }
                buttons={[
                    { label: "Cancel", type: "red", onClick: () => setIsHireConfirmOpen(false) },
                    { label: "Hire", type: "green", onClick: handleHire, closeOnClick: false },
                ]}
            />
            <ModalComponent
                isOpen={!!hireResult}
                onClose={() => setHireResult(null)}
                title={<span className="font-bold text-lg text-green-700">Applicant hired</span>}
                body={
                    <div className="flex flex-col items-center gap-2 text-sm text-gray-700">
                        <FaCheckCircle className="text-green-600 text-4xl" />
                        <p>Employee No. <strong className="font-mono">{hireResult?.EmployeeNumber}</strong></p>
                        <p className="text-gray-500">Assign the golden rank, division and department in Employee Data Management.</p>
                    </div>
                }
                buttons={[{ label: "OK", type: "green", onClick: () => setHireResult(null) }]}
            />
        </form>
    );
};

export default EmployeeInterviewComponent;
