import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">We can&apos;t find this report</h1>
      <p className="mt-3 leading-relaxed text-muted">
        Check that you copied the whole link, or{" "}
        <Link href="/" className="font-medium text-brand underline underline-offset-2">
          make a new report
        </Link>
        .
      </p>
    </main>
  );
}
