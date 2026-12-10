import { useState, type FormEvent } from 'react';
import { FiPlus, FiX } from 'react-icons/fi';

interface SkillsSectionProps {
  skills: string[];
  onAddSkill: (skill: string) => void;
  onRemoveSkill: (skill: string) => void;
}

export function SkillsSection({ skills, onAddSkill, onRemoveSkill }: SkillsSectionProps) {
  const [newSkill, setNewSkill] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = newSkill.trim();
    if (!cleaned || skills.includes(cleaned)) return;
    onAddSkill(cleaned);
    setNewSkill('');
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Compétences techniques ({skills.length})
        </h3>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="Ajouter une compétence..."
            maxLength={40}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-black"
          >
            <FiPlus className="h-3.5 w-3.5" />
            <span>Ajouter</span>
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        {skills.map((skill) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <span>{skill}</span>
            <button
              type="button"
              onClick={() => onRemoveSkill(skill)}
              aria-label={`Supprimer ${skill}`}
              className="cursor-pointer text-slate-400 hover:text-rose-500"
            >
              <FiX className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
    </section>
  );
}
