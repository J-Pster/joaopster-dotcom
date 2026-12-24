// Where the dedicated interactive skills graph page lives in each language.
import type { Lang } from '../i18n/ui';

export const SKILLS_PATHS: Readonly<Record<Lang, string>> = {
  pt: '/pt/skills/',
  en: '/skills/',
  es: '/es/skills/',
};

export const skillsPath = (lang: Lang): string => SKILLS_PATHS[lang];
