"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Share2, ArrowUp, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { blogs } from "@/data/blogs";
import { toast } from "sonner";

const BlogPost = () => {
  const { slug } = useParams();
  const router = useRouter();
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const blog = blogs.find(b => b.slug === slug);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setShowStickyBar(scrollY > 300);
      setShowScrollTop(scrollY > 800);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleShare = async () => {
    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: blog?.title,
          text: blog?.excerpt,
          url: shareUrl,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          navigator.clipboard.writeText(shareUrl);
          toast.success("Link copied to clipboard");
        }
      }
    } else {
      navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied to clipboard");
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!blog) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-page px-4">
        <div className="text-center">
          <h1 className="font-serif font-semibold text-3xl sm:text-4xl mb-4 text-brand-ink">Blog post not found</h1>
          <Button onClick={() => router.push('/')} size="lg">Go back home</Button>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    const lines = blog.content.split('\n');
    const elements: React.ReactNode[] = [];
    let listItems: React.ReactNode[] = [];
    let listType: 'bullet' | 'number' | null = null;

    const flushList = () => {
      if (listItems.length > 0) {
        if (listType === 'bullet') {
          elements.push(
            <ul key={`list-${elements.length}`} className="space-y-3 my-8 pl-1">
              {listItems}
            </ul>
          );
        } else if (listType === 'number') {
          elements.push(
            <ol key={`list-${elements.length}`} className="space-y-3 my-8 pl-1 counter-reset">
              {listItems}
            </ol>
          );
        }
        listItems = [];
        listType = null;
      }
    };

    // The post title is already shown in the header, so skip it if the article body repeats it
    let titleSkipped = false;

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      if (!titleSkipped && trimmed.startsWith('# ') && trimmed.slice(2).trim() === blog.title.trim()) {
        titleSkipped = true;
        return;
      }

      // Main heading
      if (trimmed.startsWith('# ')) {
        flushList();
        elements.push(
          <h1 key={`h1-${index}`} className="text-3xl md:text-4xl font-serif font-semibold mt-10 mb-6 text-brand-ink leading-tight">
            {trimmed.slice(2)}
          </h1>
        );
      }
      // Section heading
      else if (trimmed.startsWith('## ')) {
        flushList();
        elements.push(
          <div key={`h2-container-${index}`} className="mt-12 mb-6">
            <div className="h-px bg-brand-surface mb-8" />
            <h2 className="font-serif font-semibold text-2xl md:text-3xl text-brand-ink leading-tight">
              {trimmed.slice(3)}
            </h2>
          </div>
        );
      }
      // Sub-heading
      else if (trimmed.startsWith('### ')) {
        flushList();
        elements.push(
          <h3 key={`h3-${index}`} className="font-serif font-semibold text-xl md:text-2xl mt-10 mb-5 text-brand-ink leading-tight">
            {trimmed.slice(4)}
          </h3>
        );
      }
      // Bullet list
      else if (trimmed.startsWith('- ')) {
        if (listType !== 'bullet') {
          flushList();
          listType = 'bullet';
        }
        listItems.push(
          <li key={`li-${index}`} className="flex gap-3 items-start group">
            <div className="flex-shrink-0 mt-1">
              <CheckCircle2 className="w-5 h-5 text-brand-accent" strokeWidth={1.5} />
            </div>
            <span className="text-sm sm:text-base leading-[1.8] text-brand-text">
              {trimmed.slice(2)}
            </span>
          </li>
        );
      }
      // Numbered list
      else if (/^\d+\./.test(trimmed)) {
        if (listType !== 'number') {
          flushList();
          listType = 'number';
        }
        const content = trimmed.replace(/^\d+\.\s*/, '');
        listItems.push(
          <li key={`num-${index}`} className="flex gap-3 items-start group">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-surface flex items-center justify-center mt-0.5">
              <span className="text-xs font-semibold text-brand-accent">{listItems.length + 1}</span>
            </div>
            <span className="text-sm sm:text-base leading-[1.8] text-brand-text">
              {content}
            </span>
          </li>
        );
      }
      // Bold text handling
      else if (trimmed.includes('**')) {
        flushList();
        const parts = trimmed.split('**');
        elements.push(
          <p key={`p-${index}`} className="mb-5 text-sm sm:text-base leading-[1.8] text-brand-text">
            {parts.map((part, i) =>
              i % 2 === 0 ? part : <strong key={i} className="font-semibold text-brand-ink">{part}</strong>
            )}
          </p>
        );
      }
      // Regular paragraph
      else if (trimmed) {
        flushList();
        elements.push(
          <p key={`p-${index}`} className="mb-5 text-sm sm:text-base leading-[1.8] text-brand-text">
            {trimmed}
          </p>
        );
      }
      // Empty line for spacing
      else if (!trimmed && listType === null) {
        elements.push(<div key={`space-${index}`} className="h-2" />);
      }
    });

    flushList(); // Flush any remaining list
    return elements;
  };

  return (
    <div className="min-h-screen bg-brand-page">
      {/* Hero image (clean, no overlay) */}
      <div className="relative h-[40vh] sm:h-[45vh] md:h-[400px] overflow-hidden bg-brand-surface">
        <img src={blog.image} alt={blog.title} className="w-full h-full object-cover" />

        <button
          onClick={() => router.push('/')}
          className="absolute top-4 left-4 sm:top-6 sm:left-6 flex items-center gap-2 text-brand-ink bg-white px-3 py-2 sm:px-4 sm:py-2.5 rounded-full border border-brand-line hover:bg-brand-surface touch-target transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 text-brand-primary group-hover:-translate-x-0.5 transition-transform" strokeWidth={1.5} />
          <span className="text-sm sm:text-base font-medium">Back</span>
        </button>
      </div>

      {/* Title and meta on white */}
      <header className="max-w-3xl mx-auto px-5 sm:px-6 md:px-8 pt-10 sm:pt-12">
        <div className="sm-chip mb-4">
          {blog.category}
        </div>
        <h1 className="font-serif font-semibold text-3xl sm:text-4xl md:text-5xl text-brand-ink mb-4 leading-tight tracking-[-0.025em]">
          {blog.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-brand-muted text-xs sm:text-sm">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            <span>{blog.date}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.5} />
            <span>{blog.readTime}</span>
          </div>
          <div className="font-medium text-brand-text">By {blog.author}</div>
        </div>
      </header>

      {/* Content Container with Mobile Padding */}
      <article className="max-w-3xl mx-auto px-5 sm:px-6 md:px-8 pt-6 pb-8 sm:pb-10 md:pb-12">
        {/* Share Button - Pill Style */}
        <div className="flex justify-end mb-8">
          <button
            onClick={handleShare}
            className="sm-btn-secondary px-5 py-2.5 touch-target"
          >
            <Share2 className="w-4 h-4" strokeWidth={1.5} />
            <span>Share</span>
          </button>
        </div>

        {/* Blog Content with Premium Typography */}
        <div className="blog-content">
          {renderContent()}
        </div>

        {/* Tags Section - Modern Pills */}
        <div className="mt-12 pt-8 border-t border-brand-line">
          <p className="sm-eyebrow mb-4">Topics</p>
          <div className="flex flex-wrap gap-2">
            {blog.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center bg-brand-surface text-brand-ink px-4 py-2 rounded-full text-sm font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Author Card - Premium Design */}
        <div className="mt-10 p-5 sm:p-6 bg-white rounded-panel border border-brand-line">
          <p className="sm-eyebrow mb-2">Written by</p>
          <p className="font-serif font-semibold text-xl md:text-2xl text-brand-ink mb-1">{blog.author}</p>
          <p className="text-sm text-brand-muted">Financial content specialist</p>
        </div>

        {/* Back to Home CTA - Full Width Premium Button */}
        <div className="mt-10 sm:mt-12">
          <Button
            size="lg"
            onClick={() => router.push('/')}
            className="w-full sm:w-auto sm:min-w-[240px] group"
          >
            <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" strokeWidth={1.5} />
            Back to home
          </Button>
        </div>
      </article>

      {/* Sticky Quick Action Bar - Bottom Glassmorphic */}
      {showStickyBar && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center gap-2 bg-white/90 backdrop-blur-xl px-4 py-3 rounded-full border border-brand-line">
            {/* Back Button */}
            <button
              onClick={() => router.push('/')}
              className="sm-icon-btn transition-colors touch-target"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.5} />
            </button>

            {/* Divider */}
            <div className="h-6 w-px bg-brand-surface" />

            {/* Share Button */}
            <button
              onClick={handleShare}
              className="sm-icon-btn transition-colors touch-target"
              aria-label="Share article"
            >
              <Share2 className="w-5 h-5" strokeWidth={1.5} />
            </button>

            {/* Divider */}
            {showScrollTop && <div className="h-6 w-px bg-brand-surface" />}

            {/* Scroll to Top - Only shows after scrolling further */}
            {showScrollTop && (
              <button
                onClick={scrollToTop}
                className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-primary text-white hover:bg-brand-primary-hover transition-colors touch-target"
                aria-label="Scroll to top"
              >
                <ArrowUp className="w-5 h-5" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogPost;
