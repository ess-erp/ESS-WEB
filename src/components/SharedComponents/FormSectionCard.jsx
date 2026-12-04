// Card with a gradient header and small icon badge.
// Same look as the cards in EmployeeDataManagementComponent.
const themes = {
    green: { header: "from-blue-50 to-green-50", badge: "bg-green-600" },
    blue: { header: "from-blue-50 to-green-50", badge: "bg-blue-600" },
    indigo: { header: "from-indigo-50 to-blue-50", badge: "bg-indigo-600" },
    cyan: { header: "from-cyan-50 to-teal-50", badge: "bg-cyan-600" },
    purple: { header: "from-purple-50 to-pink-50", badge: "bg-purple-600" },
    orange: { header: "from-orange-50 to-yellow-50", badge: "bg-orange-600" },
};

export const FormGrid = ({ children, className = "" }) => (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 ${className}`}>{children}</div>
);

const FormSectionCard = ({ icon, title, color = "green", children }) => {
    const t = themes[color] || themes.green;
    return (
        <div className="bg-white rounded-lg shadow border border-gray-200">
            <div className={`bg-gradient-to-r ${t.header} px-3 py-2 border-b border-gray-200`}>
                <div className="flex items-center gap-2">
                    <div className={`${t.badge} p-1 rounded text-white text-xs`}>{icon}</div>
                    <h3 className="text-sm font-bold text-gray-800">{title}</h3>
                </div>
            </div>
            <div className="p-3">{children}</div>
        </div>
    );
};

export default FormSectionCard;
