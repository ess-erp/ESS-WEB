// Global text formatting.
//
// toTitleCase: first letter of every word in capitals, the rest in small letters.
//   "jay marck" -> "Jay Marck", "EFFILYN IVY" -> "Effilyn Ivy", "dela cruz-santos" -> "Dela Cruz-Santos",
//   "o'brien" -> "O'Brien", "juan iii" -> "Juan III". Anything that is not text is returned unchanged.
//
// formatNameFields: applies toTitleCase to the person-name fields of one row (Fname, Lname, Fullname,
//   StudentName, CreatedBy...). Used by every DataTable through components/SharedComponents/TitleCaseDataTable.jsx.
//   Emails, codes, numbers and company names (supplier, department, subject...) are left as they are.

const ROMAN_SUFFIX = /^(ii|iii|iv)$/i;

const capitalizeWord = (word) => {
    const bare = word.replace(/[.,;:]+$/, "");
    if (ROMAN_SUFFIX.test(bare)) return word.toUpperCase();
    const lower = word.toLowerCase();
    let out = "";
    for (let i = 0; i < lower.length; i++) {
        const ch = lower[i];
        const prev = i > 0 ? lower[i - 1] : "";
        // Capital at the start, after a hyphen or bracket, and after the apostrophe of a short prefix (O'Brien, D'Souza)
        const startsPart = i === 0 || prev === "-" || prev === "(" || (prev === "'" && i <= 3);
        out += startsPart ? ch.toUpperCase() : ch;
    }
    return out;
};

export const toTitleCase = (value) => {
    if (typeof value !== "string" || value.trim() === "") return value;
    return value
        .split(/(\s+)/)
        .map((part) => (/^\s+$/.test(part) || part === "" ? part : capitalizeWord(part)))
        .join("");
};

// Field names that hold a person's name
const NAME_KEYS = new Set([
    "fname", "mname", "lname", "firstname", "middlename", "lastname", "fullname", "full_name", "nickname",
    "studentname", "employeename", "parentname", "guardianname", "teachername", "advisername", "adviserfullname",
    "userfullname", "username", "cashiername", "borrowername", "patientname", "requestername", "approvername",
    "applicantname", "employeefullname", "studentfullname", "parentfullname", "fathersfullname", "mothersfullname",
    "nameofspouse", "assignedto", "assignedtoname", "createdby", "modifiedby", "updatedby", "requestedby",
    "approvedby", "filedby", "preparedby", "releasedby", "recommendedby", "validatedby", "closedby", "receivedby",
    "checkedby", "notedby", "encodedby", "processedby", "verifiedby", "reviewedby", "importedby", "changedby",
    "adviser", "teacher", "departmentheadname",
]);
const NAME_KEY_PATTERN = /(student|employee|parent|guardian|teacher|adviser|faculty|applicant|father|mother|spouse)(full)?name$/i;

export const isPersonNameKey = (key) => typeof key === "string" && (NAME_KEYS.has(key.toLowerCase()) || NAME_KEY_PATTERN.test(key));

// A name has letters but no "@" (email) and no digits (codes, numbers, dates)
const looksLikeName = (value) => typeof value === "string" && value.length <= 150 && !/[@\d]/.test(value) && /\p{L}/u.test(value);

// Returns the same row when nothing changes, otherwise a copy with the name fields formatted
export const formatNameFields = (row) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) return row;
    let copy = null;
    for (const key of Object.keys(row)) {
        const value = row[key];
        if (!isPersonNameKey(key) || !looksLikeName(value)) continue;
        const formatted = toTitleCase(value);
        if (formatted !== value) {
            if (!copy) copy = { ...row };
            copy[key] = formatted;
        }
    }
    return copy || row;
};
