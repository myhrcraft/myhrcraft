"use client";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className="btn btn-primary" onClick={() => window.print()} data-cta="print_template">
      {label}
    </button>
  );
}
