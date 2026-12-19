"use client";

// Shown when the database cannot be reached.
export default function ReportError() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">We can&apos;t load this report</h1>
      <p className="mt-3 leading-relaxed text-muted">
        Something went wrong on our side. Please refresh the page in a minute.
      </p>
    </main>
  );
}
