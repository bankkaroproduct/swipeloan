import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { brandConfig } from "@/config/brand.config";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/seoUtils";
import { notFound } from "next/navigation";
import { blogs } from "@/data/blogs";
import BlogsPostView from "@/views/BlogsPost";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return blogs.map((blog) => ({ slug: blog.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const blog = blogs.find((b) => b.slug === slug);

  if (!blog) {
    return { title: `Article Not Found | ${brandConfig.name}` };
  }

  return {
    title: `${blog.title} | ${brandConfig.name} Blog`,
    description: blog.excerpt,
    robots: 'noindex, follow',
    alternates: { canonical: `${SITE_URL}/blogs/${slug}` },
    openGraph: {
      title: blog.title,
      description: blog.excerpt,
      images: [{ url: blog.image, width: 800, height: 600 }],
      type: "article",
    },
  };
}

export default async function BlogSlugPage({ params }: Props) {
  const { slug } = await params;
  const blog = blogs.find((b) => b.slug === slug);

  if (!blog) {
    notFound();
  }

  return (
    <>
      <Navigation />
      <div className="pt-20">
        <BlogsPostView slug={slug} />
      </div>
      <Footer />
    </>
  );
}
