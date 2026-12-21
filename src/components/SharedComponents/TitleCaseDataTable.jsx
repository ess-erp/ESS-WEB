import { useCallback, useMemo } from "react";
import BaseDataTable from "react-data-table-component/dist/index.es.js";
import { formatNameFields } from "../../GlobalFunction/TextFormat";

// The library's named exports (createTheme, Alignment...) stay available
// eslint-disable-next-line react-refresh/only-export-components
export { Alignment, Direction, Media, STOP_PROP_TAG, createTheme, defaultThemes } from "react-data-table-component/dist/index.es.js";

/**
 * Every `import DataTable from "react-data-table-component"` in the app resolves to this component
 * (alias in vite.config.js). It shows person names in title case ("jay marck" -> "Jay Marck") using
 * formatNameFields from GlobalFunction/TextFormat.js, then renders the real DataTable unchanged.
 * Row callbacks (onRowClicked, onSelectedRowsChange...) receive the original rows from the API.
 */
const TitleCaseDataTable = (props) => {
    const { data, onRowClicked, onRowDoubleClicked, onRowMouseEnter, onRowMouseLeave, onRowExpandToggled, onSelectedRowsChange } = props;

    const { rows, originals } = useMemo(() => {
        const map = new WeakMap();
        if (!Array.isArray(data)) return { rows: data, originals: map };
        const formatted = data.map((row) => {
            const shown = formatNameFields(row);
            if (shown !== row) map.set(shown, row);
            return shown;
        });
        return { rows: formatted, originals: map };
    }, [data]);

    const original = useCallback((row) => (row && typeof row === "object" && originals.get(row)) || row, [originals]);

    // Only the callbacks the table set are wrapped, so the library's own defaults stay in place
    const overrides = { data: rows };
    for (const [key, fn] of Object.entries({ onRowClicked, onRowDoubleClicked, onRowMouseEnter, onRowMouseLeave })) {
        if (typeof fn === "function") overrides[key] = (row, ...rest) => fn(original(row), ...rest);
    }
    if (typeof onRowExpandToggled === "function") {
        overrides.onRowExpandToggled = (expanded, row) => onRowExpandToggled(expanded, original(row));
    }
    if (typeof onSelectedRowsChange === "function") {
        overrides.onSelectedRowsChange = (state) => onSelectedRowsChange({ ...state, selectedRows: (state.selectedRows || []).map(original) });
    }

    return <BaseDataTable {...props} {...overrides} />;
};

export default TitleCaseDataTable;
