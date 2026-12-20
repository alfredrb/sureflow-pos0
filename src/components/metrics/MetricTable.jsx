import React from "react";

const side = (column) => (column.align === "left" ? "text-left" : "text-right");

// A report table. Each column says how to show its cell for a row:
// { key, label, cell: (row) => what to show, align: "left" (numbers sit right), strong }.
export default function MetricTable({ title, caption, columns, rows, rowKey, empty }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-5 py-3.5">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {caption ? <p className="mt-0.5 text-xs text-muted-foreground">{caption}</p> : null}
      </div>
      {rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
                {columns.map((c) => (
                  <th key={c.key} className={`whitespace-nowrap px-4 py-3 font-medium ${side(c)}`}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={rowKey(row)} className="hover:bg-muted/50">
                  {columns.map((c) => (
                    <td key={c.key} className={`whitespace-nowrap px-4 py-3 ${side(c)} ${c.strong ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}