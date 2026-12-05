import { useState } from "react";
import { FolderOpen, Search, Trash2, X } from "lucide-react";
import type { Project } from "../types.ts";

interface ProjectsModalProps {
  isOpen: boolean;
  projects: Project[];
  activeProjectId: string | null;
  onClose: () => void;
  onSelectProject: (project: Project) => void;
  onDeleteProject: (id: string) => void;
}

export function ProjectsModal({
  isOpen,
  projects,
  activeProjectId,
  onClose,
  onSelectProject,
  onDeleteProject,
}: ProjectsModalProps) {
  const [searchQuery, setSearchQuery] = useState("");

  if (!isOpen) return null;

  const filtered = projects.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.history.some((m) => m.content.toLowerCase().includes(q))
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="projects-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[82vh] flex flex-col shadow-lg">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="projects-modal-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              My Projects
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {projects.length} saved in browser storage
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Projects"
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        {projects.length > 0 && (
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/50">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved projects..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
          {projects.length === 0 ? (
            <div className="p-10 text-center">
              <div className="w-10 h-10 rounded-md border border-slate-200 bg-slate-50 flex items-center justify-center mx-auto mb-3 text-slate-400">
                <FolderOpen className="w-5 h-5" />
              </div>
              <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                No saved projects yet
              </h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Generate your first app or website and it will automatically be saved here for reopening anytime.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No projects match "{searchQuery}".
            </div>
          ) : (
            filtered.map((project) => {
              const isActive = project.id === activeProjectId;
              const promptCount = project.history.filter(
                (m) => m.role === "user"
              ).length;

              return (
                <div
                  key={project.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProject(project);
                      onClose();
                    }}
                    className="flex-1 text-left min-w-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {project.title}
                      </span>
                      {isActive && (
                        <span className="text-xs font-medium text-blue-600 shrink-0">
                          · Open
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 tabular-nums">
                      <span>{promptCount} prompts</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Updated{" "}
                        {new Date(project.updatedAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProject(project);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(project.id)}
                      aria-label={`Delete ${project.title}`}
                      className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-500 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
