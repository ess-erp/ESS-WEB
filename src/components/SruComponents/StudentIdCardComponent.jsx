import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toTitleCase } from "../../GlobalFunction/TextFormat";

// CR80 portrait: 53.98 x 85.6 mm, drawn from the school's ID template.
// Each face has an SVG background in the template's own coordinates (front 504 x 798, back 401 x 638) and the
// student data is placed on top with the same coordinates converted to mm, so the preview and the printout match.
const CARD_W = "53.98mm";
const CARD_H = "85.6mm";
const LOGO = "/assets/img/seton-logo.png";
// Registrar's signature: a transparent PNG saved at this path (hidden until the file exists)
const SIGNATURE = "/assets/img/registrar-signature.png";
const REGISTRAR_NAME = "Joel Martin A. Cruz";
const REGISTRAR_TITLE = "School Registrar";
const SCHOOL_BRANCH = "Elizabeth Seton School - South";
const SCHOOL_ADDRESS = "Anabu II-D, Imus City, Cavite";
const WEBSITE = "www.ess.edu.ph";

const GREEN = "#037703";
const GREEN_DARK = "#007000";
const GREEN_LIGHT = "#78d178";
const PALE = "#f5efaa";
const YELLOW = "#ffe600";
const BLUE = "#5472ff";
const NAVY = "#23305e";

const F = 53.98 / 504;     // mm per front template unit
const B = 85.6 / 638;      // mm per back template unit
const fm = (n) => `${(n * F).toFixed(3)}mm`;
const bm = (n) => `${(n * B).toFixed(3)}mm`;

const face = {
    width: CARD_W, height: CARD_H, background: "#fff", color: "#111827", overflow: "hidden", position: "relative",
    fontFamily: "Arial, Helvetica, sans-serif", boxSizing: "border-box", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact",
};
const fill = { position: "absolute", inset: 0, width: "100%", height: "100%" };
const initial = (m) => (m && m.trim() ? ` ${m.trim()[0].toUpperCase()}.` : "");
const longDate = (d) => (d ? new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : null);

// Top-right triangles of the template (front units)
const TRIANGLES = [
    ["248,0 298,0 273,27", GREEN_DARK],
    ["298,52 348,2 348,52", PALE],
    ["348,2 400,52 348,52", GREEN_LIGHT],
    ["400,2 400,52 450,2", PALE],
    ["450,2 450,52 400,52", GREEN_DARK],
    ["450,0 500,0 500,24", GREEN_DARK],
    ["450,2 500,52 450,52", GREEN_LIGHT],
    ["400,52 450,52 450,104 400,104", PALE],
    ["400,104 450,104 425,78", GREEN_DARK],
    ["450,52 500,52 450,104", GREEN_DARK],
    ["500,60 500,100 476,80", GREEN_LIGHT],
    ["348,104 400,104 400,155", GREEN_DARK],
    ["450,104 450,155 500,155", GREEN_LIGHT],
    ["400,155 450,155 400,205", PALE],
    ["348,155 348,205 323,180", GREEN_DARK],
    ["450,205 500,205 500,255", GREEN_DARK],
];

const FrontBackground = ({ schoolYear }) => {
    const gid = `idc-y-${useId().replace(/:/g, "")}`;
    return (
    <svg viewBox="0 0 504 798" preserveAspectRatio="none" style={fill} aria-hidden="true">
        <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={YELLOW} />
                <stop offset="0.38" stopColor={YELLOW} />
                <stop offset="0.56" stopColor="#fff" />
            </linearGradient>
        </defs>
        <rect x="0" y="0" width="504" height="798" fill="#fff" />
        <rect x="0" y="0" width="93" height="798" fill={GREEN} />
        <rect x="93" y="0" width="19" height="798" fill={`url(#${gid})`} />
        {TRIANGLES.map(([points, color]) => <polygon key={points} points={points} fill={color} />)}
        <rect x="175" y="215" width="300" height="310" rx="46" fill="#fff" stroke="#f6eef0" strokeWidth="6" />
        <rect x="51" y="676" width="449" height="89" fill={BLUE} />
        {schoolYear && (
            <text x="46" y="545" transform="rotate(-90 46 545)" textAnchor="middle" fill="#fff"
                fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="24" letterSpacing="2">
                S.Y. {schoolYear}
            </text>
        )}
    </svg>
    );
};

