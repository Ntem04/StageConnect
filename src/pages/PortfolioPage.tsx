import { useState, type FormEvent } from 'react';
import { FaBriefcase } from 'react-icons/fa6';
import { FiPlus } from 'react-icons/fi';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ActionButton } from '../components/ui/ActionButton';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Modal } from '../components/ui/Modal';
import { CardGridSkeleton, CardSkeleton } from '../components/ui/Skeleton';
import { PortfolioDocumentsCard } from '../features/portfolio/PortfolioDocumentsCard';
import {
  PortfolioProfileHeader,
  PortfolioProfileSkeleton,
} from '../features/portfolio/PortfolioProfileHeader';
import { PortfolioProjectCard } from '../features/portfolio/PortfolioProjectCard';
import { PortfolioStatsCard } from '../features/portfolio/PortfolioStatsCard';
import { SkillsSection } from '../features/portfolio/SkillsSection';
import { useAuth } from '../hooks/useAuth';
import { DEMO_AUTH_ENABLED } from '../config/security';
import { useRemoteList } from '../hooks/useRemoteList';
import { triggerSafeBlobDownload } from '../services/axiosClient';
import { portfolioApi } from '../services/portfolioApi';
import type { PortfolioProject, ProjectCategory } from '../types/project';
import type { StudentDocument } from '../types/student';

