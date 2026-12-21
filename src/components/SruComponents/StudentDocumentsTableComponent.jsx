import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import DataTable from "react-data-table-component";
import { Eye, CheckCircle, XCircle, FileText, Pencil, ExternalLink } from "lucide-react";
import { getFormatDate } from "../../GlobalFunction/FormatDate";
import { fetchStudentDocumentsListData, uploadStudentDocumentData } from "../../states/SruState/Action";
import ModalComponent from "../ButtonsComponents/ModalComponent";

// Only images, PDF and Word documents can be uploaded (the API checks the same list, max 10 MB)
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".pdf", ".doc", ".docx"];
const ACCEPT_ATTR = ".jpg,.jpeg,.png,.pdf,.doc,.docx";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const extensionOf = (name) => {
    const n = (name || "").toLowerCase();
    const dot = n.lastIndexOf(".");
    return dot >= 0 ? n.substring(dot) : "";
};

const fileKind = (row) => {
    const ext = extensionOf(row?.DocOrigFilename || row?.DocFileName);
    if ([".jpg", ".jpeg", ".png", ".gif", ".webp"].includes(ext)) return "image";
    if (ext === ".pdf") return "pdf";
    if ([".doc", ".docx"].includes(ext)) return "word";
    return "other";
};

const StudentDocumentsTableComponent = ({ studentId }) => {
    const dispatch = useDispatch();
    const formatDate = getFormatDate;

    const [user] = useState(() => {
        const savedUser = localStorage.getItem("userData");
        return savedUser ? JSON.parse(savedUser) : null;
    });
    const userId = user?.UserId;

    const documentsState = useSelector((state) => state.sru.studentDocumentsListState || {});
    const documentsData = documentsState.data?.data || [];
    const totalRows = documentsState.data?.totalRecords || 0;
    const isLoading = documentsState.loading || false;

    const uploadState = useSelector((state) => state.sru.uploadStudentDocumentState || {});
    const isUploading = uploadState.loading || false;

    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [searchFilter, setSearchFilter] = useState("");
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [fileError, setFileError] = useState("");
    const [resultModal, setResultModal] = useState({ open: false, title: "", message: "" });

    const loadList = () => {
        if (!studentId) return;
        dispatch(fetchStudentDocumentsListData(studentId, currentPage, rowsPerPage, searchFilter));
    };

    useEffect(() => {
        loadList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [studentId, currentPage, rowsPerPage, searchFilter, dispatch]);

    const handleView = (row) => {
        setSelectedDocument(row);
        setIsViewModalOpen(true);
    };

    const handleEdit = (row) => {
        setSelectedDocument(row);
        setSelectedFile(null);
        setFileError("");
        setIsUploadModalOpen(true);
    };

    const closeUploadModal = () => {
        setIsUploadModalOpen(false);
        setSelectedDocument(null);
        setSelectedFile(null);
        setFileError("");
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        setSelectedFile(null);
        setFileError("");
        if (!file) return;

        if (!ALLOWED_EXTENSIONS.includes(extensionOf(file.name))) {
            setFileError("Only image (JPG, PNG), PDF and Word (DOC, DOCX) files are allowed.");
            e.target.value = "";
            return;
        }
        if (file.size > MAX_FILE_SIZE) {
            setFileError("The file is larger than 10 MB.");
            e.target.value = "";
            return;
        }
        setSelectedFile(file);
    };

    const handleUploadSubmit = async () => {
        if (isUploading) return;
        if (!selectedFile || !selectedDocument) {
            setFileError("Please select a file to upload.");
            return;
        }
        if (!userId) {
            setFileError("Your user account was not found. Please sign in again.");
            return;
        }

        const result = await dispatch(
            uploadStudentDocumentData(selectedDocument.DocTempChildId, studentId, userId, selectedFile)
        );

        const docName = selectedDocument.DocName;
        closeUploadModal();
        if (result?.ok) {
            setResultModal({ open: true, title: "Document Uploaded", message: `${docName} was uploaded successfully.` });
            loadList();
        } else {
            setResultModal({ open: true, title: "Upload Failed", message: result?.message || "Failed to upload the document." });
        }
    };

    const columns = [
        { name: "Document Name", selector: (row) => row.DocName, sortable: true, grow: 2 },
        { name: "Date Submitted", selector: (row) => (row.DateSubmitted ? formatDate(row.DateSubmitted) : "-"), sortable: true, grow: 1 },
        { name: "File", selector: (row) => row.DocOrigFilename || "-", grow: 2, wrap: true },
        { name: "Remarks", selector: (row) => row.Remarks || "", sortable: true, grow: 2, wrap: true },
        {
            name: "Status",
            selector: (row) => (row.IsSubmitted ? "Submitted" : "Not submitted"),
            sortable: true,
            cell: (row) => (
                <div className="flex items-center gap-2">
                    {row.IsSubmitted ? (
                        <CheckCircle size={16} className="text-green-500" />
                    ) : (
                        <XCircle size={16} className="text-red-500" />
                    )}
                    <span className={row.IsSubmitted ? "text-green-700" : "text-red-700"}>
                        {row.IsSubmitted ? "Submitted" : "Not submitted"}
                    </span>
                </div>
            ),
            grow: 1,
        },
        {
            name: "Actions",
            cell: (row) => (
                <div className="flex gap-2 items-center">
                    <button
                        className={`p-1 ${row.IsSubmitted ? "text-blue-600 hover:text-blue-800" : "text-gray-300 cursor-not-allowed"}`}
                        onClick={() => row.IsSubmitted && handleView(row)}
                        disabled={!row.IsSubmitted}
                        title={row.IsSubmitted ? "View Document" : "No file uploaded yet"}
                    >
                        <Eye size={18} />
                    </button>
                    <button
                        className="p-1 text-yellow-600 hover:text-yellow-800"
                        onClick={() => handleEdit(row)}
                        title={row.IsSubmitted ? "Replace Document" : "Upload Document"}
                    >
                        <Pencil size={18} />
                    </button>
                </div>
            ),
            ignoreRowClick: true,
            width: "100px",
        },
    ];

    const renderDocumentPreview = () => {
        const url = selectedDocument?.DocFilePath;
        if (!selectedDocument?.IsSubmitted || !url) {
            return (
                <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <FileText size={48} className="mb-3" />
                    <p className="text-lg">No file uploaded yet</p>
                </div>
            );
        }

        const kind = fileKind(selectedDocument);
        return (
            <div className="space-y-3 text-left">
                <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-gray-700 truncate">
                        <span className="font-semibold">{selectedDocument.DocName}</span>
                        {selectedDocument.DocOrigFilename ? ` (${selectedDocument.DocOrigFilename})` : ""}
                    </p>
                    <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 shrink-0"
                    >
                        <ExternalLink size={14} />
                        {kind === "word" || kind === "other" ? "Download" : "Open in new tab"}
                    </a>
                </div>

                {kind === "image" && (
                    <div className="flex justify-center">
                        <img src={url} alt={selectedDocument.DocName} className="max-w-full max-h-[65vh] object-contain rounded border" />
                    </div>
                )}
                {kind === "pdf" && (
                    <iframe src={url} title={selectedDocument.DocName} className="w-full h-[65vh] rounded border" />
                )}
                {(kind === "word" || kind === "other") && (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-600">
                        <FileText size={64} className="text-blue-600 mb-4" />
                        <p className="text-sm">Word files can't be previewed in the browser. Use Download to open it.</p>
                    </div>
                )}
            </div>
        );
    };

    const uploadBody = (
        <div className="space-y-4 text-left">
            <p className="text-sm font-medium text-gray-700">
                Document Name: <span className="font-semibold text-green-600">{selectedDocument?.DocName}</span>
            </p>
            {selectedDocument?.IsSubmitted && (
                <p className="text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 rounded p-2">
                    This replaces the current file ({selectedDocument.DocOrigFilename}).
                </p>
            )}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select File</label>
                <input
                    type="file"
                    accept={ACCEPT_ATTR}
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="block w-full text-sm text-gray-500
                        file:mr-4 file:py-2 file:px-4
                        file:rounded file:border-0
                        file:text-sm file:font-semibold
                        file:bg-blue-50 file:text-blue-700
                        hover:file:bg-blue-100
                        cursor-pointer"
                />
                <p className="mt-1 text-xs text-gray-500">Allowed: JPG, PNG, PDF, DOC, DOCX (max 10 MB)</p>
                {selectedFile && <p className="mt-2 text-sm text-gray-600">Selected: {selectedFile.name}</p>}
                {fileError && <p className="mt-2 text-sm text-red-600">{fileError}</p>}
                {isUploading && (
                    <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
                        Uploading...
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="bg-white rounded-lg shadow border border-gray-200">
            <div className="px-4 py-3 border-b bg-gray-50 rounded-t-lg flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-green-600">Documents / Requirements List</h3>
                    <p className="text-xs text-gray-600">List of documents submitted by the student</p>
                </div>
                <div className="flex items-center gap-3">
                    <input
                        type="text"
                        placeholder="Search documents..."
                        className="px-3 py-2 border border-gray-300 rounded w-64"
                        value={searchFilter}
                        onChange={(e) => {
                            setSearchFilter(e.target.value);
                            setCurrentPage(1);
                        }}
                    />
                </div>
            </div>

            <div className="p-4">
                <DataTable
                    columns={columns}
                    data={documentsData}
                    progressPending={isLoading}
                    pagination
                    paginationServer
                    paginationTotalRows={totalRows}
                    paginationDefaultPage={currentPage}
                    onChangePage={(page) => setCurrentPage(page)}
                    onChangeRowsPerPage={(newPerPage, page) => {
                        setRowsPerPage(newPerPage);
                        setCurrentPage(page);
                    }}
                    highlightOnHover
                    responsive
                />
            </div>

            {/* View Document Modal */}
            <ModalComponent
                isOpen={isViewModalOpen}
                onClose={() => {
                    setIsViewModalOpen(false);
                    setSelectedDocument(null);
                }}
                title="Document Preview"
                size="w-[90vw] max-w-4xl"
                body={<div className="min-h-[300px]">{renderDocumentPreview()}</div>}
                buttons={[{ label: "Close", type: "red" }]}
            />

            {/* Upload Document Modal */}
            <ModalComponent
                isOpen={isUploadModalOpen}
                onClose={() => !isUploading && closeUploadModal()}
                title={selectedDocument?.IsSubmitted ? "Replace Document" : "Upload Document"}
                size="w-[90vw] max-w-lg"
                body={uploadBody}
                buttons={[
                    { label: "Cancel", type: "red", closeOnClick: false, onClick: () => !isUploading && closeUploadModal() },
                    { label: isUploading ? "Uploading..." : "Upload", type: "green", closeOnClick: false, onClick: handleUploadSubmit },
                ]}
            />

            {/* Result Modal */}
            <ModalComponent
                isOpen={resultModal.open}
                onClose={() => setResultModal({ open: false, title: "", message: "" })}
                title={resultModal.title}
                body={resultModal.message}
                buttons={[{ label: "OK", type: "green" }]}
            />
        </div>
    );
};

export default StudentDocumentsTableComponent;
