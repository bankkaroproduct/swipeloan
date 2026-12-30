"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, ArrowRight, Search } from "lucide-react";
import { Link } from "@/components/Link";
import { blogs } from "@/data/blogs";

const CATEGORIES = ["All", "Savings Tips", "Travel Rewards", "Credit Building", "Card Comparisons", "Financial Education"];

const BlogsGrid = () => {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = blogs.filter((blog) => {
    const matchesCategory = selectedCategory === "All" || blog.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      blog.title.toLowerCase().includes(q) ||
      blog.excerpt.toLowerCase().includes(q) ||
      blog.tags.some((t) => t.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  const [featured, ...rest] = filtered;

  return (
    <div className="section-shell py-10 sm:py-12">
      {/* Search and filter bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-10">
        <div className="flex gap-2.5 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button key={cat} type="button" aria-pressed={selectedCategory === cat} onClick={() => setSelectedCategory(cat)} className="sl-pill">
              {cat === "All" ? "All topics" : cat.charAt(0) + cat.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
        <div className="sl-find !mx-0 w-full lg:w-[340px] flex-shrink-0">
          <Search aria-hidden />
          <input type="search" aria-label="Search articles" placeholder="Search articles" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-20 text-brand-text">
          <p className="font-serif font-semibold text-xl text-brand-ink">No articles found</p>
          <p className="text-sm mt-1 text-brand-muted">Try a different search term or category</p>
        </div>
      )}

      {/* Latest guide */}
      {featured && (
        <div
          onClick={() => router.push(`/blogs/${featured.slug}`)}
          className="group mb-10 cursor-pointer grid grid-cols-1 lg:grid-cols-2 gap-0 sm-card sm-card-hover overflow-hidden"
        >
          <div className="relative h-56 sm:h-72 lg:h-full min-h-[220px] overflow-hidden">
            <img
              src={featured.image}
              alt={featured.title}
              className="w-full h-full object-cover"
            />
            <span className="absolute top-4 left-4 sm-chip bg-white">
              {featured.category}
            </span>
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-center">
            <div className="inline-flex items-center gap-1.5 sm-eyebrow mb-3">
              Latest guide
            </div>
            <h2 className="font-serif font-semibold text-xl sm:text-2xl lg:text-3xl text-brand-ink mb-3 group-hover:text-brand-primary transition-colors leading-tight">
              {featured.title}
            </h2>
            <p className="text-brand-text text-sm sm:text-base leading-relaxed mb-4 line-clamp-3">
              {featured.excerpt}
            </p>

            <div className="flex items-center gap-4 text-xs text-brand-muted mb-5">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" strokeWidth={1.5} />
                <span>{featured.date}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" strokeWidth={1.5} />
                <span>{featured.readTime}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              {featured.tags.map((tag) => (
                <span key={tag} className="bg-brand-surface text-brand-ink px-3 py-1 rounded-full text-xs font-medium">
                  #{tag}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2 text-brand-primary font-semibold text-sm group-hover:gap-3 transition-all">
              Read article
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </div>
          </div>
        </div>
      )}

      {/* Article grid */}
      {rest.length > 0 && (
        <div className="sl-blog__grid">
          {rest.map((blog) => (
            <article key={blog.id} className="sl-blog__card">
              <Link to={`/blogs/${blog.slug}`} className="sl-blog__media" tabIndex={-1} aria-hidden>
                <img src={blog.image} alt="" loading="lazy" />
              </Link>
              <div className="sl-blog__body">
                <span className="sm-chip self-start mb-3">{blog.category}</span>
                <h3><Link to={`/blogs/${blog.slug}`}>{blog.title}</Link></h3>
                <p className="sl-blog__meta">
                  <span><Calendar aria-hidden />{blog.date}</span>
                  <span><Clock aria-hidden />{blog.readTime}</span>
                </p>
                <p className="sl-blog__excerpt line-clamp-3">{blog.excerpt}</p>
                <Link to={`/blogs/${blog.slug}`} className="sl-blog__more" aria-label={`Read more: ${blog.title}`}>Read more <ArrowRight aria-hidden /></Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default BlogsGrid;
