// Where the open-source repositories page lives in each language.
import type { Lang } from '../i18n/ui';

export const REPOS_PATHS: Readonly<Record<Lang, string>> = {
  pt: '/pt/repos/',
  en: '/repos/',
  es: '/es/repos/',
};

export const reposPath = (lang: Lang): string => REPOS_PATHS[lang];
