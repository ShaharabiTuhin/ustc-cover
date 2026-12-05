// Renders the A4 cover sheet exactly as it will be exported.
// "premium" follows the approved USTC sample design: Times New Roman, large
// centred crest, left-aligned body, green double frame, faint watermark,
// Submitted To in a box, Date of Submission bottom-left, Remark box bottom-right.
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

function Line({ label, value }) {
  return (
    <p style={{ margin: '2.5mm 0' }}>
      <span style={{ fontWeight: 'bold', letterSpacing: '0.4px' }}>{label} :</span>{' '}
      <span>{value || ''}</span>
    </p>
  );
}

export default function CoverPreview({ data, deptName, deptShort }) {
  const premium = data.design !== 'classic';
  const title = (TITLES[data.type] || TITLES.assignment)(data);
  const teacherLine = [data.teacherDesignation, deptShort, 'USTC'].filter(Boolean).join(', ');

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
              fontSize: premium ? '21pt' : '18pt',
              fontWeight: 'bold',
              lineHeight: 1.15,
              margin: '3mm 0 1mm',
              color: premium ? '#00582f' : '#14213d',
              textTransform: 'uppercase',
            }}
          >
            University of Science and Technology Chittagong
          </h1>
          <p style={{ letterSpacing: '4px', fontSize: '10.5pt', margin: 0, color: '#333' }}>CHITTAGONG, BANGLADESH</p>
        </div>

        {/* Document title */}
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

        {/* Course block */}
        <div style={{ fontSize: '12.5pt', lineHeight: 1.9 }}>
          <Line label="COURSE CODE" value={data.courseCode} />
          <Line label="COURSE TITLE" value={data.courseTitle} />
          {data.type === 'lab-report' && (
            <>
              <Line label="EXPERIMENT NO" value={data.number} />
              <Line label="EXPERIMENT NAME" value={data.title} />
            </>
          )}
          {data.type === 'assignment' && (
            <>
              <Line label="ASSIGNMENT NO" value={data.number} />
              <Line label="ASSIGNMENT TITLE" value={data.title} />
            </>
          )}
          {data.type === 'group-project' && <Line label="PROJECT TITLE" value={data.title} />}
          {data.type === 'lab-index' && <Line label="TOPIC" value={data.title} />}
          {data.topic && data.type !== 'lab-index' && data.type !== 'group-project' && (
            <Line label="TOPIC" value={data.topic} />
          )}
          <Line label="DEPARTMENT" value={deptName ? `Department of ${deptName}` : ''} />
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
            <div style={{ border: '1.5px solid #00703c', padding: '4mm 5mm', maxWidth: '120mm', lineHeight: 1.6 }}>
              <p style={{ fontWeight: 'bold', margin: 0, fontSize: '13pt' }}>{data.teacherName || ''}</p>
              <p style={{ margin: 0 }}>{teacherLine}</p>
            </div>
          ) : (
            <div style={{ lineHeight: 1.6, textAlign: premium ? 'left' : 'center' }}>
              <p style={{ fontWeight: 'bold', margin: 0, fontSize: '13pt' }}>{data.teacherName || ''}</p>
              <p style={{ margin: 0 }}>{teacherLine}</p>
            </div>
          )}
        </div>

        {/* Submitted by */}
        <div style={{ marginTop: '8mm', fontSize: '12.5pt', lineHeight: 1.9 }}>
          <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 2mm' }}>SUBMITTED BY :</p>
          <Line label="NAME" value={data.studentName} />
          <Line label="ID NO" value={data.studentId} />
          <Line label="ROLL NO" value={data.rollNo} />
          <Line label="SEMESTER" value={data.semester} />
          <Line label="SECTION" value={data.section} />
          {data.batch && <Line label="BATCH" value={data.batch} />}
          <Line label="DEPARTMENT" value={deptShort ? `${deptShort}, USTC` : ''} />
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
          <div style={{ border: '1.5px solid #333', width: '62mm', height: '24mm', padding: '2mm 3mm' }}>
            <span style={{ fontWeight: 'bold', fontSize: '11pt' }}>REMARK :</span>
          </div>
        </div>
      </div>
    </div>
  );
}
