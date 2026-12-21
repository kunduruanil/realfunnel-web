import Link from "next/link";
import { Cta } from "./blocks";
import { JsonLd } from "./JsonLd";
import { POSTS, SITE } from "@/lib/site";

export function Article({ slug, children }: { slug: string; children: React.ReactNode }) {
  const p = POSTS.find((x) => x.slug === slug)!;
  return (
    <>
      <article>
        <header className="bg-frost">
          <div className="wrap py-14 sm:py-20">
            <h1 className="h-page max-w-[20ch]">{p.title}</h1>
            <p className="mt-6">By the RealFunnel team, <time dateTime={p.date}>21 December 2026</time></p>
          </div>
        </header>
        <div className="wrap py-14 sm:py-20"><div className="prose max-w-[46rem] text-[1.1rem]">{children}</div></div>
      </article>
      <aside className="wrap border-t border-line py-10">
        <h2 className="text-2xl">Read next</h2>
        <ul className="mt-3 space-y-2">{POSTS.filter((x) => x.slug !== slug).map((x) => <li key={x.slug}><Link className="link" href={`/blog/${x.slug}`}>{x.title}</Link></li>)}</ul>
      </aside>
      <Cta />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.description, datePublished: p.date, dateModified: p.date, mainEntityOfPage: `${SITE}/blog/${slug}`, author: { "@type": "Organization", name: "RealFunnel", url: SITE }, publisher: { "@type": "Organization", name: "RealFunnel" } }} />
    </>
  );
}
