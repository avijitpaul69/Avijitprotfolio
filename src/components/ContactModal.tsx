import React, { useEffect, useState } from 'react';
import { Check, Copy, Send, X } from 'lucide-react';
import type { ContactMessage } from '../types/cms';
import { submitContactMessageToFirestore } from '../services/firebaseCms';

interface ContactModalProps {
  isOpen: boolean;
  studioEmail: string;
  ctaTitle: string;
  initialSubject?: string;
  onClose: () => void;
  onMessageSaved: (entry: ContactMessage) => void;
}

const TOPICS = ['Project Inquiry', 'Illustration Commission', 'Feedback', 'Just Saying Hey'];

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  studioEmail,
  ctaTitle,
  initialSubject = '',
  onClose,
  onMessageSaved,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (isOpen && initialSubject) {
      setTopic('Project Inquiry');
      setMessage(`Hi, I would love to chat about work similar to ${initialSubject}.`);
    }
  }, [isOpen, initialSubject]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(studioEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setError('Please fill in your name, email address, and message.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      let savedEntry: ContactMessage | null = null;
      try {
        savedEntry = await submitContactMessageToFirestore({
          name: trimmedName,
          email: trimmedEmail,
          topic,
          message: trimmedMessage,
        });
      } catch {
        // Fallback to local backend route if Firestore rules are not configured yet
      }

      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: trimmedName,
            email: trimmedEmail,
            topic,
            message: trimmedMessage,
          }),
        });
        if (response.ok) {
          const data = await response.json();
          if (!savedEntry && data?.entry) {
            savedEntry = data.entry as ContactMessage;
          }
        }
      } catch {
        // Static deployment may not have Express /api/contact
      }

      if (!savedEntry) {
        setError('Could not deliver message right now. Please check Firebase rules or copy the studio email.');
        return;
      }

      onMessageSaved(savedEntry);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setName('');
    setEmail('');
    setMessage('');
    setError('');
    setSubmitted(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-[28px] bg-white p-6 sm:p-9 shadow-2xl border border-black/5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="contact-modal-title"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]"
            >
              {ctaTitle || 'Say hey!'}
            </h2>
            <p className="mt-1.5 text-sm text-[#555555]">
              Send a quick note or copy my direct studio email below.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="w-10 h-10 rounded-full bg-[#F2F2F2] text-[#141414] flex items-center justify-center hover:bg-[#E4E4E4] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direct studio email bar */}
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-[#F7F7F7] border border-black/6 px-4 py-3">
          <span className="text-sm font-medium text-[#141414] truncate">
            {studioEmail}
          </span>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/12 px-3.5 py-1.5 text-xs font-medium text-[#141414] hover:border-[#141414] transition-colors shrink-0 cursor-pointer"
          >
            {copiedEmail ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedEmail ? 'Copied' : 'Copy'}
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-2xl border border-black/10 bg-[#FAFAFA] p-6 text-center">
            <div className="mx-auto w-10 h-10 rounded-full bg-[#141414] text-white flex items-center justify-center">
              <Check className="w-5 h-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-[#111111]">
              Note received
            </h3>
            <p className="mt-2 text-sm text-[#4A4A4A] leading-relaxed">
              Thanks for reaching out, {name}. Your note has been saved to the studio inbox.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-full border border-[#D4D4D4] px-5 py-2 text-xs font-medium text-[#141414] hover:border-[#141414] transition-colors cursor-pointer"
              >
                Send another
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#141414] px-5 py-2 text-xs font-medium text-white hover:bg-[#2C2C2C] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <span className="block text-xs font-medium text-[#555555] mb-2">
                Topic
              </span>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((item) => {
                  const selected = topic === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTopic(item)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#141414] text-white'
                          : 'bg-[#F3F3F3] text-[#4A4A4A] hover:bg-[#E7E7E7]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-medium text-[#555555] mb-1.5">
                  Your name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Samira Rahman"
                  className="w-full rounded-xl border border-black/14 bg-white px-3.5 py-2.5 text-sm text-[#141414] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#141414]"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-medium text-[#555555] mb-1.5">
                  Email address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="samira@example.com"
                  className="w-full rounded-xl border border-black/14 bg-white px-3.5 py-2.5 text-sm text-[#141414] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#141414]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-[#555555] mb-1.5">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell me a bit about your idea, timeline, or feedback..."
                className="w-full rounded-xl border border-black/14 bg-white px-3.5 py-2.5 text-sm text-[#141414] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#141414] resize-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                {error}
              </p>
            )}

            <div className="pt-1 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-5 py-2.5 text-sm font-medium text-[#666666] hover:text-[#111111] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full border border-[#141414] bg-[#141414] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#2B2B2B] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Sending...' : 'Send note'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
