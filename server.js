import http from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT || 3000);
const WIKI_API = "https://en.wikipedia.org/w/api.php";

const MONTHS = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12
};

const EVENT_VERBS = [
  "began", "ended", "founded", "formed", "launched", "declared", "invaded", "captured",
  "defeated", "signed", "passed", "assassinated", "elected", "published", "opened",
  "closed", "collapsed", "surrendered", "attacked", "discovered", "established",
  "created", "destroyed", "announced", "started", "completed", "won", "lost",
  "became", "died", "born", "reigned", "conquered", "revolted", "proclaimed"
];

const OFFLINE_TIMELINES = {
  "french revolution": {
    sourceTitle: "French Revolution",
    sourceUrl: "https://en.wikipedia.org/wiki/French_Revolution",
    events: [
      ["May 5, 1789", 1789.43, "Estates-General Meets", "The Estates-General convened at Versailles, exposing deep conflict over taxation, representation, and political authority."],
      ["June 17, 1789", 1789.46, "National Assembly Forms", "The Third Estate declared itself the National Assembly, challenging the old system of estates."],
      ["July 14, 1789", 1789.54, "Storming of the Bastille", "Parisian crowds stormed the Bastille, turning political crisis into open revolution."],
      ["August 26, 1789", 1789.65, "Declaration of Rights Issued", "The Declaration of the Rights of Man and of the Citizen announced principles of liberty, equality, and popular sovereignty."],
      ["January 21, 1793", 1793.06, "Louis XVI Executed", "King Louis XVI was executed, marking the destruction of the monarchy and radicalizing the revolution."],
      ["1794", 1794, "Reign of Terror Ends", "Robespierre fell in the Thermidorian Reaction, ending the most intense phase of revolutionary political violence."],
      ["1799", 1799, "Napoleon Takes Power", "Napoleon Bonaparte seized power in the coup of 18 Brumaire, effectively ending the revolutionary government." ]
    ]
  },
  "world war ii": {
    sourceTitle: "World War II",
    sourceUrl: "https://en.wikipedia.org/wiki/World_War_II",
    events: [
      ["September 1, 1939", 1939.67, "Germany Invades Poland", "Germany invaded Poland, causing Britain and France to declare war and beginning World War II in Europe."],
      ["June 22, 1941", 1941.48, "Operation Barbarossa Begins", "Germany invaded the Soviet Union, opening the massive Eastern Front."],
      ["December 7, 1941", 1941.93, "Pearl Harbor Attacked", "Japan attacked Pearl Harbor, bringing the United States directly into the war."],
      ["June 6, 1944", 1944.43, "D-Day Landings Begin", "Allied forces landed in Normandy, opening a western front against Nazi Germany."],
      ["May 8, 1945", 1945.35, "Germany Surrenders", "Victory in Europe Day marked Germany’s surrender to the Allies."],
      ["August 15, 1945", 1945.62, "Japan Announces Surrender", "Japan announced surrender after atomic bombings and Soviet entry into the war."],
      ["September 2, 1945", 1945.67, "War Officially Ends", "Japan signed the formal surrender documents aboard USS Missouri, ending World War II." ]
    ]
  },
  "apollo program": {
    sourceTitle: "Apollo program",
    sourceUrl: "https://en.wikipedia.org/wiki/Apollo_program",
    events: [
      ["1961", 1961, "Apollo Program Begins", "The United States committed to landing humans on the Moon during the space race."],
      ["January 27, 1967", 1967.07, "Apollo 1 Fire", "A cabin fire during a ground test killed three astronauts and forced major safety redesigns."],
      ["December 1968", 1968.97, "Apollo 8 Orbits Moon", "Apollo 8 became the first crewed mission to orbit the Moon."],
      ["July 20, 1969", 1969.55, "Apollo 11 Lands", "Neil Armstrong and Buzz Aldrin landed on the Moon while Michael Collins orbited above."],
      ["April 1970", 1970.30, "Apollo 13 Crisis", "Apollo 13 suffered an oxygen tank explosion and returned safely after emergency procedures."],
      ["December 1972", 1972.97, "Apollo 17 Ends Lunar Missions", "Apollo 17 became the final crewed Moon landing of the program." ]
    ]
  },
  "cold war": {
    sourceTitle: "Cold War",
    sourceUrl: "https://en.wikipedia.org/wiki/Cold_War",
    events: [
      ["1947", 1947, "Truman Doctrine Announced", "The United States announced a policy of containment against Soviet expansion."],
      ["1948", 1948, "Berlin Blockade Begins", "The Soviet Union blocked land access to West Berlin, prompting the Berlin Airlift."],
      ["1949", 1949, "NATO Forms", "Western nations formed NATO as a collective defense alliance."],
      ["1962", 1962, "Cuban Missile Crisis", "The United States and Soviet Union came close to nuclear war over missiles in Cuba."],
      ["1989", 1989, "Berlin Wall Falls", "The fall of the Berlin Wall symbolized the collapse of communist control in Eastern Europe."],
      ["1991", 1991, "Soviet Union Dissolves", "The dissolution of the Soviet Union ended the Cold War order." ]
    ]
  },
  "mughal empire": {
    sourceTitle: "Mughal Empire",
    sourceUrl: "https://en.wikipedia.org/wiki/Mughal_Empire",
    events: [
      ["1526", 1526, "Babur Wins Panipat", "Babur defeated Ibrahim Lodi at the First Battle of Panipat and founded Mughal power in India."],
      ["1556", 1556, "Akbar Takes Power", "Akbar became emperor and later expanded and consolidated the Mughal state."],
      ["1605", 1605, "Jahangir Succeeds Akbar", "Jahangir inherited a powerful empire after Akbar’s death."],
      ["1628", 1628, "Shah Jahan Becomes Emperor", "Shah Jahan’s reign became associated with major architecture, including the Taj Mahal."],
      ["1658", 1658, "Aurangzeb Takes Throne", "Aurangzeb seized power after a war of succession and expanded the empire further."],
      ["1857", 1857, "Mughal Rule Ends", "After the Indian Rebellion of 1857, the British deposed Bahadur Shah II and ended the Mughal dynasty." ]
    ]
  },
  "battle of stalingrad": {
    sourceTitle: "Battle of Stalingrad",
    sourceUrl: "https://en.wikipedia.org/wiki/Battle_of_Stalingrad",
    events: [
      ["August 23, 1942", 1942.65, "German Assault Intensifies", "German forces reached Stalingrad and launched heavy bombing and ground attacks."],
      ["September 1942", 1942.75, "Urban Fighting Begins", "The battle became a brutal street-by-street struggle inside the city."],
      ["November 19, 1942", 1942.89, "Operation Uranus Begins", "The Soviet counteroffensive attacked weaker Axis forces on the flanks."],
      ["November 23, 1942", 1942.90, "Sixth Army Encircled", "Soviet forces completed the encirclement of German forces in and around Stalingrad."],
      ["January 1943", 1943.04, "Soviets Reduce Pocket", "Soviet forces split and compressed the trapped German army."],
      ["February 2, 1943", 1943.09, "German Forces Surrender", "The remaining Axis troops surrendered, giving the Soviet Union a major strategic victory." ]
    ]
  }
};


