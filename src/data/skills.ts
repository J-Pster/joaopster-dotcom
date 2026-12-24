import type { Lang } from '../i18n/ui';
import rawData from './skills.json';

type Localized = Readonly<Record<Lang, string>>;

/** A tool or product name reads the same in every language; a concept is translated. */
export type Skill = string | Localized;

export interface SkillArea {
  readonly label: Localized;
  readonly skills: readonly Skill[];
}

export interface SkillGroup {
  readonly id: string;
  readonly shortTitle: Localized;
  readonly title: Localized;
  readonly summary: Localized;
  readonly areas: readonly SkillArea[];
}

export interface SkillGraphCluster {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly summary: string;
  readonly colorVar: string;
}

export interface SkillGraphExperience {
  readonly id: string;
  readonly anchor: string;
  readonly label: string;
}

export interface SkillGraphRepo {
  readonly id: string;
  readonly label: string;
  readonly url: string;
}

export interface SkillGraphNode {
  readonly id: string;
  readonly label: string;
  readonly cluster: string;
  readonly area: string;
  readonly core: 1 | 2 | 3;
  readonly searchText: string;
  readonly experiences: readonly string[];
  readonly repos: readonly string[];
}

export interface SkillGraphData {
  readonly clusters: readonly SkillGraphCluster[];
  readonly nodes: readonly SkillGraphNode[];
  readonly edges: readonly (readonly [string, string])[];
  readonly experiences: readonly SkillGraphExperience[];
  readonly repos: readonly SkillGraphRepo[];
}

interface RawSkillEntry {
  readonly en: string;
  readonly pt?: string;
  readonly es?: string;
  readonly core?: number;
  readonly experiences?: readonly string[];
  readonly repos?: readonly string[];
}

interface RawSkillArea {
  readonly label: Localized;
  readonly skills: readonly RawSkillEntry[];
}

interface RawSkillGroup {
  readonly id: string;
  readonly shortTitle: Localized;
  readonly title: Localized;
  readonly summary: Localized;
  readonly areas: readonly RawSkillArea[];
}

interface RawExperienceEntry {
  readonly id: string;
  readonly anchor: string;
  readonly label: Localized;
}

interface RawRepoEntry {
  readonly id: string;
  readonly label: string;
  readonly url: string;
}

interface RawSkillsFile {
  readonly groups: readonly RawSkillGroup[];
  readonly edges: readonly (readonly [string, string])[];
  readonly experiences: readonly RawExperienceEntry[];
  readonly repos: readonly RawRepoEntry[];
}

const dataset = rawData as unknown as RawSkillsFile;

function toSkill(entry: RawSkillEntry): Skill {
  if (!entry.pt && !entry.es) return entry.en;
  return {
    pt: entry.pt ?? entry.en,
    en: entry.en,
    es: entry.es ?? entry.en,
  };
}

function clampCore(value: number | undefined): 1 | 2 | 3 {
  if (value === 3) return 3;
  if (value === 2) return 2;
  return 1;
}

export function skillName(skill: Skill, lang: Lang): string {
  return typeof skill === 'string' ? skill : skill[lang];
}

