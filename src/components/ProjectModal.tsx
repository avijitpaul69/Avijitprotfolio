import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import type { ProjectItem } from '../types/cms';
import { ProjectIllustration } from './InkIllustrations';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onSelectAdjacent: (direction: 'prev' | 'next') => void;
  onOpenContactWithProject: (projectTitle: string) => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  onClose,
  onSelectAdjacent,
  onOpenContactWithProject,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [project?.id, project?.imageUrl]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onSelectAdjacent('prev');
      if (e.key === 'ArrowRight') onSelectAdjacent('next');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose, onSelectAdjacent]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-white p-6 sm:p-10 shadow-2xl border border-black/5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6E6E]">
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.client}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.year}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="w-10 h-10 rounded-full bg-[#F2F2F2] text-[#141414] flex items-center justify-center hover:bg-[#E4E4E4] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2
          id="project-modal-title"
          className="mt-3 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] text-balance"
        >
          {project.title}
        </h2>

        <p className="mt-3 text-base leading-relaxed text-[#4A4A4A] max-w-2xl">
          {project.summary}
        </p>

        {/* Visual stage: custom uploaded image or monochrome ink illustration */}
        <div className="mt-6 rounded-2xl bg-[#F7F7F7] border border-black/6 p-6 sm:p-8 flex items-center justify-center overflow-hidden">
          {project.imageUrl && !imgError ? (
            <img
              src={project.imageUrl}
              alt={project.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full max-h-[340px] object-contain rounded-xl"
            />
          ) : (
            <ProjectIllustration
              kind={project.illustration}
              className="w-full max-w-[320px] h-auto"
            />
          )}
        </div>

        {/* Metadata summary row */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-y border-black/8">
          <div>
            <p className="text-xs font-medium text-[#7A7A7A]">Role</p>
            <p className="mt-1 text-sm font-medium text-[#111111]">{project.role}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#7A7A7A]">Measured Outcome</p>
            <p className="mt-1 text-sm font-medium text-[#111111] tabular-nums">
              {project.outcomeMetric}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#111111]">
              The Challenge
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4A4A4A]">
              {project.challenge}
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-[#111111]">
              The Approach
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4A4A4A]">
              {project.solution}
            </p>
          </div>
        </div>

        {project.deliverables.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-medium text-[#7A7A7A]">Deliverables</p>
            <p className="mt-1.5 text-sm text-[#333333]">
              {project.deliverables.join(' / ')}
            </p>
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-8 pt-6 border-t border-black/8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectAdjacent('prev')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4D4] px-4 py-2 text-xs font-medium text-[#141414] hover:border-[#141414] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <button
              type="button"
              onClick={() => onSelectAdjacent('next')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D4D4] px-4 py-2 text-xs font-medium text-[#141414] hover:border-[#141414] transition-colors cursor-pointer whitespace-nowrap"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenContactWithProject(project.title)}
            className="rounded-full border border-[#141414] bg-[#141414] px-6 py-2 text-xs font-medium text-white hover:bg-[#2A2A2A] transition-colors cursor-pointer whitespace-nowrap"
          >
            Ask about similar work
          </button>
        </div>
      </div>
    </div>
  );
};
