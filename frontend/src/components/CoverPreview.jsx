// Renders the A4 cover sheet exactly as it will be exported.
// "premium" follows the approved USTC sample design: Times New Roman, large
// centred crest, centred Title Case university name with a green rule under
// the header, LEFT-aligned letter-spaced document title (no underline),
// two-column label : value rows, green Experiment Name / Assignment Title,
// Submitted To in a plain black-bordered box, small faint watermark crest,
// dotted blanks for empty fields, Date of Submission bottom-left and a
// black-bordered Remark box bottom-right, all inside a green double frame.
// "classic" is a plainer single-frame navy variant.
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
};

const GREEN = '#00703c';

// Classic one-line row: "LABEL : value" on a single line.
function Line({ label, value }) {
  return (
    <p style={{ margin: '2.5mm 0' }}>
      <span style={{ fontWeight: 'bold', letterSpacing: '0.4px' }}>{label} :</span>{' '}
      <span>{value || ''}</span>
    </p>
  );
}

// Premium sample row: fixed-width label column, colon in its own column,
// value after it. Empty values render as a dotted blank line, as printed
// on the approved sample (ID NO / SEMESTER).
function Row({ label, value, bold = false, green = false }) {
  const empty = value === undefined || value === null || String(value).trim() === '';
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', margin: '3mm 0' }}>
      <span style={{ width: '50mm', flexShrink: 0, fontWeight: 'bold', letterSpacing: '0.6px' }}>{label}</span>
      <span style={{ width: '6mm', flexShrink: 0, fontWeight: 'bold' }}>:</span>
      <span style={{ fontWeight: bold ? 'bold' : 'normal', color: green ? GREEN : 'inherit' }}>
        {empty ? <span className="cover-blank" /> : value}
      </span>
    </div>
  );
}

export default function CoverPreview({ data, deptName, deptShort }) {
  const premium = data.design !== 'classic';
  const title = (TITLES[data.type] || TITLES.assignment)(data);
  const teacherLine = [data.teacherDesignation, deptShort, 'USTC'].filter(Boolean).join(', ');
  const deptFull = deptName ? `Department of ${deptName}` : '';
  const deptOf = deptName ? `Dept. of ${deptName}` : '';

  // Field rows for the course block, shared by both designs.
  const courseRows = [
    { label: 'COURSE CODE', value: data.courseCode, bold: true },
    { label: 'COURSE TITLE', value: data.courseTitle, bold: true },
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
    ...(data.topic && data.type !== 'lab-index' && data.type !== 'group-project'
      ? [{ label: 'TOPIC', value: data.topic }]
      : []),
    { label: 'DEPARTMENT', value: deptFull },
  ];

  const byRows = [
    { label: 'NAME', value: data.studentName, bold: true },
    { label: 'ID NO', value: data.studentId },
    { label: 'ROLL NO', value: data.rollNo, bold: true },
    { label: 'SEMESTER', value: data.semester },
    { label: 'SECTION', value: data.section, bold: true },
    { label: 'DEPARTMENT', value: deptOf },
  ];

  return (
    <div className="cover-sheet" id="cover-sheet">
      {premium ? (
        <>
          <div className="cover-frame-outer" />
          <div className="cover-frame-inner" />
          <img className="cover-watermark" src="/ustc-logo.png" alt="" />
        </>
      ) : (
        <div className="cover-frame-single" />
      )}

      <div className="cover-body" style={{ textAlign: premium ? 'left' : 'center' }}>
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
          <h2 style={{ textAlign: 'left', fontSize: '19pt', fontWeight: 'bold', margin: '8mm 0 6mm', letterSpacing: '1.5px' }}>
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

        {/* Course block */}
        <div style={{ fontSize: '12.5pt', lineHeight: premium ? 1.55 : 1.9 }}>
          {courseRows.map((r) =>
            premium ? <Row key={r.label} {...r} /> : <Line key={r.label} label={r.label} value={r.value} />
          )}
        </div>

        {/* Lab index table */}
        {data.type === 'lab-index' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '6mm', fontSize: '11.5pt' }}>
            <thead>
              <tr>
                {['Exp. No', 'Experiment Name', 'Date', 'Page No', 'Remarks'].map((h) => (
                  <th key={h} style={{ border: '1px solid #333', padding: '1.6mm 2mm', textAlign: 'left', background: '#eef7f1' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data.experiments || []).map((ex, i) => (
                <tr key={i}>
                  <td style={{ border: '1px solid #333', padding: '1.6mm 2mm' }}>{ex.no || i + 1}</td>
                  <td style={{ border: '1px solid #333', padding: '1.6mm 2mm' }}>{ex.name}</td>
                  <td style={{ border: '1px solid #333', padding: '1.6mm 2mm' }}>{formatDateBD(ex.date)}</td>
                  <td style={{ border: '1px solid #333', padding: '1.6mm 2mm' }}>{ex.page || ''}</td>
                  <td style={{ border: '1px solid #333', padding: '1.6mm 2mm' }} />
                </tr>
              ))}
              {(data.experiments || []).length === 0 && (
                <tr>
                  <td colSpan={5} style={{ border: '1px solid #333', padding: '1.6mm 2mm', color: '#777' }}>
                    Add experiments from the form…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {/* Submitted to */}
        <div style={{ marginTop: '9mm', fontSize: '12.5pt' }}>
          <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 3mm' }}>SUBMITTED TO :</p>
          {premium ? (
            <div style={{ border: '1.5px solid #111', background: '#fff', padding: '4mm 5mm', maxWidth: '122mm', lineHeight: 1.6 }}>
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

        {/* Submitted by — exactly the sample's fields: NAME, ID NO, ROLL NO,
            SEMESTER, SECTION, DEPARTMENT (no BATCH on the printed cover). */}
        <div style={{ marginTop: '8mm', fontSize: '12.5pt', lineHeight: premium ? 1.55 : 1.9 }}>
          <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 2mm' }}>SUBMITTED BY :</p>
          {byRows.map((r) =>
            premium ? <Row key={r.label} {...r} /> : <Line key={r.label} label={r.label} value={r.value} />
          )}
          {data.type === 'group-project' && (data.members || []).length > 0 && (
            <div style={{ marginTop: '3mm' }}>
              <p style={{ fontWeight: 'bold', margin: '0 0 1mm' }}>GROUP MEMBERS :</p>
              {(data.members || []).map((m, i) => (
                <p key={i} style={{ margin: '1mm 0' }}>
                  {i + 1}. {m.name}
                  {m.id ? ` — ID: ${m.id}` : ''}
                  {m.roll ? `, Roll: ${m.roll}` : ''}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Bottom row: date + remark */}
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
      </div>
    </div>
  );
}
