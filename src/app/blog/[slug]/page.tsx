"use client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import BlogPost from "@/views/BlogPost";

export default function BlogPostPage() {
    return (
    <>
      <Navigation />
      <div className="pt-20">
        <BlogPost />
      </div>
      <Footer />
    </>
  );
}
