// Separate English editions of guest pages, at /en/guests/<slug>. Jinjing Liang's lives in orca.ts;
// the two here gave their interviews in English. Quotations are the captions' own words. Titles and
// chapters are reading titles for one cut each: an unknown chapter keeps its published title.
import type { GuestEpisode, GuestProfile } from "./guest-data";
import type { Interview } from "./guest-interviews";
import { englishLiang, liang, orcaMeta } from "./orca";
import { languageAlternates } from "./page-meta";

export interface EnglishEdition {
  metaTitle: string;
  /** Who this is, as the English page and its transcripts say it. */
  about: string;
  interview: Interview;
  episodes: Record<string, { title: string; summary?: string[]; chapters?: Record<number, string> }>;
}

export const englishEditions: Partial<Record<string, EnglishEdition>> = {
  "ethan-evans": {
    metaTitle: "Ethan Evans on engineer promotions and manager interviews | Yuzheng Sun",
    about: "Former VP, Amazon",
    interview: {
      label: "Former Amazon VP · Interviews from 2024",
      title: "You were sent to win over the other team, and they won you over. What do you tell your boss?",
      intro:
        "Ethan Evans is fine with a principal engineer coming back with a different plan. What Evans needs to hear is what you learned over there. Otherwise it sounds as if you lost the negotiation.",
      action: "Read what Evans listens for",
      profile: ["About Ethan Evans", "https://www.ethanevans.com/about"],
      note: "Evans worked at Amazon from 2005 to 2020, helped start Prime Video and Prime Gaming, and led a team of 800 at its largest. These conversations were held in English in 2024, when Evans was teaching independently.",
      description:
        "Former Amazon VP Ethan Evans on what gets a principal engineer promoted, what Amazon’s “tell me about a time” questions test, and how to influence people who don’t report to you. With full transcripts.",
      passages: [
        {
          id: "ambassador",
          title: "What if the other team’s engineer changes your mind?",
          video: "AcRLM5S-4Bw",
          at: 106,
          listen: "Hear what Evans needs from you",
          paragraphs: [
            "Two VPs are discussing a technical change. The other one says it might work, but first wants to ask an advisor. So Evans sends a principal engineer to talk to that advisor. Sometimes the person who went to persuade comes back persuaded.",
            "Now the engineer has one more person to convince, and it’s Evans. Who disagreed matters less than what they showed you.",
          ],
          quote: "Actually, the plan we had isn’t the best, Ethan. We should change our plan to be this.",
        },
        {
          id: "promotion",
          title: "The work is good and the project is big. Why isn’t that enough?",
          video: "RRSMjC_BF8Y",
          at: 530,
          listen: "Hear Evans compare the two solutions",
          paragraphs: [
            "Yuzheng asked on behalf of senior engineers who hardly ever see a promotion open up. When one does, Evans said, several candidates are usually good enough technically, and being slightly better rarely settles it.",
            "What helps is a working relationship with the manager, and being able to say what your technical work does for the business.",
          ],
          quote: "A working hack and an elegant algorithm may have the same business value.",
        },
        {
          id: "influence",
          title: "Nobody grades influence. How do you know it’s growing?",
          video: "RRSMjC_BF8Y",
          at: 710,
          listen: "Hear the signal to watch for",
          paragraphs: [
            "Most people at a top company have trained for grades since they were children. Then they reach a level where the work is relationships, and nobody hands back a mark.",
            "Evans doesn’t know a good way to turn a relationship into a number, but there is something you can notice: who comes to you about a project that isn’t yours?",
          ],
          quote: "The more you’re being asked to do that, the more you’ve succeeded in being influential and valuable to the business.",
        },
        {
          id: "interview",
          title: "“Tell me about a time you had more work than you could finish.”",
          video: "mRhsuF4wf3Q",
          at: 329,
          listen: "Hear Evans answer it",
          paragraphs: [
            "Evans calls this a very common question for managers. Yuzheng asked what a good answer would sound like.",
            "Evans would start with who knew what, and when: here is what’s above the line, here is what’s below it, and nobody was surprised. Then how the priorities were chosen. Then a story about how the team still got more done than anyone expected.",
          ],
          quote: "I’m a good manager because I don’t surprise people.",
        },
        {
          id: "twitch",
          title: "How do you change a decision when nobody reports to you?",
          video: "mRhsuF4wf3Q",
          at: 848,
          listen: "Hear the Twitch story",
          paragraphs: [
            "After Amazon bought Twitch, Evans went to help its CEO, Emmett Shear, understand how Amazon worked. Nobody at Twitch reported to Evans. Saying “here’s how we do this at Amazon” would have put the room on guard, so Evans left the word Amazon out and asked for permission instead.",
            "Almost nobody says no to that question. Once they’ve said yes, they have at least agreed to listen.",
          ],
          quote: "Could I share how I’ve seen this done elsewhere?",
        },
      ],
    },
    episodes: {
      "mRhsuF4wf3Q": {
        title: "Behavioral interviews for managers, and how to influence without authority",
        summary: [
          "Ethan Evans explains what Amazon’s “tell me about a time” questions are looking for: how a manager decides without all the data, and whether they are willing to tell someone their work isn’t good enough. I asked how to answer the one about having more work than you can finish.",
          "We also talked about why the best players don’t always make the best coaches, what a leader owes the bottom half of a team of a thousand, and how Evans gave advice at Twitch when nobody there had to take it.",
        ],
        chapters: {
          0: "Why a good manager is like a coach",
          99: "Why great players don’t always make great coaches",
          189: "What Amazon’s behavioral questions test",
          329: "How to answer “more work than you could finish”",
          464: "What an effective manager does differently",
          721: "Developing people through every layer of a large team",
          848: "Influence without authority: the Twitch example",
        },
      },
      "XYgol93Q7ww": { title: "What makes a good director? Hiring, negotiating, influencing and developing people · Second interview" },
      "RRSMjC_BF8Y": {
        title: "How do you balance technical skill, relationships and business value?",
        summary: [
          "I told Ethan Evans about two worries I hear often. There are fewer opportunities in tech than there used to be, so does advice from people who rose earlier still apply? And why do so many people feel stuck at work?",
          "Evans separates what changes, such as time zones and hybrid work, from what doesn’t: getting a group of people to finish something together. We then turned to why strong technical work alone may not lead to a promotion, and how to tell whether your influence is growing.",
        ],
        chapters: {
          0: "Two questions for Ethan Evans",
          276: "What stays the same as work changes",
          451: "Why relationships matter so much in a career",
          530: "Connecting technology to business value",
          710: "How can you measure soft skills?",
        },
      },
      "NfQ_46PhyuM": { title: "Career advice from a former Amazon VP, with a live example of networking" },
      "AcRLM5S-4Bw": {
        title: "Why a VP needs principal engineers who can advise and represent",
        summary: [
          "Before promoting someone to principal engineer, Ethan Evans looks for two things that are new at that level. Can they give advice a VP can trust and understand? And can they represent the team to another division, then explain it clearly if they come back with a different plan?",
        ],
        chapters: {
          0: "Explaining your work to someone less technical",
          22: "The advisor: being right, and being understood",
          47: "The ambassador: talking to the other VP’s engineer",
          106: "Coming back with a different plan",
        },
      },
    },
  },
  "marco-casalaina": {
    metaTitle: "Marco Casalaina on enterprise AI agents and rubric evals | Yuzheng Sun",
    about: "VP of Products, Microsoft CoreAI, and AI Futurist",
    interview: {
      label: "Microsoft CoreAI · Evaluating enterprise agents",
      title: "The agent priced every apartment. Is the job done?",
      intro:
        "The one- and two-bedrooms looked pretty good. The three-bedrooms were way off. A generic “task completion” score passed the whole sheet.",
      action: "Check the sheet yourself",
      profile: [
        "Speaker page, Microsoft Build",
        "https://build.microsoft.com/en-US/speakers/1768245294609build26-1758304897855001h9Qq",
      ],
      note: "Marco Casalaina previously led the Einstein AI team at Salesforce. At Microsoft, Casalaina’s team is among the first to try new AI capabilities and work out what they could do for customers. This conversation was held in English in 2026.",
      description:
        "Marco Casalaina, VP of Products for Microsoft CoreAI, on BMW’s test cars with 5,000 sensors, agents with their own identity, and why a finished spreadsheet can still be wrong. With the full transcript.",
      passages: [
        {
          id: "pricing",
          title: "You asked for a spreadsheet and got one. What did the score miss?",
          video: "KpQwWNkyEsQ",
          at: 1658,
          listen: "Hear the apartment example",
          paragraphs: [
            "A customer wanted an agent to price a new apartment complex. Give it a spreadsheet with the sizes, bathrooms and amenities, and it returns the spreadsheet with a price for every unit.",
            "The metrics people have used for years ask whether an agent understood the task, finished it and stayed on it. An agent can pass all three without anyone checking what a three-bedroom should cost.",
          ],
          quote: "None of those metrics know what it is that your agent is supposed to be doing.",
        },
        {
          id: "rubric",
          title: "Why isn’t “this price is wrong” enough?",
          video: "KpQwWNkyEsQ",
          at: 1913,
          listen: "Hear Yuzheng’s follow-up",
          paragraphs: [
            "In a rubric you write the rules yourself, in plain language: every price must take into account the bedrooms, the bathrooms, the square footage and similar apartments. Yuzheng asked what happens when an agent considers all of that and is still far off.",
            "Then the apartment manager reviews the sheet and gives a reason. Perhaps this unit has an induction stove. The reason goes into the rubric, and the next building is checked for it too.",
          ],
          quote: "You have to say, “This price is wrong, and here’s why,” because that why, that’s what goes into the rubric down the line.",
        },
        {
          id: "pilot",
          title: "Which mistakes could you live with?",
          video: "KpQwWNkyEsQ",
          at: 1727,
          listen: "Hear how rules get their weights",
          paragraphs: [
            "Casalaina compared two mistakes a banking agent might make. One refunds a $4 ATM fee it shouldn’t have refunded. The other tells you how much money is in somebody else’s account. An average score could count them the same.",
            "So each rule carries a weight, and the team agrees before launch how much error it will accept, and of what kind.",
          ],
          quote: "You’re not gonna get 100 on the test.",
        },
        {
          id: "bmw",
          title: "Why did BMW’s agent take six months of preparation?",
          video: "KpQwWNkyEsQ",
          at: 1052,
          listen: "Hear the BMW story",
          paragraphs: [
            "BMW has instrumented cars driving around the world, each with 5,000 sensors. For years only a few people, the “wizards,” could query the data. An engineer who wanted to know how a new brake design was doing had to wait in line.",
            "The team spent about six months going around the company, writing down what each sensor measured and which words and acronyms people would use to ask about it. Then Casalaina, who knew none of the sensors, asked for every hard braking event in wet weather in the last week, and got the list.",
          ],
          quote: "There is no like super ultra magical automated way to do that.",
        },
        {
          id: "identity",
          title: "Should an agent act as you, or as itself?",
          video: "KpQwWNkyEsQ",
          at: 360,
          listen: "Hear the difference",
          paragraphs: [
            "Casalaina has a consumer agent called Lily. It has a name, but when it books travel or writes an email, it does so as Casalaina, with all of Casalaina’s permissions.",
            "An agent with its own identity gets its own email address and file space. It can’t see your files until you give it access.",
          ],
          quote: "It too can delete all of the files off of my computer if it really goes sideways.",
        },
      ],
    },
    episodes: {
      "72qufa9iXeI": { title: "What Marco Casalaina will demo in Shanghai · Clip" },
      "MEIC6so6RI8": { title: "Could an agent using your account delete all your files? · Clip" },
      "ENPjw5Hxums": { title: "The agent finished the job. Did it get it right? · Clip" },
      "amuLTR9VUu0": { title: "Why BMW spent six months on its data first · Clip" },
      "KpQwWNkyEsQ": {
        title: "Models keep getting better. Why is enterprise AI still hard?",
        summary: [
          "Models keep improving and an AI application is easier to build than ever. Why does it still fall short once it meets a real business? I asked Marco Casalaina, whose team at Microsoft tries new AI capabilities first and works out what they are good for.",
          "Casalaina described how BMW made the data from 5,000 sensors per car available to every engineer, and why that took six months of collecting definitions from colleagues. We went through an agent that filled in a whole price sheet and got the three-bedrooms wrong, and how a rubric with weights and thresholds would have caught it.",
          "We also discussed whose identity an agent should act under, why AI products need an unusually long pilot, and what everyone should try for themselves.",
        ],
        chapters: {
          0: "Opening excerpts",
          40: "The first people to try new AI at Microsoft",
          73: "Will big models swallow every application?",
          360: "Agents at work: identity and permissions",
          572: "What changes when an agent has its own identity",
          776: "AI needs people’s permission",
          1052: "BMW: 5,000 sensors and a six-month data dictionary",
          1431: "What generic metrics can’t see",
          1658: "Apartment pricing: finished, and wrong",
          1727: "Rubrics: rules, weights and thresholds",
          1913: "Writing the reason back into the rubric",
          2023: "Trust, but verify",
          2169: "Live demos in Shanghai",
          2207: "Evals are becoming a job",
          2282: "Write the rubric first, and run a long pilot",
          2385: "Forward deployed engineers, and trying everything yourself",
          2527: "Summing up",
        },
      },
    },
  },
};

