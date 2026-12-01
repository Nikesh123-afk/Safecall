import { hmacSha256, utf8 } from "./sha256";
import { dayNumber, normalizeSeed } from "./safeword";

/**
 * Today's 5 family questions, made by SafeCall. Every family phone works out the same 5
 * questions and answers from the family key and the date, with no internet and no server,
 * the same way it works out the family word. A new set arrives at 00:00 UTC, with the word.
 *
 *   mac = HMAC-SHA256(key = family key, message = "questions:" + day number)
 *
 * The message differs from the family word's, so knowing today's word tells nothing about
 * today's answers, and the other way round. Like the word, seeing past answers reveals nothing
 * about the key or tomorrow's set.
 *
 * Each question comes from a different topic (fruit, animal, ...), so the 5 never repeat a topic
 * on one day. Answers stay in English on every phone, like the family word, so a grandmother
 * reading Nepali and a grandson reading English see the same answer.
 *
 * The order of TOPICS and of every answer list is part of the rotation: every family phone must
 * ship the same lists in the same order. Never reorder or edit them in a release; add a topic
 * only at the end, and only together with a version bump that every phone gets at once.
 */
export const TOPICS = [
  {
    id: "fruit",
    answers: [
      "Mango",
      "Banana",
      "Apple",
      "Orange",
      "Papaya",
      "Guava",
      "Lychee",
      "Grapes",
      "Pineapple",
      "Watermelon",
      "Pear",
      "Plum",
      "Lemon",
      "Coconut",
      "Cherry",
      "Peach",
    ],
  },
  {
    id: "animal",
    answers: [
      "Yak",
      "Tiger",
      "Elephant",
      "Rhino",
      "Monkey",
      "Goat",
      "Horse",
      "Rabbit",
      "Peacock",
      "Deer",
      "Camel",
      "Panda",
      "Zebra",
      "Owl",
      "Frog",
      "Duck",
    ],
  },
  {
    id: "colour",
    answers: [
      "Red",
      "Blue",
      "Green",
      "Yellow",
      "Purple",
      "Pink",
      "Brown",
      "Black",
      "White",
      "Grey",
      "Gold",
      "Silver",
    ],
  },
  {
    id: "vegetable",
    answers: [
      "Potato",
      "Onion",
      "Carrot",
      "Tomato",
      "Pumpkin",
      "Cabbage",
      "Spinach",
      "Radish",
      "Cucumber",
      "Garlic",
      "Peas",
      "Corn",
      "Cauliflower",
      "Eggplant",
      "Ginger",
      "Mushroom",
    ],
  },
  {
    id: "ride",
    answers: [
      "Bicycle",
      "Tractor",
      "Boat",
      "Train",
      "Airplane",
      "Rickshaw",
      "Scooter",
      "Helicopter",
      "Truck",
      "Canoe",
      "Rocket",
      "Balloon",
    ],
  },
  {
    id: "thing",
    answers: [
      "Umbrella",
      "Lantern",
      "Kettle",
      "Drum",
      "Mirror",
      "Basket",
      "Ladder",
      "Candle",
      "Pillow",
      "Broom",
      "Bell",
      "Clock",
      "Kite",
      "Teapot",
      "Blanket",
      "Bucket",
    ],
  },
  {
    id: "flower",
    answers: [
      "Rose",
      "Lotus",
      "Marigold",
      "Sunflower",
      "Jasmine",
      "Tulip",
      "Lily",
      "Daisy",
      "Orchid",
      "Lavender",
      "Poppy",
      "Hibiscus",
    ],
  },
  {
    id: "place",
    answers: [
      "Mountain",
      "River",
      "Forest",
      "Lake",
      "Beach",
      "Desert",
      "Island",
      "Valley",
      "Waterfall",
      "Cave",
      "Garden",
      "Field",
      "Hill",
      "Glacier",
    ],
  },
] as const;

export type TopicId = (typeof TOPICS)[number]["id"];

export const DAILY_COUNT = 5;

export type DailyQuestion = {
  /** Stable for the day, e.g. "d20423-fruit", so the panic screen can key on it. */
  id: string;
  /** Picks the question text: translate `daily.q.<topic>`. */
  topic: TopicId;
  answer: string;
};

/** The 5 questions and answers for one family on one UTC day. Same on every family phone. */
export function dailyQuestionsFor(familySeed: string, day: number): DailyQuestion[] {
  const mac = hmacSha256(utf8(normalizeSeed(familySeed)), utf8(`questions:${day}`));
  const view = new DataView(mac.buffer, mac.byteOffset, mac.byteLength);
  // 16-bit numbers from the MAC: 7 to shuffle the 8 topics, then 5 to pick the answers.
  // With lists this short, the bias from "mod" is under 0.03%: no answer is easier to guess.
  let at = 0;
  const next = () => {
    const n = view.getUint16(at);
    at += 2;
    return n;
  };
  const order: number[] = TOPICS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = next() % (i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order.slice(0, DAILY_COUNT).map((ti) => {
    const topic = TOPICS[ti]!;
    return {
      id: `d${day}-${topic.id}`,
      topic: topic.id,
      answer: topic.answers[next() % topic.answers.length]!,
    };
  });
}

/** Today's 5 questions for a family. */
export function todaysQuestions(familySeed: string, now: number = Date.now()): DailyQuestion[] {
  return dailyQuestionsFor(familySeed, dayNumber(now));
}
