import { useState, type ReactNode } from 'react';
import { FiMoon, FiSun } from 'react-icons/fi';
import { MdSchool } from 'react-icons/md';
import heroSmall from '../../assets/etudiant-campus-960.webp';
import heroLarge from '../../assets/etudiant-campus.webp';
import { useTheme } from '../../hooks/useTheme';

// Décor commun à la connexion et à l'inscription.
// Sur ordinateur, toutes les cotes sont celles des maquettes (1672 × 941) :
// --u vaut un pixel de maquette, ajusté à la taille de l'écran.

type AuthVariant = 'login' | 'register';

const LAYOUT = {
  login: {
    logo: 'lg:top-[calc(60*var(--u))] lg:left-[calc(75*var(--u))]',
    switch: 'bg-black/60 lg:top-[calc(66*var(--u))] lg:right-[calc(70*var(--u))] lg:w-[calc(125*var(--u))]',
    active: 'bg-white/10 text-orange-500',
    inactive: 'text-white',
  },
  register: {
    logo: 'lg:top-[calc(27*var(--u))] lg:left-[calc(54*var(--u))]',
    switch: 'bg-white/95 lg:top-[calc(25*var(--u))] lg:right-[calc(49*var(--u))] lg:w-[calc(120*var(--u))]',
    active: 'text-orange-500',
    inactive: 'text-neutral-900',
  },
};

function ThemeSwitch({ variant }: { variant: AuthVariant }) {
  const { isDark, setTheme } = useTheme();
  const layout = LAYOUT[variant];
  const options = [
    { mode: 'light', label: 'Thème clair', icon: FiSun, active: !isDark },
    { mode: 'dark', label: 'Thème sombre', icon: FiMoon, active: isDark },
  ] as const;

  return (
    <div
      className={`flex rounded-full p-1 backdrop-blur-sm lg:absolute lg:z-10 lg:h-[calc(48*var(--u))] ${layout.switch}`}
    >
      {options.map(({ mode, label, icon: Icon, active }) => (
        <button
          key={mode}
          type="button"
          onClick={() => setTheme(mode)}
          aria-label={label}
          aria-pressed={active}
          className={`flex h-9 w-11 cursor-pointer items-center justify-center rounded-full lg:h-full lg:w-1/2 ${
            active ? layout.active : layout.inactive
          }`}
        >
          <Icon className="h-5 w-5 lg:h-[calc(28*var(--u))] lg:w-[calc(28*var(--u))]" />
        </button>
      ))}
    </div>
  );
}

export function AuthShell({ variant, children }: { variant: AuthVariant; children: ReactNode }) {
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-neutral-900 lg:block lg:h-dvh lg:min-h-[calc(941*var(--u))] lg:[--u:max(0.58px,min(0.0598vw,0.10627dvh))]">
      {/* Photo et habillage */}
      {!imageLoaded && <div className="absolute inset-0 -z-20 animate-pulse bg-neutral-800" />}
      {/* Écran plus large que la photo : elle reste entière et ce fond flou comble la droite */}
      <div
        aria-hidden="true"
        style={{ backgroundImage: `url(${heroSmall})` }}
        className="absolute -inset-8 -z-10 hidden bg-cover bg-center blur-2xl brightness-75 lg:[@media(min-aspect-ratio:9/5)]:block"
      />
      <img
        width={1672}
        height={941}
        src={heroLarge}
        srcSet={`${heroSmall} 960w, ${heroLarge} 1672w`}
        sizes="(max-width: 100px) 0px, 50vw"
        alt=""
        fetchPriority="high"
        decoding="async"
        onLoad={() => setImageLoaded(true)}
        className={`absolute inset-0 -z-10 h-full w-full object-cover object-[32%_top] brightness-90 saturate-[0.8] transition-opacity duration-300 lg:[@media(min-aspect-ratio:9/5)]:w-auto lg:[@media(min-aspect-ratio:9/5)]:max-w-none lg:[@media(min-aspect-ratio:9/5)]:mask-[linear-gradient(to_right,black_85%,transparent)] ${
          imageLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="absolute inset-0 -z-10 bg-black/60 lg:bg-transparent lg:bg-linear-to-r lg:from-neutral-950/90 lg:from-5% lg:via-neutral-950/65 lg:via-20% lg:to-transparent lg:to-45%" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden lg:block">
        {variant === 'login' && (
          <>
            <div className="absolute top-[calc(-203*var(--u))] left-[calc(375*var(--u))] h-[calc(990*var(--u))] w-[calc(990*var(--u))] rounded-full border-[calc(4*var(--u))] border-white/30 mask-[linear-gradient(to_bottom,black_30%,transparent_55%)]" />
            <div className="absolute top-[calc(170*var(--u))] left-[calc(-220*var(--u))] h-[calc(1100*var(--u))] w-[calc(1100*var(--u))] rounded-full border-2 border-white/15 mask-[linear-gradient(to_bottom,black_8%,transparent_30%)]" />
          </>
        )}
        <div className="absolute bottom-[calc(-209*var(--u))] left-[calc(-190*var(--u))] h-[calc(320*var(--u))] w-[calc(320*var(--u))] rounded-full bg-orange-500" />
      </div>

      <header className="flex items-center justify-between gap-4 px-4 py-5 sm:px-8 lg:contents">
        <p
          className={`flex items-center gap-2 text-xl font-extrabold text-white min-[360px]:text-2xl sm:gap-3 sm:text-4xl lg:absolute lg:h-[calc(78*var(--u))] lg:gap-[calc(21*var(--u))] lg:text-[calc(44*var(--u))] ${LAYOUT[variant].logo}`}
        >
          <MdSchool className="h-9 w-9 shrink-0 sm:h-16 sm:w-16 lg:h-[calc(78*var(--u))] lg:w-[calc(78*var(--u))]" />
          <span>
            Stage<span className="text-orange-500">Connect</span>
          </span>
        </p>
        <ThemeSwitch variant={variant} />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-8 sm:px-8 lg:contents">
        {children}
      </main>
    </div>
  );
}
