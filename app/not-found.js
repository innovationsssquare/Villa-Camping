import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col items-center justify-center px-6 text-center transition-colors">
      <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-widest uppercase bg-slate-100 text-slate-600 mb-3">
        404
      </div>
      <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The stay or page you are looking for does not exist, or the link may have expired.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 text-sm font-semibold shadow-md transition-all"
      >
        Browse stays
      </Link>
    </div>
  );
}