const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "of", "to", "in", "on", "for", "from",
  "by", "with", "as", "at", "is", "was", "were", "be", "been", "being"
]);

function sendJson(res, status, body) {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(payload)
  });
  res.end(payload);
}

function sendText(res, status, text, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type });
  res.end(text);
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (raw.length > 20000) throw new Error("Request body is too large.");
  return raw ? JSON.parse(raw) : {};
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeTopic(value) {
  const topic = String(value || "")
    .replace(/\s+/g, " ")
    .trim();

  if (!topic) throw new Error("Enter a historical topic.");
  if (topic.length < 2) throw new Error("Topic is too short.");
  if (topic.length > 120) throw new Error("Topic is too long.");
  return topic;
}

function wikiUrl(params) {
  const url = new URL(WIKI_API);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  url.searchParams.set("format", "json");
  url.searchParams.set("formatversion", "2");
  url.searchParams.set("origin", "*");
  return url;
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "Accept": "application/json",
        "User-Agent": "HistoricalTimelineBuilder/1.0 (educational local app; no-key public research tool)"
      }
    });

    if (!res.ok) {
      throw new Error(`Wikipedia returned HTTP ${res.status}.`);
    }

    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function searchWikipedia(query, limit = 5) {
  const url = wikiUrl({
    action: "query",
    list: "search",
    srsearch: query,
    srlimit: limit,
    srnamespace: 0,
    utf8: 1
  });

  const data = await fetchJson(url);
  return data?.query?.search || [];
}