const BackBackground = () => (
    <svg viewBox="0 0 401 638" preserveAspectRatio="none" style={fill} aria-hidden="true">
        <rect x="0" y="0" width="401" height="638" fill="#fff" />
        <rect x="0" y="128" width="401" height="107" fill={GREEN} />
        <rect x="55" y="172" width="290" height="45" fill="#fff" />
        <path d="M0,572 C40,626 70,660 110,660 C150,660 190,622 236,600 C280,580 330,562 401,543 L401,638 L0,638 Z" fill={YELLOW} />
        <path d="M0,546 C40,600 70,640 110,640 C160,640 190,600 230,584 C300,556 350,538 401,526 L401,543 C330,562 280,580 236,600 C190,622 150,660 110,660 C70,660 40,626 0,572 Z" fill={GREEN} />
    </svg>
);

// Shrinks long names so they stay on the band
const nameSize = (text, base, perChar) => Math.max(base * 0.62, Math.min(base, base - Math.max(0, (text || "").length - perChar) * (base * 0.035)));

export const IdCardFront = ({ card, schoolYear, className = "" }) => {
    const last = (card.Lname || "").toUpperCase();
    const given = `${toTitleCase(card.Fname || "")}${initial(card.Mname)}`;
    return (
        <div style={face} className={className}>
            <FrontBackground schoolYear={schoolYear} />
            <img src={LOGO} alt="" style={{ position: "absolute", left: fm(18), top: fm(52), width: fm(184), height: fm(128), objectFit: "contain" }} />
            <div style={{ position: "absolute", left: fm(14), top: fm(180), width: fm(200), textAlign: "center", fontFamily: "'Times New Roman', Times, serif", fontWeight: 700, fontSize: fm(15.5), color: "#000" }}>
                PAASCU Accredited
            </div>
            <div style={{ position: "absolute", left: fm(181), top: fm(221), width: fm(288), height: fm(298), borderRadius: fm(40), overflow: "hidden", background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {card.Photo
                    ? <img src={card.Photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <span style={{ fontSize: fm(20), color: "#9ca3af" }}>No photo</span>}
            </div>
            <div style={{ position: "absolute", left: fm(122), top: fm(545), width: fm(262), fontSize: fm(17), lineHeight: 1.3 }}>
                <div style={{ color: "#6b7280", fontSize: fm(13), letterSpacing: "0.1mm" }}>STUDENT NO.</div>
                <div style={{ fontFamily: "Consolas, 'Courier New', monospace", fontWeight: 700, fontSize: fm(24) }}>{card.StudentNumber || "—"}</div>
                <div style={{ marginTop: fm(6), fontWeight: 700 }}>{card.LevelName || "—"}{card.SectionName ? ` – ${card.SectionName}` : ""}</div>
                <div style={{ color: "#4b5563", fontSize: fm(15) }}>{card.DivisionName || ""}</div>
            </div>
            {card.Qr && <img src={card.Qr} alt="" style={{ position: "absolute", left: fm(392), top: fm(560), width: fm(100), height: fm(100) }} />}
            <div style={{ position: "absolute", left: fm(60), top: fm(676), width: fm(432), height: fm(89), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff", textAlign: "center", lineHeight: 1.1 }}>
                <div style={{ fontWeight: 800, fontSize: fm(nameSize(last, 30, 14)), letterSpacing: "0.1mm", whiteSpace: "nowrap", overflow: "hidden", maxWidth: "100%" }}>{last}</div>
                <div style={{ fontWeight: 600, fontSize: fm(nameSize(given, 21, 20)), marginTop: fm(4), whiteSpace: "nowrap", overflow: "hidden", maxWidth: "100%" }}>{given}</div>
            </div>
        </div>
    );
};

// The back is the same for every student (the template has no student fields); `card` is accepted but not used
export const IdCardBack = ({ schoolYear, validUntil, className = "" }) => {
    const [hasSignature, setHasSignature] = useState(true);
    const until = longDate(validUntil) || (schoolYear ? `End of S.Y. ${schoolYear}` : "—");
    const para = { position: "absolute", left: bm(27), width: bm(347), fontSize: bm(13.4), lineHeight: 1.42, textAlign: "justify", color: "#111827" };
    return (
        <div style={face} className={className}>
            <BackBackground />
            <div style={{ position: "absolute", left: 0, right: 0, top: bm(74), textAlign: "center" }}>
                <div style={{ fontFamily: "'Times New Roman', Times, serif", fontWeight: 700, fontSize: bm(17.5), color: "#0a8a0a", letterSpacing: "0.05mm" }}>{SCHOOL_BRANCH.toUpperCase()}</div>
                <div style={{ fontSize: bm(12.5), marginTop: bm(1) }}>{SCHOOL_ADDRESS}</div>
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: bm(146), textAlign: "center", color: "#fff", fontWeight: 700, fontSize: bm(13.5), letterSpacing: "0.25mm" }}>
                This identification card is valid until
            </div>
            <div style={{ position: "absolute", left: bm(55), top: bm(172), width: bm(290), height: bm(45), display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: bm(18), color: "#111827" }}>
                {until}
            </div>
            <div style={{ ...para, top: bm(252) }}>
                {SCHOOL_BRANCH} certifies that bearer of this identification card, whose name and picture is displayed in front is a learner of the school for the school year specified in this card.
            </div>
            <div style={{ ...para, top: bm(360) }}>
                In case of loss, the finder is requested to return this card to the Student Records Office.
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: bm(420), height: bm(62), display: "flex", justifyContent: "center", alignItems: "flex-end" }}>
                {hasSignature && <img src={SIGNATURE} alt="" onError={() => setHasSignature(false)} style={{ maxHeight: "100%", maxWidth: bm(170), objectFit: "contain" }} />}
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: bm(468), textAlign: "center", lineHeight: 1.2 }}>
                <div style={{ fontWeight: 700, fontSize: bm(15) }}>{REGISTRAR_NAME}</div>
                <div style={{ fontSize: bm(13.5) }}>{REGISTRAR_TITLE}</div>
            </div>
            <div style={{ position: "absolute", right: bm(34), top: bm(606), fontWeight: 700, fontSize: bm(13), letterSpacing: "0.3mm", color: NAVY }}>
                {WEBSITE}
            </div>
        </div>
    );
};

