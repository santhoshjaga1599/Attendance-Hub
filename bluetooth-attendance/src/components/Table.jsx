import React from 'react';

const Table = ({ headers, rows, actions = null }) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-700">
            {headers.map((header, idx) => (
              <th key={idx} className="px-6 py-3 text-left text-sm font-semibold text-gray-300">
                {header}
              </th>
            ))}
            {actions && <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length + (actions ? 1 : 0)} className="px-6 py-8 text-center text-gray-400">
                No data available
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => (
              <tr key={idx} className="border-b border-gray-700 hover:bg-gray-750 transition-colors duration-150">
                {headers.map((header, headerIdx) => (
                  <td key={headerIdx} className="px-6 py-4 text-sm text-gray-300">
                    {row[header]}
                  </td>
                ))}
                {actions && (
                  <td className="px-6 py-4 text-sm">
                    <div className="flex gap-2">
                      {actions(row)}
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
