import { FaUser } from 'react-icons/fa6';
import { FiBell, FiDownload, FiInfo, FiShield } from 'react-icons/fi';
import { LuPalette } from 'react-icons/lu';

export type SettingsSection =
  | 'account'
  | 'security'
  | 'notifications'
  | 'appearance'
  | 'downloads'
  | 'about';

interface SettingsSidebarProps {
  activeSection: SettingsSection;
  onChange: (section: SettingsSection) => void;
}

const ITEMS: { id: SettingsSection; label: string; icon: typeof FiBell }[] = [
  { id: 'account', label: 'Mon compte', icon: FaUser },
  { id: 'security', label: 'Sécurité', icon: FiShield },
  { id: 'notifications', label: 'Notifications', icon: FiBell },
  { id: 'appearance', label: 'Apparence', icon: LuPalette },
  { id: 'downloads', label: 'Téléchargements', icon: FiDownload },
  { id: 'about', label: 'À propos', icon: FiInfo },
];

export function SettingsSidebar({ activeSection, onChange }: SettingsSidebarProps) {
  return (
    <nav aria-label="Sections des paramètres" className="flex min-w-0 gap-2 overflow-x-auto [scrollbar-width:none] @4xl:flex-col">
      {ITEMS.map((item) => {
        const active = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            aria-current={active ? 'page' : undefined}
            className={`flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg border-b-[3px] px-4 py-3 whitespace-nowrap @4xl:w-full @4xl:gap-4 @4xl:border-b-0 @4xl:border-l-[3px] @4xl:py-3.5 text-sm transition ${
              active
                ? 'border-orange-500 bg-orange-50 font-bold text-neutral-900 dark:bg-orange-950/40 dark:text-white'
                : 'border-transparent bg-white font-medium text-neutral-700 hover:bg-neutral-50 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-900'
            }`}
          >
            <item.icon className={`h-5 w-5 ${active ? 'text-orange-600' : ''}`} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
