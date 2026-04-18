import type { PractitionerRow, ProductRow } from "@/lib/types";

type HerbalSuggestion = {
  id: string;
  name: string;
  priceCents: number;
  category: string;
  tcmProperties: string[];
  summary: string;
};

type PractitionerSuggestion = {
  id: string;
  fullName: string;
  specialty: string;
  specialties: string[];
  calendlyEventTypeUrl: string | null;
  bio: string | null;
};

function normalize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s,.;:!?()]+/)
    .filter(Boolean);
}

function matchesAny(words: string[], candidates: string[]): boolean {
  return candidates.some((candidate) => words.includes(candidate.toLowerCase()));
}

export function buildConsultantResponse(
  symptoms: string,
  products: ProductRow[],
  practitioners: PractitionerRow[],
) {
  const symptomWords = normalize(symptoms);

  const productMatches: HerbalSuggestion[] = products
    .filter((product) => {
      const haystack = normalize(
        `${product.name} ${product.description} ${product.category} ${product.tcm_properties.join(" ")}`,
      );
      return haystack.some((token) => symptomWords.includes(token));
    })
    .slice(0, 5)
    .map((product) => ({
      id: product.id,
      name: product.name,
      priceCents: product.price_cents,
      category: product.category,
      tcmProperties: product.tcm_properties,
      summary: product.description,
    }));

  const practitionerMatches: PractitionerSuggestion[] = practitioners
    .filter((practitioner) => {
      const specialties = practitioner.specialty
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean);
      return matchesAny(symptomWords, [...specialties, ...(practitioner.languages ?? [])]);
    })
    .slice(0, 4)
    .map((practitioner) => ({
      id: practitioner.id,
      fullName: practitioner.name,
      specialty: practitioner.specialty,
      specialties: practitioner.specialty
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
      calendlyEventTypeUrl: practitioner.calendly_event_type_uri,
      bio: practitioner.bio,
    }));

  const guidanceSections: string[] = [
    "This educational TCM guidance is informational and not a diagnosis.",
  ];

  if (productMatches.length > 0) {
    guidanceSections.push(
      `Based on your symptoms, supportive herb options from our catalog include: ${productMatches
        .map((product) => `${product.name} (${product.tcmProperties.join(", ") || "balanced profile"})`)
        .join(", ")}.`,
    );
  } else {
    guidanceSections.push(
      "I do not have a strong herbal match yet. Please refine your symptoms with onset, intensity, and body systems involved.",
    );
  }

  if (practitionerMatches.length > 0) {
    guidanceSections.push(
      `You may benefit from a practitioner consult with: ${practitionerMatches
        .map((practitioner) => practitioner.fullName)
        .join(", ")}.`,
    );
  } else {
    guidanceSections.push(
      "No direct specialist match was found from current data. Try including keywords like digestion, pain, stress, sleep, respiratory, or fertility.",
    );
  }

  return {
    answer: guidanceSections.join(" "),
    productRecommendations: productMatches,
    practitionerRecommendations: practitionerMatches,
  };
}

export async function runAiConsultation(
  question: string,
  products: ProductRow[],
  practitioners: PractitionerRow[],
) {
  return buildConsultantResponse(question, products, practitioners);
}
