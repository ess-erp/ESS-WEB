import { useNavigate } from "react-router-dom";
import { FaTimes, FaPen } from "react-icons/fa";

// Title row used above student forms: breadcrumb/title on the left, Back + Edit on the right.
const FormToolbar = ({ header, isEditing, onToggleEdit }) => {
    const navigate = useNavigate();
    return (
        <div className="mb-2">
            <div className="flex items-end justify-between">
                <div>{header}</div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-medium rounded-lg flex items-center gap-2 transition-all duration-200"
                    >
                        <FaTimes size={14} />
                        <span>Back</span>
                    </button>
                    <button
                        type="button"
                        onClick={onToggleEdit}
                        className={`px-3 py-1.5 text-sm font-medium rounded-lg flex items-center gap-2 transition-all duration-200 ${
                            isEditing
                                ? "bg-green-600 hover:bg-green-700 text-white"
                                : "bg-white border border-green-600 text-green-700 hover:bg-green-50"
                        }`}
                    >
                        <FaPen size={12} />
                        <span>{isEditing ? "Editing On" : "Edit"}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FormToolbar;