// Print-only CSS. Mounted only while an ID print job is open, so other pages' printing keeps its own page size.
const PRINT_CSS = `
@media screen { #id-card-print-root { display: none !important; } }
@media print {
  @page { size: 53.98mm 85.6mm; margin: 0; }
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; height: auto !important; min-height: 0 !important; overflow: visible !important; }
  body > *:not(#id-card-print-root) { display: none !important; }
  #id-card-print-root { display: block !important; }
  #id-card-print-root .idc-page { width: 53.98mm; height: 85.6mm; overflow: hidden; break-after: page; page-break-after: always; }
  #id-card-print-root .idc-page:last-child { break-after: auto; page-break-after: auto; }
  #id-card-print-root * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
}`;

/**
 * Renders the cards outside the app (portal on <body>) and calls onReady once every image has loaded.
 * side: FRONT | BACK | BOTH (BOTH = front then back of each card, for duplex printers).
 */
export const IdCardPrintSheet = ({ cards, side, schoolYear, validUntil, onReady }) => {
    const ref = useRef(null);
    const readyRef = useRef(onReady);
    readyRef.current = onReady;
    useEffect(() => {
        let cancelled = false;
        const imgs = Array.from(ref.current?.querySelectorAll("img") || []);
        Promise.all(imgs.map((img) => (img.complete ? Promise.resolve() : img.decode().catch(() => undefined))))
            .then(() => { if (!cancelled) requestAnimationFrame(() => readyRef.current?.()); });
        return () => { cancelled = true; };
    }, [cards, side]);
    return createPortal(
        <div id="id-card-print-root" ref={ref}>
            <style>{PRINT_CSS}</style>
            {cards.flatMap((c) => [
                side !== "BACK" && <div key={`${c.StudentId}-f`} className="idc-page"><IdCardFront card={c} schoolYear={schoolYear} /></div>,
                side !== "FRONT" && <div key={`${c.StudentId}-b`} className="idc-page"><IdCardBack card={c} schoolYear={schoolYear} validUntil={validUntil} /></div>,
            ].filter(Boolean))}
        </div>,
        document.body
    );
};
