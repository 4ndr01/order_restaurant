import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogArticle from "@/components/BlogArticle";
import { BLOG_POSTS, blogPostBySlug } from "@/lib/blog";
import { blogImages } from "@/lib/blog/images";
import { articlePageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPostBySlug(slug);
  if (!post) {
    return {};
  }
  return articlePageMetadata({
    title: post.title,
    description: post.description,
    path: post.href,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    image: blogImages(post.slug)[0],
  });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPostBySlug(slug);
  if (!post) {
    notFound();
  }
  return <BlogArticle post={post} />;
}
