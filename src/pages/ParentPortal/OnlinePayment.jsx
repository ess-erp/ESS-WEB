import { useEffect, useState } from "react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import ParentCartComponent from "../../components/ParentPortalComponents/ParentCartComponent";

const OnlinePayment = () => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("userData");
    if (savedUser) setUser(JSON.parse(savedUser));
    document.title = "Online Payment";
  }, []);

  const breadcrumbItems = [
    { label: "Dashboard", href: "/parent/dashboard" },
    { label: "Online Payment", href: "/parent/onlinepayment" },
  ];

  return (
    <div className="p-4 sm:p-6">
      <Breadcrumb items={breadcrumbItems} />
      <h1 className="mb-4 mt-2 text-2xl font-bold text-gray-800">Online Payment</h1>
      {user ? <ParentCartComponent userId={user.UserId} /> : null}
    </div>
  );
};

export default OnlinePayment;
