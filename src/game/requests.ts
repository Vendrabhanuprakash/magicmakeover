import { CUSTOMERS, CUSTOMERS_BY_ID, TAG_META, TOWN_TEMPLATES } from './content';
import type {
  Customer,
  SaveState,
  StoryRequest,
  Tag,
  TownRequest,
  TownTemplate,
} from './types';

export function getNextCustomerChapter(customer: Customer, completedIds: string[]): StoryRequest | null {
  for (const req of customer.requests) {
    if (!completedIds.includes(req.id)) {
      return req;
    }
  }
  return null;
}

export function isStoryRequestUnlocked(customer: Customer, request: StoryRequest, completedIds: string[]): boolean {
  if (request.chapter === 1) return true;
  const prevChapter = customer.requests.find((r) => r.chapter === request.chapter - 1);
  return prevChapter ? completedIds.includes(prevChapter.id) : true;
}

export function areAllStoriesComplete(completedIds: string[]): boolean {
  return CUSTOMERS.every((c) => c.requests.every((r) => completedIds.includes(r.id)));
}

export function getStoryRequestById(requestId: string): { customer: Customer; request: StoryRequest } | null {
  for (const customer of CUSTOMERS) {
    const request = customer.requests.find((r) => r.id === requestId);
    if (request) return { customer, request };
  }
  return null;
}

/**
 * Deterministic Town Request generator.
 * Cycles customer and template by monotonic sequence, guaranteeing no identical adjacent template.
 */
export function buildTownRequest(sequence: number): TownRequest {
  const safeSeq = Math.max(1, Math.floor(sequence));
  const customer = CUSTOMERS[(safeSeq - 1) % CUSTOMERS.length];
  // 6 templates, 3 customers: template index advances by 1 each sequence so adjacent templates never repeat.
  const templateIndex = (safeSeq - 1) % TOWN_TEMPLATES.length;
  const template = TOWN_TEMPLATES[templateIndex];
  return {
    id: `town-${safeSeq}`,
    customerId: customer.id,
    line: template.line,
    requiredTags: [...template.requiredTags],
    baseCoins: 50,
  };
}

/**
 * Returns a deterministic "Today's theme" free-style suggestion based on local date.
 * Never grants coins or gates content; all 6 themes remain accessible anytime.
 */
export function getDailyThemeSuggestion(date: Date = new Date()): TownTemplate {
  const daySeed = date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
  const idx = Math.abs(daySeed) % TOWN_TEMPLATES.length;
  return TOWN_TEMPLATES[idx];
}

export function getNextRecommendedCustomer(state: SaveState): {
  customer: Customer;
  kind: 'story' | 'town';
  storyRequest?: StoryRequest;
  townRequest?: TownRequest;
} {
  // Prefer the first customer with an unfinished story chapter
  for (const customer of CUSTOMERS) {
    const nextReq = getNextCustomerChapter(customer, state.completedRequestIds);
    if (nextReq) {
      return { customer, kind: 'story', storyRequest: nextReq };
    }
  }
  // All 9 stories complete -> return current or next deterministic Town Request
  const townReq = state.town.current ?? buildTownRequest(state.town.nextSequence);
  const customer = CUSTOMERS_BY_ID[townReq.customerId] ?? CUSTOMERS[0];
  return { customer, kind: 'town', townRequest: townReq };
}

export function buildCustomerFeedback(
  customerId: string,
  requestId: string,
  matchedTags: Tag[],
): string {
  if (matchedTags.length === 0) {
    if (customerId === 'mira') {
      return 'What a creative look! The lantern garden welcomes every style. Thank you for helping.';
    }
    if (customerId === 'pip') {
      return 'What a creative look! Ready to chart the evening sky. Thank you for helping.';
    }
    return 'What a creative look! The puppet stage feels bright already. Thank you for helping.';
  }

  const tagWords = matchedTags.map((t) => TAG_META[t].label.toLowerCase());
  const summary =
    tagWords.length === 1
      ? tagWords[0]
      : tagWords.length === 2
        ? `${tagWords[0]} and ${tagWords[1]}`
        : `${tagWords[0]}, ${tagWords[1]} and ${tagWords[2]}`;

  switch (requestId) {
    case 'mira-1':
      return `I love the ${summary} feeling — perfect for strolling under the garden lanterns!`;
    case 'mira-2':
      return `Those ${summary} touches fit right in beside the blooming flower stalls.`;
    case 'mira-3':
      return `Look at that ${summary} sparkle! The lantern garden celebration feels magical tonight.`;
    case 'pip-1':
      return `The ${summary} details shimmer just like the moon path on my star chart!`;
    case 'pip-2':
      return `So ${summary} and snug for setting up my brass telescope on the hill.`;
    case 'pip-3':
      return `What a ${summary} triumph! Everyone at the sky festival is going to spot those patterns.`;
    case 'nia-1':
      return `These ${summary} accents match my flower marionette on stage!`;
    case 'nia-2':
      return `The ${summary} look keeps me comfy while painting backdrops backstage.`;
    case 'nia-3':
      return `Bravo! That ${summary} ensemble is ready for our grand puppet finale!`;
    default: {
      if (customerId === 'mira') {
        return `Wonderful ${summary} styling — the garden paths look even brighter today!`;
      }
      if (customerId === 'pip') {
        return `Splendid ${summary} choices — they shine like a fresh constellation on my map!`;
      }
      return `Delightful ${summary} details — just right beside my favorite theater props!`;
    }
  }
}
