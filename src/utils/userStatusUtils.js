// UsersTable.ActiveStatus values. The backend filters with `u.ActiveStatus == status`,
// so these must match what is stored in the database.
export const USER_STATUS = {
    ACTIVE: "Y",
    INACTIVE: "N",
};

// True when a user's ActiveStatus means active ("Y", 1, true or "Active")
export const isUserActive = (user) => {
    const status = user?.activeStatus ?? user?.ActiveStatus;
    return status === true || status === 1 || status === "1" || status === USER_STATUS.ACTIVE || status === "Active";
};
