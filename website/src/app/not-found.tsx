import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap py-28">
      <h1 className="h-page">This page is not here</h1>
      <p className="mt-5 text-lg">The address may have changed. Start from the home page, or tell us what you were looking for.</p>
      <div className="mt-8 flex gap-3"><Link href="/" className="btn btn-primary">Go to the home page</Link><Link href="/contact-quote" className="btn btn-quiet">Contact us</Link></div>
    </section>
  );
}
