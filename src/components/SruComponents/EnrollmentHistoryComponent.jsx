
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Eye, Download, Loader2 } from "lucide-react";
import DataTable from "react-data-table-component";
import ModalComponent from "../ButtonsComponents/ModalComponent";
import {
    fetchEnrollmentHistoryTableData,
    fetchArcPdfForTerm,
} from "../../states/SruState/Action";
import { getFormatDate } from "../../GlobalFunction/FormatDate";
import { getFormatToAMPM } from "../../GlobalFunction/FormatToAMPM";

const EnrollmentHistoryComponent = ({studentId}) => {
    const dispatch = useDispatch();
    const formatDate = getFormatDate;
    const formatToAMPM = getFormatToAMPM;
    const [enrollmentList, setEnrollmentList] = useState([]);
    const enrollmentTableState = useSelector((state) => state.sru.enrollmentHistoryTableState || {});
    const enrollmentTable = enrollmentTableState.data.data || [];
    const enrollmentTotalRows = enrollmentTableState.data.totalRecords || 0;
    const enrollmentLoading = enrollmentTableState.loading || false;
    const [enrollmentCurrentPage, setEnrollmentTableCurrentPage] = useState(1);
    const [enrollmentRowsPerPage, setEnrollmentTableRowsPerPage] = useState(10);
    const [enrollmentTableSearchFilter, setEnrollmentTableFilterText] = useState("");

    useEffect(() => {
        dispatch(fetchEnrollmentHistoryTableData(studentId, enrollmentCurrentPage, enrollmentRowsPerPage, enrollmentTableSearchFilter));
    }, [studentId, enrollmentCurrentPage, enrollmentRowsPerPage, enrollmentTableSearchFilter, dispatch]);

    useEffect(() => {
        if (enrollmentTable.length === 0) return;
        setEnrollmentList(enrollmentTable);
    }, [enrollmentTable]);

    const column = [
        { name: 'Adviser Fullname', selector: row => row.AdviserFullname, sortable: true },
        { name: 'Section Name', selector: row => row.SectionName, sortable: true },
        { name: 'Level', selector: row => row.LevelName, sortable: true },
        { name: 'School Year', selector: row => row.SchoolYear, sortable: true },
        { name: 'Date Enrolled', selector: row => formatDate(row.DateEnrolled), sortable: true },
        { name: 'Campus', selector: row => row.CampusName, sortable: true },
        {
            name: "Actions",
            cell: (row) => (
                <div className="flex gap-4 items-center">
                    <button
                        className="p-1 text-blue-600 hover:text-blue-800"
                        onClick={() => openRowModal(row)}
                        title="View ARC (1st to final term)"
                    >
                        <Eye size={18} />
                    </button>
                </div>
            ),
            ignoreRowClick: true,
            width: "180px",
        }
    ];

    // ── ARC viewer: the student's report card of the selected school year, 1st term to the final (4th) term ──
    const TERMS = [1, 2, 3, 4].map((t) => ({ term: t, label: t === 4 ? "4th Term (Final)" : `${t}${["st", "nd", "rd"][t - 1]} Term` }));
    const [arc, setArc] = useState(null);           // { row, term, url, loading, error }
    const urlRef = useRef(null);
    const freeUrl = () => { if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = null; } };
    useEffect(() => () => freeUrl(), []);
    const loadArc = async (row, term) => {
        freeUrl();
        setArc({ row, term, url: null, loading: true, error: "" });
        if (!row?.CalendarId) { setArc({ row, term, url: null, loading: false, error: "This record has no school year, so its ARC cannot be opened." }); return; }
        const res = await fetchArcPdfForTerm(studentId, row.CalendarId, term);
        if (!res.ok) { setArc({ row, term, url: null, loading: false, error: res.message }); return; }
        urlRef.current = URL.createObjectURL(new Blob([res.blob], { type: "application/pdf" }));
        setArc({ row, term, url: urlRef.current, loading: false, error: "" });
    };
    const openRowModal = (row) => loadArc(row, 1);
    const closeArc = () => { freeUrl(); setArc(null); };

    return (
        <div className="bg-white rounded-lg shadow border border-gray-200">

            <div className="px-4 py-3 border-b bg-gray-50 rounded-t-lg flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-bold text-green-600">
                        Enrollment History
                    </h3>
                </div>

                <div className="flex items-center gap-3">
                    <input
                        type="text"
                        placeholder="Search..."
                        className="px-3 py-2 border border-gray-300 rounded w-64"
                        value={enrollmentTableSearchFilter}
                        onChange={(e) => {
                            setEnrollmentTableFilterText(e.target.value);
                            setEnrollmentTableCurrentPage(1);
                        }}
                    />
                </div>

            </div>
            <ModalComponent
                isOpen={!!arc}
                onClose={closeArc}
                title={`ARC - S.Y. ${arc?.row?.SchoolYear || ""} (${arc?.row?.LevelName || ""}${arc?.row?.SectionName ? ` - ${arc.row.SectionName}` : ""})`}
                size="w-[960px] max-w-[95vw]"
                maxHeight="95vh"
                body={arc && (
                    <div className="text-left">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="flex flex-wrap gap-1">
                                {TERMS.map((t) => (
                                    <button key={t.term} type="button" onClick={() => loadArc(arc.row, t.term)} disabled={arc.loading}
                                        className={`px-3 py-1.5 text-sm font-semibold rounded-lg border ${arc.term === t.term ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"}`}>
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                            {arc.url && (
                                <a href={arc.url} download={`ARC-${arc.row.SchoolYear || ""}-Term${arc.term}.pdf`}
                                    className="flex items-center gap-1 px-3 py-1.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700">
                                    <Download size={14} /> Download
                                </a>
                            )}
                        </div>
                        <p className="text-xs text-gray-500 mb-2">Shows the finalized grades of the term. SRU can view every term, released or not.</p>
                        {arc.loading && <div className="h-[65vh] flex items-center justify-center text-gray-500"><Loader2 className="animate-spin mr-2" /> Generating the ARC...</div>}
                        {!arc.loading && arc.error && <div className="h-40 flex items-center justify-center text-sm text-red-600 text-center px-4">{arc.error}</div>}
                        {!arc.loading && arc.url && <iframe title="ARC" src={arc.url} className="w-full h-[65vh] border rounded" />}
                    </div>
                )}
                buttons={[{ label: "Close", type: "red", onClick: closeArc }]}
            />
            <div className="w-full">
                <DataTable
                    columns={column}
                    data={enrollmentList}
                    progressPending={enrollmentLoading}
                    pagination
                    paginationServer
                    paginationTotalRows={enrollmentTotalRows}
                    paginationDefaultPage={enrollmentCurrentPage}
                    onChangePage={(page) => setEnrollmentTableCurrentPage(page)}
                    onChangeRowsPerPage={(newPerPage, page) => {
                        setEnrollmentTableCurrentPage(page);
                        setEnrollmentTableRowsPerPage(newPerPage);
                    }}
                    highlightOnHover
                    responsive
                />
            </div>

        </div>
    );
};
export default EnrollmentHistoryComponent;