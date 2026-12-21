import Link from "next/link";
import { Breadcrumb, Cta, PageHero } from "@/components/blocks";
import { meta, POSTS } from "@/lib/site";

export const metadata = meta("/blog", "Real Estate Sales Blog for Builders | RealFunnel", "Practical guides for Indian builders on real estate CRMs, lead generation, site visits and cost sheets, with free templates.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/blog" name="Blog" />
      <PageHero title="Guides for builders who sell" lead="Short, practical articles on leads, site visits, pricing and tools. Written for sales heads and owners." actions={false} />
      <ul className="wrap py-10 sm:py-16">
        {POSTS.map((p) => (
          <li key={p.slug} className="border-b border-line py-9">
            <h2 className="max-w-[30ch] text-2xl sm:text-3xl"><Link href={`/blog/${p.slug}`} className="decoration-emerald decoration-2 underline-offset-4 hover:underline">{p.title}</Link></h2>
            <p className="mt-3 max-w-[68ch]">{p.description}</p>
            <p className="mt-3 text-[0.95rem]"><time dateTime={p.date}>21 December 2026</time></p>
          </li>
        ))}
      </ul>
      <Cta />
    </>
  );
}