/** Stable English slug used to deduplicate skills and connect cross-domain edges across locales. */
export function skillSlug(skill: Skill): string {
  return skillName(skill, 'en')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Structured skill groups loaded from src/data/skills.json. */
export const skillGroups: readonly SkillGroup[] = dataset.groups.map((group) => ({
  id: group.id,
  shortTitle: group.shortTitle,
  title: group.title,
  summary: group.summary,
  areas: group.areas.map((area) => ({
    label: area.label,
    skills: area.skills.map(toSkill),
  })),
}));

/** A skill listed under two groups (Cognito, AWS WAF, Tauri 2) counts once. */
export function countUniqueSkills(lang: Lang): number {
  return new Set(
    skillGroups.flatMap((group) => group.areas.flatMap((area) => area.skills.map((skill) => skillName(skill, lang)))),
  ).size;
}

/** Lookup of deduplicated skill count per experience anchor (e.g. "exp-admixt" -> { id: "admixt", count: 6 }). */
const experienceMetaByAnchor: ReadonlyMap<string, { readonly id: string; readonly count: number }> = (() => {
  const countsById = new Map<string, Set<string>>();
  for (const exp of dataset.experiences) {
    countsById.set(exp.id, new Set());
  }
  for (const group of dataset.groups) {
    for (const area of group.areas) {
      for (const rawSkill of area.skills) {
        const slug = skillSlug(toSkill(rawSkill));
        for (const expId of rawSkill.experiences ?? []) {
          countsById.get(expId)?.add(slug);
        }
      }
    }
  }
  const byAnchor = new Map<string, { readonly id: string; readonly count: number }>();
  for (const exp of dataset.experiences) {
    byAnchor.set(exp.anchor, { id: exp.id, count: countsById.get(exp.id)?.size ?? 0 });
  }
  return byAnchor;
})();

export function getExperienceSkillsMeta(anchor: string): { readonly id: string; readonly count: number } | undefined {
  return experienceMetaByAnchor.get(anchor);
}

/** Builds the deduplicated neural graph data (clusters, nodes, and zero-orphan edges) for a locale. */
export function buildSkillGraph(lang: Lang): SkillGraphData {
  const clusters: SkillGraphCluster[] = dataset.groups.map((group) => ({
    id: group.id,
    name: group.title[lang],
    shortName: group.shortTitle[lang],
    summary: group.summary[lang],
    colorVar: `--color-skill-${group.id}`,
  }));

  const experienceCatalog: SkillGraphExperience[] = dataset.experiences.map((exp) => ({
    id: exp.id,
    anchor: exp.anchor,
    label: exp.label[lang],
  }));
  const validExpIds = new Set(experienceCatalog.map((exp) => exp.id));
  const repoCatalog: SkillGraphRepo[] = dataset.repos.map((repo) => ({
    id: repo.id,
    label: repo.label,
    url: repo.url,
  }));
  const validRepoIds = new Set(repoCatalog.map((repo) => repo.id));

  const mergeUnique = (base: readonly string[], incoming: readonly string[] | undefined, valid: Set<string>): string[] => {
    const result = [...base];
    for (const item of incoming ?? []) {
      if (valid.has(item) && !result.includes(item)) result.push(item);
    }
    return result;
  };

  const nodeMap = new Map<string, SkillGraphNode>();
  const clusterHubs = new Map<string, string>();
  const areaNodeIds: { clusterId: string; ids: string[] }[] = [];

  for (const group of dataset.groups) {
    for (const area of group.areas) {
      const idsInArea: string[] = [];
      for (const rawSkill of area.skills) {
        const skill = toSkill(rawSkill);
        const id = skillSlug(skill);
        idsInArea.push(id);
        const existing = nodeMap.get(id);
        if (!existing) {
          const localized = skillName(skill, lang);
          const english = rawSkill.en;
          const core = clampCore(rawSkill.core);
          nodeMap.set(id, {
            id,
            label: localized,
            cluster: group.id,
            area: area.label[lang],
            core,
            searchText: `${localized} ${english} ${area.label[lang]} ${group.title[lang]} ${group.shortTitle[lang]}`.toLowerCase(),
            experiences: mergeUnique([], rawSkill.experiences, validExpIds),
            repos: mergeUnique([], rawSkill.repos, validRepoIds),
          });
          if (!clusterHubs.has(group.id) || core === 3) {
            const currentHubId = clusterHubs.get(group.id);
            const currentHub = currentHubId ? nodeMap.get(currentHubId) : undefined;
            if (!currentHub || core > currentHub.core) {
              clusterHubs.set(group.id, id);
            }
          }
        } else {
          nodeMap.set(id, {
            ...existing,
            experiences: mergeUnique(existing.experiences, rawSkill.experiences, validExpIds),
            repos: mergeUnique(existing.repos, rawSkill.repos, validRepoIds),
          });
        }
      }
      areaNodeIds.push({ clusterId: group.id, ids: idsInArea });
    }
  }

  const edgeSet = new Set<string>();
  const edges: [string, string][] = [];
  const addEdge = (a: string, b: string) => {
    if (a === b || !nodeMap.has(a) || !nodeMap.has(b)) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push([a, b]);
    }
  };

  for (const [a, b] of dataset.edges) {
    addEdge(a, b);
  }

  // Ensure every node connects to its area anchor and every area links into its cluster hub.
  for (const { clusterId, ids } of areaNodeIds) {
    const valid = ids.filter((id) => nodeMap.has(id));
    if (valid.length === 0) continue;
    const anchor = valid.reduce(
      (best, id) => ((nodeMap.get(id)?.core ?? 1) > (nodeMap.get(best)?.core ?? 1) ? id : best),
      valid[0],
    );
    const clusterHub = clusterHubs.get(clusterId);
    if (clusterHub) addEdge(clusterHub, anchor);
    for (const id of valid) {
      if (id !== anchor) addEdge(anchor, id);
    }
  }

  return {
    clusters,
    nodes: Array.from(nodeMap.values()),
    edges,
    experiences: experienceCatalog,
    repos: repoCatalog,
  };
}
