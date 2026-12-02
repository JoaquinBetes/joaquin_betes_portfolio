import { Localized } from './i18n';

/** A technology / tool. `icon` is a brand asset; `bi` is a Bootstrap-icon fallback. */
export interface Technology {
  name: string;
  label: string;
  icon?: string;
  bi?: string;
}


export interface ProjectLink {
  label: Localized;
  url: string;
  /** Bootstrap-icon class, e.g. `bi-github`. */
  icon?: string;
}

export type ProjectContext = 'work' | 'freelance' | 'academic' | 'personal';

export interface Project {
  id: string;
  title: Localized;
  role: Localized;
  summary: Localized;
  highlights: Localized<string[]>;
  /** Screenshot/cover image. When absent, the card cover shows the project's stack as cells. */
  image?: string;
  /** CSS object-position for the cover crop when the default (top center) hides the subject. */
  imageFocus?: string;
  technologies: Technology[];
  links?: ProjectLink[];
  context: ProjectContext;
  featured?: boolean;
}

export interface ExperienceItem {
  id: string;
  role: Localized;
  company: string;
  /** Light-ink company logo for the dark Experience field, at this display size. `alt` only when the name is not in the text. */
  logo?: { src: string; width: number; height: number; alt?: string };
  period: Localized;
  location?: Localized;
  summary: Localized;
  highlights: Localized<string[]>;
  technologies: Technology[];
}

export interface EducationItem {
  id: string;
  degree: Localized;
  institution: string;
  period?: Localized;
  status?: Localized;
  /** Drives the status marker: filled for in progress and finished, hollow for left unfinished. */
  statusKind?: 'current' | 'done' | 'partial';
  detail?: Localized;
}

export interface Course {
  id: string;
  title: Localized;
  issuer: string;
  /** Issue date as shown on the credential, e.g. "Ago 2026". */
  date: Localized;
  skills: string[];
  credentialUrl?: string;
}

export interface SkillGroup {
  title: Localized;
  technologies: Technology[];
}

export type TrackKind = 'study' | 'work' | 'award';

/** One row of the career heatmap: a track that was active from `start` to `end` (inclusive years). */
export interface TrajectoryTrack {
  id: string;
  label: Localized;
  place: string;
  start: number;
  end: number;
  kind: TrackKind;
  /** Still ongoing: the period reads "→ hoy" instead of a closing year. */
  current?: boolean;
  /** Short annotation drawn on a leader line next to the row's last cell. */
  note?: Localized;
}