async function fetchPage(title) {
  const url = wikiUrl({
    action: "query",
    prop: "extracts|info",
    titles: title,
    redirects: 1,
    explaintext: 1,
    exsectionformat: "plain",
    inprop: "url"
  });

  const data = await fetchJson(url);
  const page = data?.query?.pages?.[0];

  if (!page || page.missing) return null;

  return {
    title: page.title,
    url: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replaceAll(" ", "_"))}`,
    extract: page.extract || "",
    pageid: page.pageid
  };
}

function titleScore(title, topic) {
  const lower = title.toLowerCase();
  const t = topic.toLowerCase();
  let score = 0;

  if (lower === t) score += 60;
  if (lower.includes(t)) score += 30;
  if (lower.includes("timeline")) score += 45;
  if (lower.includes("chronology")) score += 35;
  if (lower.startsWith("list of")) score += 18;
  if (lower.includes("history of")) score += 22;
  if (lower.includes("battle") || lower.includes("war") || lower.includes("revolution")) score += 10;
  return score;
}

async function gatherPages(topic) {
  const queries = [
    `intitle:"Timeline of" ${topic}`,
    `${topic} timeline`,
    `${topic} chronology`,
    `history of ${topic}`,
    topic
  ];

  const found = new Map();

  for (const query of queries) {
    const results = await searchWikipedia(query, 5);
    for (const result of results) {
      if (!result?.title) continue;
      const current = found.get(result.title) || { title: result.title, score: 0 };
      current.score += titleScore(result.title, topic) + Math.max(0, 20 - found.size);
      found.set(result.title, current);
    }
  }

  const selectedTitles = [...found.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((item) => item.title);

  const pages = [];
  for (const title of selectedTitles) {
    try {
      const page = await fetchPage(title);
      if (page && page.extract && page.extract.length > 300) pages.push(page);
    } catch {
      // Keep going. One bad page should not break the whole app.
    }
  }

  return pages;
}

function cleanText(text) {
  return String(text || "")
    .replace(/\[[0-9a-zA-Z\s,.-]+\]/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

function cleanLine(line) {
  return cleanText(
    line
      .replace(/^[•*\-\u2013\u2014]+\s*/, "")
      .replace(/^\d+\.\s*/, "")
      .replace(/^==+\s*|\s*==+$/g, "")
  );
}

function titleCaseSmall(text) {
  return text
    .split(" ")
    .filter(Boolean)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && STOPWORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function monthNumber(name) {
  return MONTHS[String(name || "").toLowerCase()] || 0;
}

function sortNumber(year, month = 0, day = 0) {
  const abs = Math.abs(year);
  const signedBase = year < 0 ? -abs : abs;
  if (year < 0) return signedBase - (month / 12) - (day / 366);
  return signedBase + (month / 12) + (day / 366);
}

function detectDate(text) {
  const s = text.trim();

  let m = s.match(/^([A-Z][a-z]+)\s+(\d{1,2}),?\s+(-?\d{1,4})\s*(BCE|BC|CE|AD)?\b/);
  if (m && monthNumber(m[1])) {
    let year = Number(m[3]);
    const era = (m[4] || "").toUpperCase();
    if (era === "BCE" || era === "BC") year = -Math.abs(year);
    return {
      label: `${m[1]} ${Number(m[2])}, ${Math.abs(year)}${year < 0 ? " BCE" : era === "CE" || era === "AD" ? ` ${era}` : ""}`,
      year,
      month: monthNumber(m[1]),
      day: Number(m[2]),
      precision: "day",
      sort: sortNumber(year, monthNumber(m[1]), Number(m[2])),
      prefixLength: m[0].length
    };
  }

  m = s.match(/^(\d{1,2})\s+([A-Z][a-z]+)\s+(-?\d{1,4})\s*(BCE|BC|CE|AD)?\b/);
  if (m && monthNumber(m[2])) {
    let year = Number(m[3]);
    const era = (m[4] || "").toUpperCase();
    if (era === "BCE" || era === "BC") year = -Math.abs(year);
    return {
      label: `${Number(m[1])} ${m[2]} ${Math.abs(year)}${year < 0 ? " BCE" : era === "CE" || era === "AD" ? ` ${era}` : ""}`,
      year,
      month: monthNumber(m[2]),
      day: Number(m[1]),
      precision: "day",
      sort: sortNumber(year, monthNumber(m[2]), Number(m[1])),
      prefixLength: m[0].length
    };
  }

  m = s.match(/^([A-Z][a-z]+)\s+(-?\d{1,4})\s*(BCE|BC|CE|AD)?\b/);
  if (m && monthNumber(m[1])) {
    let year = Number(m[2]);
    const era = (m[3] || "").toUpperCase();
    if (era === "BCE" || era === "BC") year = -Math.abs(year);
    return {
      label: `${m[1]} ${Math.abs(year)}${year < 0 ? " BCE" : era === "CE" || era === "AD" ? ` ${era}` : ""}`,
      year,
      month: monthNumber(m[1]),
      day: 0,
      precision: "month",
      sort: sortNumber(year, monthNumber(m[1]), 0),
      prefixLength: m[0].length
    };
  }

  m = s.match(/^(-?\d{1,4})\s*(BCE|BC|CE|AD)\b/);
  if (m) {
    let year = Number(m[1]);
    const era = m[2].toUpperCase();
    if (era === "BCE" || era === "BC") year = -Math.abs(year);
    return {
      label: `${Math.abs(year)} ${year < 0 ? "BCE" : era}`,
      year,
      month: 0,
      day: 0,
      precision: "year",
      sort: sortNumber(year),
      prefixLength: m[0].length
    };
  }

  m = s.match(/^(\d{3,4})(?:\s*[–—-]\s*(\d{2,4}))?\b/);
  if (m) {
    const year = Number(m[1]);
    const end = m[2] ? Number(m[2].length === 2 ? `${String(year).slice(0, 2)}${m[2]}` : m[2]) : null;
    return {
      label: end ? `${year}–${end}` : String(year),
      year,
      endYear: end,
      month: 0,
      day: 0,
      precision: end ? "range" : "year",
      sort: sortNumber(year),
      prefixLength: m[0].length
    };
  }

  m = s.match(/\b([A-Z][a-z]+)\s+(\d{1,2}),?\s+(\d{3,4})\b/);
  if (m && monthNumber(m[1])) {
    const year = Number(m[3]);
    return {
      label: `${m[1]} ${Number(m[2])}, ${year}`,
      year,
      month: monthNumber(m[1]),
      day: Number(m[2]),
      precision: "day",
      sort: sortNumber(year, monthNumber(m[1]), Number(m[2])),
      prefixLength: 0
    };
  }

  m = s.match(/\b(\d{1,2})\s+([A-Z][a-z]+)\s+(\d{3,4})\b/);
  if (m && monthNumber(m[2])) {
    const year = Number(m[3]);
    return {
      label: `${Number(m[1])} ${m[2]} ${year}`,
      year,
      month: monthNumber(m[2]),
      day: Number(m[1]),
      precision: "day",
      sort: sortNumber(year, monthNumber(m[2]), Number(m[1])),
      prefixLength: 0
    };
  }

  m = s.match(/\b(\d{1,4})\s*(BCE|BC)\b/);
  if (m) {
    const year = -Math.abs(Number(m[1]));
    return {
      label: `${Math.abs(year)} BCE`,
      year,
      month: 0,
      day: 0,
      precision: "year",
      sort: sortNumber(year),
      prefixLength: 0
    };
  }

  m = s.match(/\b(1[0-9]{3}|20[0-4][0-9])\b/);
  if (m) {
    const year = Number(m[1]);
    return {
      label: String(year),
      year,
      month: 0,
      day: 0,
      precision: "year",
      sort: sortNumber(year),
      prefixLength: 0
    };
  }

  return null;
}

function splitIntoUnits(extract) {
  const units = [];
  const lines = extract
    .split(/\n+/)
    .map(cleanLine)
    .filter((line) => line.length >= 35 && line.length <= 520);

  units.push(...lines);

  const paragraphs = extract
    .split(/\n{2,}/)
    .map(cleanText)
    .filter((p) => p.length > 100 && p.length < 2500);

  for (const paragraph of paragraphs) {
    const sentences = paragraph
      .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
      .map(cleanText)
      .filter((sentence) => sentence.length >= 60 && sentence.length <= 420);
    units.push(...sentences);
  }

  return [...new Set(units)];
}

function makeTitle(unit, date) {
  let body = unit;
  if (date.prefixLength > 0) body = body.slice(date.prefixLength).trim();

  body = body
    .replace(/^[\s:;,\-\u2013\u2014]+/, "")
    .replace(/^in\s+\d{3,4},?\s*/i, "")
    .replace(/^on\s+[A-Z][a-z]+\s+\d{1,2},?\s+\d{3,4},?\s*/i, "")
    .replace(/^on\s+\d{1,2}\s+[A-Z][a-z]+\s+\d{3,4},?\s*/i, "");

  const split = body.split(/[\.;:]\s+/)[0] || body;
  const words = split.replace(/[()]/g, "").split(/\s+/).filter(Boolean);

  const short = words.slice(0, 12).join(" ");
  return titleCaseSmall(short.replace(/[,.;:!?]+$/g, "")) || `Event in ${date.label}`;
}

function eventScore(unit, date, page) {
  let score = 45;
  const lower = unit.toLowerCase();

  if (date.prefixLength > 0) score += 20;
  if (page.title.toLowerCase().includes("timeline")) score += 18;
  if (page.title.toLowerCase().includes("history")) score += 8;
  if (EVENT_VERBS.some((verb) => lower.includes(` ${verb} `))) score += 12;
  if (/[-–—:]\s+/.test(unit.slice(0, 80))) score += 8;
  if (unit.length < 70) score -= 5;
  if (unit.length > 360) score -= 6;
  if (/isbn|doi|retrieved|archived|references|external links/i.test(unit)) score -= 35;
  if (/may refer to|disambiguation/i.test(unit)) score -= 25;
  return clamp(score, 5, 98);
}

function fingerprint(text) {
  return text
    .toLowerCase()
    .replace(/\b(1[0-9]{3}|20[0-4][0-9]|\d{1,4}\s*(bce|bc|ce|ad))\b/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function extractEvents(pages, limit) {
  const events = [];
  const seen = new Set();

  for (const page of pages) {
    const units = splitIntoUnits(page.extract);

    for (const unit of units) {
      const date = detectDate(unit);
      if (!date) continue;

      const desc = cleanText(unit);
      if (desc.length < 40) continue;

      const key = fingerprint(desc);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const score = eventScore(desc, date, page);
      if (score < 38) continue;

      events.push({
        id: `evt_${String(events.length + 1).padStart(3, "0")}`,
        date: date.label,
        sortDate: Number(date.sort.toFixed(6)),
        precision: date.precision,
        title: makeTitle(desc, date),
        description: desc,
        source: {
          title: page.title,
          url: page.url
        },
        confidence: Number((score / 100).toFixed(2))
      });
    }
  }

  const sorted = events
    .sort((a, b) => a.sortDate - b.sortDate || b.confidence - a.confidence);

  const finalEvents = [];
  const titleSeen = new Set();

  for (const event of sorted) {
    const k = fingerprint(event.title);
    if (titleSeen.has(k)) continue;
    titleSeen.add(k);
    finalEvents.push(event);
    if (finalEvents.length >= limit) break;
  }

  return finalEvents.map((event, index) => ({
    ...event,
    id: `evt_${String(index + 1).padStart(3, "0")}`
  }));
}

function fallbackEvents(topic, pages, limit) {
  const candidates = pages.flatMap((page) =>
    splitIntoUnits(page.extract)
      .filter((unit) => /\b(1[0-9]{3}|20[0-4][0-9]|\d{1,4}\s*(BCE|BC))\b/i.test(unit))
      .slice(0, 10)
      .map((unit) => ({ page, unit }))
  );

  return candidates.slice(0, limit).map(({ page, unit }, index) => {
    const date = detectDate(unit) || { label: "Unknown date", sort: index, precision: "unknown" };
    return {
      id: `evt_${String(index + 1).padStart(3, "0")}`,
      date: date.label,
      sortDate: Number(date.sort || index),
      precision: date.precision,
      title: makeTitle(unit, date),
      description: cleanText(unit),
      source: { title: page.title, url: page.url },
      confidence: 0.42
    };
  });
}


function offlineKey(topic) {
  const t = topic.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  if (OFFLINE_TIMELINES[t]) return t;
  for (const key of Object.keys(OFFLINE_TIMELINES)) {
    if (t.includes(key) || key.includes(t)) return key;
  }
  return "";
}

function buildOfflineTimeline(topic, limit, reason = "") {
  const key = offlineKey(topic);
  if (!key) return null;

  const entry = OFFLINE_TIMELINES[key];
  const events = entry.events.slice(0, limit).map((event, index) => ({
    id: `evt_${String(index + 1).padStart(3, "0")}`,
    date: event[0],
    sortDate: event[1],
    precision: /[A-Z][a-z]+\s+\d{1,2}/.test(event[0]) ? "day" : /[A-Z][a-z]+/.test(event[0]) ? "month" : "year",
    title: event[2],
    description: event[3],
    source: {
      title: entry.sourceTitle,
      url: entry.sourceUrl
    },
    confidence: 0.5
  }));

  return {
    schemaVersion: "1.0",
    topic,
    generatedAt: new Date().toISOString(),
    researchMethod: `Offline fallback JSON used because live web research failed${reason ? `: ${reason}` : ""}. Deploy with internet access for live Wikipedia research.`,
    offlineFallback: true,
    sourcePages: [{
      title: entry.sourceTitle,
      url: entry.sourceUrl,
      pageid: null
    }],
    eventCount: events.length,
    events
  };
}

async function buildTimeline(topic, requestedLimit) {
  const limit = clamp(Number(requestedLimit || 18), 6, 40);
  let pages = [];
  let researchError = "";

  try {
    pages = await gatherPages(topic);
  } catch (error) {
    researchError = error.message || "web request failed";
  }

  if (!pages.length) {
    const offline = buildOfflineTimeline(topic, limit, researchError);
    if (offline) return offline;
    throw new Error(researchError ? `Live web research failed: ${researchError}` : "No usable Wikipedia pages were found for that topic.");
  }

  let events = extractEvents(pages, limit);

  if (events.length < Math.min(6, limit)) {
    const extra = fallbackEvents(topic, pages, limit);
    const byFingerprint = new Map(events.map((event) => [fingerprint(event.description), event]));
    for (const event of extra) {
      const key = fingerprint(event.description);
      if (!byFingerprint.has(key)) byFingerprint.set(key, event);
    }
    events = [...byFingerprint.values()]
      .sort((a, b) => a.sortDate - b.sortDate)
      .slice(0, limit)
      .map((event, index) => ({ ...event, id: `evt_${String(index + 1).padStart(3, "0")}` }));
  }

  if (events.length < 3) {
    const offline = buildOfflineTimeline(topic, limit, "too few dated events were extracted");
    if (offline) return offline;
  }

  return {
    schemaVersion: "1.0",
    topic,
    generatedAt: new Date().toISOString(),
    researchMethod: "Wikipedia search + page extraction + date/event parsing. No API key required.",
    offlineFallback: false,
    sourcePages: pages.map((page) => ({
      title: page.title,
      url: page.url,
      pageid: page.pageid
    })),
    eventCount: events.length,
    events
  };
}

async function handleTimeline(req, res) {
  try {
    const body = await readBody(req);
    const topic = normalizeTopic(body.topic);
    const maxEvents = body.maxEvents || 18;

    const timeline = await buildTimeline(topic, maxEvents);
    sendJson(res, 200, { ok: true, timeline });
  } catch (error) {
    sendJson(res, 400, {
      ok: false,
      error: error.message || "Could not build timeline."
    });
  }
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let requestPath = decodeURIComponent(url.pathname);
  if (requestPath === "/") requestPath = "/index.html";

  const safePath = path.normalize(requestPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendText(res, 403, "Forbidden");
    return;
  }

  try {
    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const type = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".svg": "image/svg+xml"
    }[ext] || "application/octet-stream";

    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  } catch {
    const fallback = path.join(PUBLIC_DIR, "index.html");
    if (existsSync(fallback)) {
      const html = await readFile(fallback);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    sendText(res, 404, "Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    sendJson(res, 200, { ok: true, name: "Historical Timeline Builder" });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/timeline") {
    await handleTimeline(req, res);
    return;
  }

  if (req.method === "GET") {
    await serveStatic(req, res);
    return;
  }

  sendJson(res, 405, { ok: false, error: "Method not allowed." });
});

server.listen(PORT, () => {
  console.log(`Historical Timeline Builder running on http://localhost:${PORT}`);
});