/** Every guest whose page has its own English address. */
export const englishSlugs: string[] = [liang, ...Object.keys(englishEditions)];
export const hasEnglishEdition = (slug: string): boolean => englishSlugs.includes(slug);

export function englishEpisode(slug: string, episode: GuestEpisode): GuestEpisode {
  const copy = episode.videoId ? englishEditions[slug]?.episodes[episode.videoId] : undefined;
  if (!copy) return episode;
  return {
    ...episode,
    title: copy.title,
    notes: episode.notes && {
      summary: copy.summary ?? [],
      chapters: episode.notes.chapters.map(chapter => ({ ...chapter, title: copy.chapters?.[chapter.seconds] ?? chapter.title })),
    },
  };
}

export function englishGuest(guest: GuestProfile): GuestProfile {
  if (guest.slug === liang) return englishLiang(guest);
  const edition = englishEditions[guest.slug];
  if (!edition) return guest;
  return {
    ...guest,
    guest_en_name: guest.guest_en_name || guest.guest_name,
    guest_title: edition.about,
    guest_company: "",
    share_url: guest.share_url.replace("/guests/", "/en/guests/"),
    primary_episode: englishEpisode(guest.slug, guest.primary_episode),
    episodes: guest.episodes.map(episode => englishEpisode(guest.slug, episode)),
  };
}

/** Titles, descriptions and language alternates of a guest with two editions; nothing for the others. */
export function editionMeta(guest: GuestProfile, en: boolean) {
  if (guest.slug === liang) return orcaMeta(guest, en);
  const edition = englishEditions[guest.slug];
  if (!edition) return {};
  const zh = guest.share_url.replace("/en/guests/", "/guests/");
  const english = zh.replace("/guests/", "/en/guests/");
  return {
    ...(en ? { title: edition.metaTitle, description: edition.interview.description } : {}),
    canonical: en ? english : zh,
    locale: en ? "en_US" : "zh_CN",
    alternates: languageAlternates(english, zh),
  };
}
