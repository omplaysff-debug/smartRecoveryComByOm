import { type IFoundItem, type ILostItem, type SmartMatchResult } from '../types.ts';

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'near',
  'from',
  'that',
  'this',
  'have',
  'was',
  'were',
  'are',
  'left',
  'lost',
  'found',
  'item',
  'campus',
  'hall',
  'room',
  'desk',
  'table',
  'inside',
  'outside',
  'around',
  'very',
  'some',
  'into',
  'onto',
]);

const RELATED_CATEGORIES: Record<string, string[]> = {
  Wallets: ['ID Cards', 'Accessories', 'Keys'],
  'ID Cards': ['Wallets', 'Accessories'],
  Keys: ['Wallets', 'Accessories'],
  Electronics: ['Accessories', 'Bags'],
  Accessories: ['Wallets', 'Electronics', 'Keys', 'Bags'],
  Bags: ['Accessories', 'Clothing'],
  Clothing: ['Bags', 'Accessories'],
  'Books and Notes': ['Bags', 'Other'],
  Other: [],
};

const CAMPUS_CLUSTERS: Record<string, string[]> = {
  'Main Library': ['Humanities Quad', 'Student Union Commons'],
  'Humanities Quad': ['Main Library', 'Student Union Commons'],
  'Science & Engineering Hall': ['Innovation Lab', 'Recreation Center'],
  'Innovation Lab': ['Science & Engineering Hall', 'North Dining Hall'],
  'Student Union Commons': ['Main Library', 'North Dining Hall', 'Humanities Quad', 'Campus Shuttle Stop'],
  'North Dining Hall': ['Student Union Commons', 'Innovation Lab', 'West Residence Hall'],
  'Recreation Center': ['Science & Engineering Hall', 'West Residence Hall'],
  'West Residence Hall': ['North Dining Hall', 'Recreation Center', 'Campus Shuttle Stop'],
  'Campus Shuttle Stop': ['Student Union Commons', 'West Residence Hall'],
};

const DISCLAIMER =
  'Automated similarity score computed from item name, category, description keywords, campus location proximity, and date window. This is a suggested lead, not a verified ownership match—campus staff verification is required before release.';

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function tokenSimilarity(tokensA: string[], tokensB: string[]): { ratio: number; shared: string[] } {
  if (tokensA.length === 0 || tokensB.length === 0) {
    return { ratio: 0, shared: [] };
  }
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  const shared: string[] = [];

  for (const word of setA) {
    if (setB.has(word)) {
      shared.push(word);
      continue;
    }
    for (const other of setB) {
      if (word.length >= 4 && other.length >= 4 && (word.includes(other) || other.includes(word))) {
        shared.push(word);
        break;
      }
    }
  }

  const unionSize = new Set([...setA, ...setB]).size;
  const jaccard = unionSize > 0 ? shared.length / unionSize : 0;
  const overlapCoeff = shared.length / Math.min(setA.size, setB.size);
  const ratio = Math.min(1, jaccard * 0.45 + overlapCoeff * 0.55);
  return { ratio, shared };
}

function scoreLocation(locA: string, locB: string): number {
  const a = locA.trim();
  const b = locB.trim();
  if (!a || !b) return 0;
  if (a.toLowerCase() === b.toLowerCase()) return 15;
  const neighbors = CAMPUS_CLUSTERS[a] || [];
  if (neighbors.some((n) => n.toLowerCase() === b.toLowerCase())) {
    return 9;
  }
  return 3;
}

function scoreDate(dateLostStr: string, dateFoundStr: string): number {
  const tLost = Date.parse(dateLostStr);
  const tFound = Date.parse(dateFoundStr);
  if (Number.isNaN(tLost) || Number.isNaN(tFound)) return 2;

  const diffDays = (tFound - tLost) / (1000 * 60 * 60 * 24);
  if (diffDays < -2) {
    return 0;
  }
  const absDays = Math.abs(diffDays);
  if (absDays <= 1.5) return 10;
  if (absDays <= 3.5) return 7;
  if (absDays <= 7.5) return 4;
  if (absDays <= 14) return 2;
  return 0;
}

export function computePairScore(
  lost: ILostItem,
  found: IFoundItem
): {
  confidenceScore: number;
  confidenceLabel: 'High Similarity' | 'Moderate Similarity' | 'Low Similarity';
  breakdown: {
    nameScore: number;
    categoryScore: number;
    keywordScore: number;
    locationScore: number;
    dateScore: number;
  };
  matchedKeywords: string[];
} {
  const nameTokensA = tokenize(lost.itemName);
  const nameTokensB = tokenize(found.itemName);
  const nameSim = tokenSimilarity(nameTokensA, nameTokensB);
  const nameScore = Math.round(nameSim.ratio * 35);

  let categoryScore = 0;
  if (lost.category === found.category) {
    categoryScore = 20;
  } else if ((RELATED_CATEGORIES[lost.category] || []).includes(found.category)) {
    categoryScore = 8;
  }

  const descTokensA = tokenize(`${lost.itemName} ${lost.description}`);
  const descTokensB = tokenize(`${found.itemName} ${found.description} ${found.additionalInfo || ''}`);
  const descSim = tokenSimilarity(descTokensA, descTokensB);
  const keywordScore = Math.round(descSim.ratio * 20);

  const locationScore = scoreLocation(lost.lastSeenLocation, found.foundLocation);
  const dateScore = scoreDate(lost.dateLost, found.dateFound);

  const confidenceScore = Math.min(
    100,
    Math.max(0, nameScore + categoryScore + keywordScore + locationScore + dateScore)
  );

  const confidenceLabel =
    confidenceScore >= 70
      ? 'High Similarity'
      : confidenceScore >= 45
        ? 'Moderate Similarity'
        : 'Low Similarity';

  const matchedKeywords = Array.from(new Set([...nameSim.shared, ...descSim.shared])).slice(0, 8);

  return {
    confidenceScore,
    confidenceLabel,
    breakdown: {
      nameScore,
      categoryScore,
      keywordScore,
      locationScore,
      dateScore,
    },
    matchedKeywords,
  };
}

export function findMatchesForLostItem(
  lostItem: ILostItem,
  foundItems: IFoundItem[],
  minScore = 25
): SmartMatchResult[] {
  const results: SmartMatchResult[] = [];

  for (const found of foundItems) {
    if (found.status === 'Rejected' || found.status === 'Recovered') continue;
    const scored = computePairScore(lostItem, found);
    if (scored.confidenceScore >= minScore) {
      results.push({
        candidateItem: found,
        candidateType: 'found',
        ...scored,
        disclaimer: DISCLAIMER,
      });
    }
  }

  return results.sort((a, b) => b.confidenceScore - a.confidenceScore);
}

export function findMatchesForFoundItem(
  foundItem: IFoundItem,
  lostItems: ILostItem[],
  minScore = 25
): SmartMatchResult[] {
  const results: SmartMatchResult[] = [];

  for (const lost of lostItems) {
    if (lost.status === 'Rejected' || lost.status === 'Recovered') continue;
    const scored = computePairScore(lost, foundItem);
    if (scored.confidenceScore >= minScore) {
      results.push({
        candidateItem: lost,
        candidateType: 'lost',
        ...scored,
        disclaimer: DISCLAIMER,
      });
    }
  }

  return results.sort((a, b) => b.confidenceScore - a.confidenceScore);
}
