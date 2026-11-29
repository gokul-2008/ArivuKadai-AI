export function Skeleton({ width = '100%', height = '20px', borderRadius = 'var(--radius-sm)', style = {} }) {
  return (
    <div
      className="skeleton"
      style={{
        width,
        height,
        borderRadius,
        ...style,
      }}
    />
  );
}

export function StatCardsSkeleton() {
  return (
    <div className="stats-grid">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="stat-card">
          <div className="stat-top">
            <Skeleton width="100px" height="14px" />
            <Skeleton width="36px" height="36px" borderRadius="10px" />
          </div>
          <Skeleton width="130px" height="32px" style={{ marginBottom: 8 }} />
          <Skeleton width="150px" height="12px" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i}>
                <Skeleton width="80px" height="12px" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c}>
                  <Skeleton width={c === 0 ? '120px' : c === cols - 1 ? '70px' : '90px'} height="16px" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CustomerListSkeleton({ count = 5 }) {
  return (
    <div className="customer-list">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="customer-row" style={{ pointerEvents: 'none' }}>
          <div className="customer-info">
            <Skeleton width="38px" height="38px" borderRadius="50%" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Skeleton width="110px" height="16px" />
              <Skeleton width="80px" height="12px" />
            </div>
          </div>
          <Skeleton width="70px" height="20px" />
        </div>
      ))}
    </div>
  );
}
