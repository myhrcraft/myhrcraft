"use client";

export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl">That did not save</h1>
      <p className="mt-2 text-muted">{error.message || "Something went wrong."}</p>
      <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={reset}>Try again</button>
    </div>
  );
}
