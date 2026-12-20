import { useCallback, useEffect, useState } from "react";
import { BookOpen, RefreshCw, Search } from "lucide-react";
import Breadcrumb from "../../components/SharedComponents/Breadcrumb";
import { libraryCatalog } from "../../states/LibraryState/Action";

const inputCls = "w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent";

// Read-only catalog for every signed-in user: what the library has and how many copies can be borrowed now.
const LibraryCatalog = () => {
    const [data, setData] = useState({ Data: [], TotalRecords: 0, Categories: [] });
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [availableOnly, setAvailableOnly] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const pageSize = 20;

    useEffect(() => { document.title = "Library Catalog"; }, []);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await libraryCatalog({ page, pageSize, search: query, category, availableOnly });
        if (res.ok) { setData(res.data); setError(""); } else setError(res.message);
        setLoading(false);
    }, [page, query, category, availableOnly]);
    useEffect(() => { load(); }, [load]);

    const pages = Math.max(1, Math.ceil((data.TotalRecords || 0) / pageSize));

    return (
        <div className="flex-1 h-screen bg-gray-50 px-6 py-4 overflow-y-auto">
            <div className="mb-4"><Breadcrumb items={[{ label: "Library Catalog", href: "/library-catalog" }]} /></div>
            <h2 className="text-2xl font-bold text-green-500 text-center mb-1 flex items-center justify-center gap-2"><BookOpen /> Library Catalog</h2>
            <p className="text-center text-sm text-gray-500 mb-4">Search the school library. Ask the librarian to borrow a book that has copies available.</p>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-wrap items-end gap-3 mb-4">
                <div className="flex-1 min-w-[220px]">
                    <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                        <input className={`${inputCls} pl-9`} placeholder="Title, author, ISBN, accession no. or category" value={search}
                            onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setQuery(search); } }} /></div></div>
                <select className={`${inputCls} w-48`} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">All categories</option>{data.Categories.map((c) => <option key={c}>{c}</option>)}</select>
                <label className="flex items-center gap-2 text-sm text-gray-700 pb-2"><input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setPage(1); }} /> Available now</label>
                <button onClick={() => { setPage(1); setQuery(search); }} className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700"><Search size={16} /> Search</button>
                <button onClick={load} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /></button>
            </div>
            {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto mb-6">
                <table className="w-full text-sm">
                    <thead className="bg-green-600 text-white text-xs uppercase"><tr>
                        <th className="px-3 py-3 text-left">Title / Author</th><th className="px-3 py-3 text-left">Category</th><th className="px-3 py-3 text-left">Accession</th>
                        <th className="px-3 py-3 text-left">ISBN</th><th className="px-3 py-3 text-left">Shelf</th><th className="px-3 py-3 text-right">Available</th></tr></thead>
                    <tbody>
                        {data.Data.map((b) => (
                            <tr key={b.BookId} className="border-t border-gray-100">
                                <td className="px-3 py-2"><p className="font-semibold">{b.Title}</p><p className="text-xs text-gray-500">{b.Author || "—"}{b.PublicationYear ? ` · ${b.PublicationYear}` : ""}</p></td>
                                <td className="px-3 py-2">{b.Category}</td><td className="px-3 py-2 font-mono text-xs">{b.AccessionNo}</td><td className="px-3 py-2 font-mono text-xs">{b.Isbn || "—"}</td>
                                <td className="px-3 py-2">{b.ShelfLocation || "—"}</td>
                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                    {b.AvailableCopies > 0 ? <span className="font-bold text-green-700">{b.AvailableCopies} of {b.TotalCopies}</span> : <span className="font-semibold text-red-600">None available</span>}
                                </td>
                            </tr>
                        ))}
                        {!loading && data.Data.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">No books found</td></tr>}
                    </tbody>
                </table>
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm text-gray-600">
                    <span>{data.TotalRecords} book(s)</span>
                    <div className="flex items-center gap-2">
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
                        <span>Page {page} of {pages}</span>
                        <button className="px-3 py-1 rounded bg-gray-100 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LibraryCatalog;
