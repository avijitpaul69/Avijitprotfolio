import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, X } from 'lucide-react';
import type { BlogPost } from '../types/cms';

interface BlogModalProps {
  post: BlogPost | null;
  onClose: () => void;
  onNextPost: () => void;
}

export const BlogModal: React.FC<BlogModalProps> = ({ post, onClose, onNextPost }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!post) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [post, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [post?.id]);

  if (!post) return null;

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/#blog-${post.id}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blog-modal-title"
      onClick={onClose}
    >
      <article
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-white p-6 sm:p-10 shadow-2xl border border-black/5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6E6E]">
            <span>{post.topic}</span>
            <span aria-hidden="true">·</span>
            <span>{post.date}</span>
            <span aria-hidden="true">·</span>
            <span>{post.readTime}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="w-10 h-10 rounded-full bg-[#F2F2F2] text-[#141414] flex items-center justify-center hover:bg-[#E4E4E4] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2
          id="blog-modal-title"
          className="mt-4 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] text-balance"
        >
          {post.title}
        </h2>

        <div className="mt-6 space-y-4 text-[15px] leading-[1.75] text-[#3F3F3F]">
          {post.paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {post.keyTakeaway && (
          <div className="mt-8 rounded-2xl border border-black/10 bg-[#FAFAFA] p-5">
            <p className="text-xs font-medium text-[#6E6E6E]">Studio Takeaway</p>
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#141414]">
              {post.keyTakeaway}
            </p>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-black/8 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4D4D4] px-5 py-2 text-xs font-medium text-[#141414] hover:border-[#141414] transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Link copied' : 'Copy essay link'}
          </button>

          <button
            type="button"
            onClick={onNextPost}
            className="inline-flex items-center gap-2 rounded-full border border-[#141414] px-5 py-2 text-xs font-medium text-[#141414] hover:bg-[#141414] hover:text-white transition-colors cursor-pointer"
          >
            Next note
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </article>
    </div>
  );
};