export function PortfolioPage() {
  const { student, updateLocalProfile, isProfileLoading } = useAuth();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects, projectsLoading] = useRemoteList(portfolioApi.listProjects);
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(searchParams.get('new') === '1');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioProject | null>(null);
  const [showSkills, setShowSkills] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ProjectCategory>('Web');
  const [newShortDesc, setNewShortDesc] = useState('');
  const [newTechs, setNewTechs] = useState('');

  if (!student) return null;

  const openProjectModal = (project?: PortfolioProject) => {
    setEditingId(project?.id ?? null);
    setNewTitle(project?.title ?? '');
    setNewCategory(project?.category ?? 'Web');
    setNewShortDesc(project?.shortDescription ?? '');
    setNewTechs(project?.technologies.join(', ') ?? '');
    setShowProjectModal(true);
  };

  const handleDeleteProject = async () => {
    if (!deleteTarget) return;
    const { id } = deleteTarget;
    setDeleting(true);
    try {
      await portfolioApi.deleteProject(id);
    } catch {
      if (!DEMO_AUTH_ENABLED) {
        setActionError('Le projet n’a pas pu être supprimé. Réessayez dans un instant.');
        setDeleteTarget(null);
        setDeleting(false);
        return;
      }
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setDeleteTarget(null);
    setDeleting(false);
  };

  const handleAddSkill = (skill: string) => {
    const updated = [...student.skills, skill];
    updateLocalProfile({ skills: updated });
    void portfolioApi.updateSkills(updated).catch(() => {});
  };

  const handleRemoveSkill = (skill: string) => {
    const updated = student.skills.filter((s) => s !== skill);
    updateLocalProfile({ skills: updated });
    void portfolioApi.updateSkills(updated).catch(() => {});
  };

  const handleUploadDocument = async (file: File, type: StudentDocument['type']) => {
    try {
      const uploaded = await portfolioApi.uploadDocument(file, type);
      updateLocalProfile({ documents: [uploaded, ...student.documents] });
    } catch {
      if (!DEMO_AUTH_ENABLED) {
        setActionError('Le document n’a pas pu être envoyé. Réessayez dans un instant.');
        return;
      }
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      const newDoc: StudentDocument = {
        id: `doc-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ''),
        type,
        fileName: file.name,
        sizeLabel: sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} Mo` : `${sizeKb} Ko`,
        uploadedAt: new Date().toISOString().slice(0, 10),
      };
      updateLocalProfile({
        documents: [newDoc, ...student.documents],
        hasCv: type === 'cv' ? true : student.hasCv,
      });
    }
  };

  const handleDownloadDocument = async (doc: StudentDocument) => {
    setDownloadingId(doc.id);
    try {
      const blob = await portfolioApi.downloadDocument(doc.id);
      triggerSafeBlobDownload(blob, doc.fileName);
    } catch {
      if (DEMO_AUTH_ENABLED) {
        const blob = new Blob([`Document StageConnect: ${doc.title} (${doc.fileName})`], {
          type: 'application/pdf',
        });
        triggerSafeBlobDownload(blob, doc.fileName);
      } else {
        setActionError('Le document n’a pas pu être téléchargé. Réessayez dans un instant.');
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSubmitProject = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newTitle.trim() || !newShortDesc.trim()) return;

    const payload = {
      title: newTitle.trim(),
      category: newCategory,
      shortDescription: newShortDesc.trim(),
      fullDescription: newShortDesc.trim(),
      technologies: newTechs
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };
    const existing = projects.find((p) => p.id === editingId);

    setSaving(true);
    let saved: PortfolioProject;
    try {
      saved = existing
        ? await portfolioApi.updateProject(existing.id, payload)
        : await portfolioApi.createProject(payload);
    } catch {
      if (!DEMO_AUTH_ENABLED) {
        setActionError('Le projet n’a pas pu être enregistré. Réessayez dans un instant.');
        setSaving(false);
        return;
      }
      saved = existing
        ? { ...existing, ...payload }
        : { ...payload, id: `prj-${Date.now()}`, createdAt: new Date().toISOString().slice(0, 10) };
    }

    setProjects((prev) =>
      existing ? prev.map((p) => (p.id === existing.id ? saved : p)) : [saved, ...prev],
    );
    setShowProjectModal(false);
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <ErrorBanner message={actionError} onClose={() => setActionError(null)} />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-neutral-900 dark:text-white">
            Mon portfolio
          </h1>
          <p className="mt-1 text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
            Présentez vos compétences, projets et réalisations.
          </p>
        </div>
        <ActionButton
          variant="primary"
          icon={<FiPlus className="h-4 w-4" />}
          className="w-full px-6! py-3! sm:w-auto"
          onClick={() => openProjectModal()}
        >
          Ajouter un projet
        </ActionButton>
      </header>

      {isProfileLoading ? (
        <PortfolioProfileSkeleton />
      ) : (
        <PortfolioProfileHeader
          student={student}
          onEditProfile={() => navigate('/settings')}
          onShowSkills={() => setShowSkills(true)}
        />
      )}

      <section className="rounded-xl border border-neutral-200/80 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-3 text-lg font-bold text-neutral-900 dark:text-white">
              <FaBriefcase className="h-5 w-5" />
              Mes projets
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              Découvrez quelques-uns de mes travaux et réalisations.
            </p>
          </div>
          <div className="flex gap-2">
            {(['grid', 'list'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                aria-pressed={view === mode}
                className={`cursor-pointer rounded-lg border px-4 py-2.5 text-xs font-semibold transition ${
                  view === mode
                    ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black'
                    : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900'
                }`}
              >
                {mode === 'grid' ? 'Grille' : 'Liste'}
              </button>
            ))}
          </div>
        </div>

        {projectsLoading ? (
          <CardGridSkeleton />
        ) : projects.length === 0 ? (
          <p className="rounded-lg border border-dashed border-neutral-200 py-10 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            Aucun projet pour le moment. Ajoutez votre premier projet.
          </p>
        ) : (
          <div
            className={`grid grid-cols-1 gap-4 ${view === 'grid' ? '@xl:grid-cols-2 @4xl:grid-cols-3' : ''}`}
          >
            {projects.map((project) => (
              <PortfolioProjectCard
                key={project.id}
                project={project}
                view={view}
                onView={setSelectedProject}
                onEdit={openProjectModal}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 @5xl:grid-cols-[minmax(0,1fr)_minmax(0,1.36fr)]">
        {isProfileLoading ? (
          <CardSkeleton lines={4} />
        ) : (
          <PortfolioDocumentsCard
            documents={student.documents}
            links={student.links}
            downloadingId={downloadingId}
            onUpload={handleUploadDocument}
            onDownload={handleDownloadDocument}
          />
        )}
        {isProfileLoading || projectsLoading ? (
          <CardSkeleton lines={4} />
        ) : (
          <PortfolioStatsCard
            stats={{
              projectsCount: projects.length,
              documentsCount: student.documents.length,
              skillsCount: student.skills.length,
              linksCount: student.links.length,
            }}
          />
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer ce projet ?"
        message={`Le projet "${deleteTarget?.title ?? ''}" sera retiré de votre portfolio.`}
        confirmLabel="Supprimer"
        danger
        loading={deleting}
        onConfirm={handleDeleteProject}
        onCancel={() => setDeleteTarget(null)}
      />

      {showSkills && (
        <Modal label="Mes compétences" onClose={() => setShowSkills(false)} size="sm:max-w-2xl">
          <div className="rounded-t-2xl bg-(--bg-page) p-3 sm:bg-transparent sm:p-0">
            <SkillsSection
              skills={student.skills}
              onAddSkill={handleAddSkill}
              onRemoveSkill={handleRemoveSkill}
            />
            <div className="mt-3 flex justify-end">
              <ActionButton variant="outline" onClick={() => setShowSkills(false)}>
                Fermer
              </ActionButton>
            </div>
          </div>
        </Modal>
      )}

      {selectedProject && (
        <Modal label={selectedProject.title} onClose={() => setSelectedProject(null)}>
          <div className="rounded-t-2xl sm:rounded-xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-950">
            <span className="inline-block rounded-md bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
              {selectedProject.category}
            </span>
            <h2 className="mt-2 text-xl font-bold text-neutral-900 dark:text-white">
              {selectedProject.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {selectedProject.fullDescription}
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {selectedProject.technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  {tech}
                </span>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <ActionButton variant="outline" onClick={() => setSelectedProject(null)}>
                Fermer
              </ActionButton>
            </div>
          </div>
        </Modal>
      )}

      {showProjectModal && (
        <Modal
          label={editingId ? 'Modifier le projet' : 'Nouveau projet'}
          onClose={() => setShowProjectModal(false)}
          size="sm:max-w-md"
        >
          <form
            onSubmit={handleSubmitProject}
            className="space-y-4 rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {editingId ? 'Modifier le projet' : 'Nouveau projet'}
            </h2>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Titre du projet
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex. : Plateforme de suivi de stage"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Catégorie
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ProjectCategory)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="Web">Web</option>
                <option value="Mobile">Mobile</option>
                <option value="Data">Data</option>
                <option value="Sécurité">Sécurité</option>
                <option value="Autre">Autre</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Description
              </label>
              <textarea
                rows={3}
                required
                maxLength={1000}
                value={newShortDesc}
                onChange={(e) => setNewShortDesc(e.target.value)}
                placeholder="Décrivez brièvement votre projet..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Technologies (séparées par des virgules)
              </label>
              <input
                type="text"
                value={newTechs}
                onChange={(e) => setNewTechs(e.target.value)}
                placeholder="React, TypeScript, Flask"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <ActionButton variant="outline" onClick={() => setShowProjectModal(false)}>
                Annuler
              </ActionButton>
              <ActionButton type="submit" variant="primary" loading={saving}>
                Enregistrer
              </ActionButton>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
