// Renders the A4 cover sheet exactly as it will be exported.
// "premium" follows the approved USTC sample design: Times New Roman, large
// centred crest, centred Title Case university name with a green rule under
// the header, CENTRE-aligned letter-spaced document title (no underline),
// two-column label : value rows, green Experiment Name / Assignment Title,
// Submitted To in a plain black-bordered box, small faint watermark crest,
// empty fields left completely blank, Date of Submission bottom-left and a
// black-bordered Remark box bottom-right, all inside a green double frame.
// "classic" is a plainer single-frame navy variant.
import { useLayoutEffect, useRef, useState } from 'react';

export function formatDateBD(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

const TITLES = {
  assignment: (d) => `ASSIGNMENT${d.number ? ` – ${d.number}` : ''}`,
  'lab-report': (d) => `LAB REPORT${d.number ? ` – ${d.number}` : ''}`,
  'lab-index': () => 'LAB INDEX',
  'group-project': () => 'GROUP PROJECT REPORT',
  // The student-chosen document heading ("Project Proposal", "Thesis
  // Proposal", …) becomes the centred title, upper-cased like the others.
  proposal: (d) => (d.heading || '').toUpperCase(),
};

const GREEN = '#00703c';

// Classic one-line row: "LABEL : value" on a single line.
function Line({ label, value }) {
  return (
    <p style={{ margin: '2.5mm 0' }}>
      <span style={{ fontWeight: 'bold', letterSpacing: '0.4px' }}>{label} :</span>{' '}
      <span style={{ textDecoration: 'none', color: 'inherit' }}>{value || ''}</span>
    </p>
  );
}

// Premium sample row: fixed-width label column, colon in its own column,
// value after it. Empty values stay completely blank — no placeholder
// words, dotted lines or dash substitutes on the printed cover.
function Row({ label, value, bold = false, green = false }) {
  const empty = value === undefined || value === null || String(value).trim() === '';
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', margin: '3mm 0' }}>
      <span style={{ width: '50mm', flexShrink: 0, fontWeight: 'bold', letterSpacing: '0.6px' }}>{label}</span>
      <span style={{ width: '6mm', flexShrink: 0, fontWeight: 'bold' }}>:</span>
      <span style={{ fontWeight: bold ? 'bold' : 'normal', color: green ? GREEN : 'inherit', textDecoration: 'none' }}>
        {empty ? '' : <span style={{ textDecoration: 'none', color: 'inherit' }}>{value}</span>}
      </span>
    </div>
  );
}

