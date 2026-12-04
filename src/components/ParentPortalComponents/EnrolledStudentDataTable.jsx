import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import DataTable from "react-data-table-component";
import BlueBtn from "../ButtonsComponents/BlueBtn";
import { motion, AnimatePresence } from "framer-motion";
import { fetchListOfStudentTableData } from "../../states/ParentState/Action";

const EnrolledStudentDataTable = ({ userId }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const tableState = useSelector((s) => s.parent.tableState);
  const totalRows = tableState.data?.totalRecords || 0;
  const tableLoading = tableState.loading || false;

  const [table, setTable] = useState([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);

  const columns = [
    { name: "Student Number", selector: (r) => r.StudentNumber || r.StudentNo || r.AppNumber, sortable: true },
    { name: "Fullname", selector: (r) => `${r.Lname}, ${r.Fname} ${r.Mname || ""}`, sortable: true },
    { name: "Campus", selector: (r) => r.CampusName, sortable: true },
    { name: "Level", selector: (r) => r.LevelName, sortable: true },
    { name: "Section", selector: (r) => r.SectionName || "", sortable: true },
    { name: "Status", selector: (r) => r.ActiveStatus, sortable: true },
    {
      name: "Date Created",
      selector: (r) => (r.DateCreated ? new Date(r.DateCreated).toLocaleDateString() : ""),
      sortable: true,
    },
    {
      name: "Actions",
      cell: (row) => (
        <BlueBtn
          label="View"
          onClick={() => navigate(`/parent/pendingliststudentform?AppId=${row.AppId}`)}
        />
      ),
      ignoreRowClick: true,
    },
  ];

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      const res = await dispatch(fetchListOfStudentTableData(userId, "enrolled", page, pageSize, search));
      setTable(res?.data || []);
    };
    load();
  }, [userId, page, pageSize, search, dispatch]);

  return (
    <div className="overflow-x-auto pt-2">
      <div className="p-6 bg-white rounded shadow">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-green-500">List of Enrolled Students</h2>
          <input
            type="text"
            placeholder="Search..."
            className="px-3 py-2 border border-gray-300 rounded w-full max-w-xs"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={"Enrolled" + page + search}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            <DataTable
              columns={columns}
              data={table}
              progressPending={tableLoading}
              pagination
              paginationServer
              paginationTotalRows={totalRows}
              paginationDefaultPage={page}
              onChangePage={(p) => setPage(p)}
              onChangeRowsPerPage={(n, p) => { setPageSize(n); setPage(p); }}
              noDataComponent={<div className="py-8 text-center text-gray-500">No enrolled students found</div>}
              highlightOnHover
              responsive
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default EnrolledStudentDataTable;