export default function CoverPreview({ data, deptName, deptShort, showWatermark = true }) {
  // --- Fit-to-one-page -------------------------------------------------------
  // The sheet is exactly A4. When the content is tall (many lab-index rows or
  // many group members), it used to grow past A4 and the exported PDF then
  // squashed it back into one page, wrecking the format. Instead, the body
  // content is now measured after every render and, only when it is too tall,
  // scaled down just enough to fit one page — the frame, crest and page size
  // never change, and ordinary covers render at 100% as before.
  const fitRef = useRef(null);
  const [fit, setFit] = useState({ scale: 1, height: null });
  useLayoutEffect(() => {
    const el = fitRef.current;
    if (!el) return;
    const AVAILABLE = 1005; // 297mm page minus .cover-body padding (17mm top + 14mm bottom), px @96dpi
    const h = el.scrollHeight;
    const scale = h > AVAILABLE ? Math.max(0.5, AVAILABLE / h) : 1;
    const height = Math.round(h * scale);
    setFit((prev) => (prev.scale === scale && prev.height === height ? prev : { scale, height }));
  });

  const premium = data.design !== 'classic';
  const isProposal = data.type === 'proposal';
  const title = (TITLES[data.type] || TITLES.assignment)(data);
  const teacherLine = [data.teacherDesignation, deptShort, 'USTC'].filter(Boolean).join(', ');
  const deptFull = deptName ? `Department of ${deptName}` : '';
  const deptOf = deptName ? `Dept. of ${deptName}` : '';

  // Field rows for the course block, shared by both designs. On a proposal
  // cover the course is optional, so its rows appear only when filled in,
  // and the department is printed as its own line further down instead.
  const courseRows = [
    ...(isProposal
      ? [
          ...(data.courseCode ? [{ label: 'COURSE CODE', value: data.courseCode, bold: true }] : []),
          ...(data.courseTitle ? [{ label: 'COURSE TITLE', value: data.courseTitle, bold: true }] : []),
        ]
      : [
          { label: 'COURSE CODE', value: data.courseCode, bold: true },
          { label: 'COURSE TITLE', value: data.courseTitle, bold: true },
        ]),
    ...(data.type === 'lab-report'
      ? [
          { label: 'EXPERIMENT NO', value: data.number, bold: true },
          { label: 'EXPERIMENT NAME', value: data.title, bold: true, green: true },
        ]
      : []),
    ...(data.type === 'assignment'
      ? [
          { label: 'ASSIGNMENT NO', value: data.number, bold: true },
          { label: 'ASSIGNMENT TITLE', value: data.title, bold: true, green: true },
        ]
      : []),
    ...(data.type === 'group-project' ? [{ label: 'PROJECT TITLE', value: data.title, bold: true, green: true }] : []),
    ...(data.type === 'lab-index' ? [{ label: 'TOPIC', value: data.title }] : []),
    ...(data.topic && data.type !== 'lab-index' && data.type !== 'group-project' && !isProposal
      ? [{ label: 'TOPIC', value: data.topic }]
      : []),
    ...(deptFull && !isProposal ? [{ label: 'DEPARTMENT', value: deptFull }] : []),
  ];

  // Density tiers for long lab-index tables: tighter cells mean the fit-to-page
  // scaler above rarely has to shrink anything.
  const rowCount = (data.experiments || []).length;
  const cellPad = rowCount > 20 ? '0.8mm 1.6mm' : rowCount > 12 ? '1.1mm 1.8mm' : '1.6mm 2mm';
  const tableFont = rowCount > 20 ? '9.5pt' : rowCount > 12 ? '10.5pt' : '11.5pt';
  const memberCount = (data.members || []).length;

  const byRows = [
    { label: 'NAME', value: data.studentName, bold: true },
    { label: 'CONTACT NO', value: data.contactNo },
    { label: 'ROLL NO', value: data.rollNo, bold: true },
    { label: 'SEMESTER', value: data.semester },
    { label: 'SECTION', value: data.section, bold: true },
    ...(deptOf ? [{ label: 'DEPARTMENT', value: deptOf }] : []),
  ];

  // Credit line shows the site the student is actually on (Vercel or
  // Netlify copy), so it is never the wrong domain.
  const siteHost =
    typeof window !== 'undefined' && !/localhost|127\.0\.0\.1/.test(window.location.hostname)
      ? window.location.hostname
      : 'ustccover.vercel.app';

  return (
    <div className="cover-sheet" id="cover-sheet">
      {/* Faint credit line in the page footer, below the frame — printed
          covers carry the site's name without disturbing the format. It is
          a real link; the PDF export adds a clickable annotation over it
          (see lib/export.js), so clicking it in the PDF opens the site. */}
      <a
        href={`https://${siteHost}`}
        target="_blank"
        rel="noreferrer"
        style={{
          position: 'absolute',
          bottom: '3mm',
          left: 0,
          right: 0,
          textAlign: 'center',
          fontSize: '7.5pt',
          letterSpacing: '0.4px',
          color: premium ? '#00582f' : '#14213d',
          opacity: 0.55,
          textDecoration: 'none',
        }}
      >
        generated by: {siteHost}
      </a>
      {premium ? (
        <>
          <div className="cover-frame-outer" />
          <div className="cover-frame-inner" />
          {showWatermark && <img className="cover-watermark" src="/ustc-logo.png" alt="" />}
        </>
      ) : (
        <div className="cover-frame-single" />
      )}

      <div className="cover-body" style={{ textAlign: premium ? 'left' : 'center' }}>
        <div style={{ height: fit.height ?? undefined }}>
          <div
            ref={fitRef}
            style={{
              transform: fit.scale < 1 ? `scale(${fit.scale})` : 'none',
              transformOrigin: 'top left',
              width: fit.scale < 1 ? `${100 / fit.scale}%` : '100%',
            }}
          >
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <img
            src="/ustc-logo.png"
            alt="USTC logo"
            style={{ height: premium ? '34mm' : '26mm', margin: '0 auto', display: 'block' }}
          />
          <h1
            style={{
              fontSize: premium ? '20pt' : '18pt',
              fontWeight: 'bold',
              lineHeight: 1.15,
              margin: '3mm 0 1mm',
              color: premium ? '#00582f' : '#14213d',
              textTransform: premium ? 'none' : 'uppercase',
            }}
          >
            University of Science and Technology Chittagong
          </h1>
          <p style={{ letterSpacing: '4px', fontSize: '10.5pt', margin: 0, color: '#333' }}>CHITTAGONG, BANGLADESH</p>
          {premium && <div style={{ borderTop: '2.5px solid #00703c', marginTop: '3.5mm' }} />}
        </div>

        {/* Document title */}
        {premium ? (
          <h2 style={{ textAlign: 'center', fontSize: '19pt', fontWeight: 'bold', margin: '8mm 0 6mm', letterSpacing: '1.5px' }}>
            {title}
          </h2>
        ) : (
          <h2
            style={{
              textAlign: 'center',
              fontSize: '17pt',
              fontWeight: 'bold',
              textDecoration: 'underline',
              margin: '9mm 0 7mm',
              letterSpacing: '1px',
            }}
          >
            {title}
          </h2>
        )}

        {/* Proposal title — centred and bold under the document heading */}
        {isProposal && data.proposalTitle && (
          <p style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14.5pt', lineHeight: 1.4, margin: '0 6mm 6mm' }}>
            {data.proposalTitle}
          </p>
        )}

        {/* Course block */}
        <div style={{ fontSize: '12.5pt', lineHeight: premium ? 1.55 : 1.9 }}>
          {courseRows.map((r) =>
            premium ? <Row key={r.label} {...r} /> : <Line key={r.label} label={r.label} value={r.value} />
          )}
        </div>

        {/* Lab index table */}
        {data.type === 'lab-index' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '6mm', fontSize: tableFont }}>
            <thead>
              <tr>
                {['Exp. No', 'Experiment Name', 'Date', 'Page No', 'Remarks'].map((h) => (
                  <th key={h} style={{ border: '1px solid #333', padding: cellPad, textAlign: 'left', background: '#eef7f1' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data.experiments || []).map((ex, i) => (
                <tr key={i}>
                  <td style={{ border: '1px solid #333', padding: cellPad }}>{ex.no || i + 1}</td>
                  <td style={{ border: '1px solid #333', padding: cellPad }}>{ex.name}</td>
                  <td style={{ border: '1px solid #333', padding: cellPad }}>{formatDateBD(ex.date)}</td>
                  <td style={{ border: '1px solid #333', padding: cellPad }}>{ex.page || ''}</td>
                  <td style={{ border: '1px solid #333', padding: cellPad }} />
                </tr>
              ))}
              {(data.experiments || []).length === 0 && (
                <tr>
                  <td colSpan={5} style={{ border: '1px solid #333', padding: cellPad }} />
                </tr>
              )}
            </tbody>
          </table>
        )}

        {/* Proposal team — SUBMITTED BY list, one "Name — ID" line each.
            Fully blank rows are skipped; blank values stay blank. */}
        {isProposal && (
          <div style={{ marginTop: '8mm', fontSize: '12.5pt', lineHeight: premium ? 1.55 : 1.9 }}>
            <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 2mm', textAlign: premium ? 'left' : 'center' }}>
              SUBMITTED BY :
            </p>
            {(data.team || [])
              .filter((m) => (m.name && m.name.trim()) || (m.id && m.id.trim()))
              .map((m, i) => (
                <p key={i} style={{ margin: '1.5mm 0', textAlign: premium ? 'left' : 'center' }}>
                  <span style={{ fontWeight: 'bold' }}>{m.name}</span>
                  {m.id ? ` — ${m.id}` : ''}
                </p>
              ))}
          </div>
        )}

        {/* Submitted to — in the Premium design the whole block (heading,
            box and every line inside it) is centre-aligned, so a long
            designation wraps centred exactly like the approved sample. */}
        <div style={{ marginTop: '9mm', fontSize: '12.5pt' }}>
          <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 3mm', textAlign: premium ? 'center' : 'left' }}>SUBMITTED TO :</p>
          {premium ? (
            <div style={{ border: '1.5px solid #111', background: '#fff', padding: '4mm 5mm', maxWidth: '140mm', margin: '0 auto', textAlign: 'center', lineHeight: 1.6 }}>
              <p style={{ fontWeight: 'bold', margin: 0, fontSize: '13pt' }}>{data.teacherName || ''}</p>
              {data.teacherDesignation && <p style={{ margin: 0 }}>{data.teacherDesignation},</p>}
              <p style={{ margin: 0 }}>{[deptShort, 'USTC'].filter(Boolean).join(', ')}</p>
            </div>
          ) : (
            <div style={{ lineHeight: 1.6, textAlign: 'center' }}>
              <p style={{ fontWeight: 'bold', margin: 0, fontSize: '13pt' }}>{data.teacherName || ''}</p>
              <p style={{ margin: 0 }}>{teacherLine}</p>
            </div>
          )}
        </div>

        {/* Proposal department line, centred under the Submitted To block */}
        {isProposal && deptFull && (
          <p style={{ textAlign: 'center', fontSize: '12.5pt', margin: '6mm 0 0' }}>{deptFull}</p>
        )}

        {/* Submitted by — exactly the sample's fields: NAME, ID NO, ROLL NO,
            SEMESTER, SECTION, DEPARTMENT (no BATCH on the printed cover).
            Proposal covers list the team above instead. */}
        {!isProposal && (
        <div style={{ marginTop: '8mm', fontSize: '12.5pt', lineHeight: premium ? 1.55 : 1.9 }}>
          <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 2mm' }}>SUBMITTED BY :</p>
          {byRows.map((r) =>
            premium ? <Row key={r.label} {...r} /> : <Line key={r.label} label={r.label} value={r.value} />
          )}
          {data.type === 'group-project' && (data.members || []).length > 0 && (
            <div style={{ marginTop: '3mm' }}>
              <p style={{ fontWeight: 'bold', margin: '0 0 2mm' }}>GROUP MEMBERS :</p>
              {/* Two-column member cards. Flex wrap (not CSS grid) so the
                  html2canvas export fallback lays them out identically. */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3mm' }}>
                {(data.members || []).map((m, i) => (
                  <div
                    key={i}
                    style={{
                      width: memberCount === 1 ? '100%' : 'calc(50% - 1.5mm)',
                      boxSizing: 'border-box',
                      border: '1px solid #cbd5e1',
                      borderTop: `3px solid ${GREEN}`,
                      background: '#fff',
                      padding: memberCount > 6 ? '2mm' : '3mm',
                      textAlign: 'left',
                      fontSize: memberCount > 6 ? '11pt' : '12pt',
                      lineHeight: 1.45,
                    }}
                  >
                    <p style={{ fontWeight: 'bold', margin: 0 }}>{m.name}</p>
                    {m.contact && <p style={{ margin: '1mm 0 0' }}>Contact: {m.contact}</p>}
                    {m.roll && <p style={{ margin: '1mm 0 0' }}>Roll: {m.roll}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        )}

        {/* Bottom row: date + remark. On a proposal cover the row appears
            only when a submission date is set. */}
        {(!isProposal || data.submissionDate) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginTop: '12mm',
            fontSize: '12.5pt',
          }}
        >
          <p style={{ margin: 0 }}>
            <span style={{ fontWeight: 'bold' }}>DATE OF SUBMISSION :</span> {formatDateBD(data.submissionDate)}
          </p>
          <div style={{ border: '1.5px solid #111', background: '#fff', width: '68mm', height: '30mm', padding: '2mm 3mm' }}>
            <span style={{ fontWeight: 'bold', fontSize: '11pt' }}>REMARK :</span>
          </div>
        </div>
        )}
          </div>
        </div>
      </div>
    </div>
  );
}
