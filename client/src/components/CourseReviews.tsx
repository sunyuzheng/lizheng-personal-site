import { useLanguage } from "@/contexts/LanguageContext";
import { Quotation } from "@/components/home/Peers";
import { ext } from "@/lib/outbound";

// Public Maven learner reviews; Chinese text translates the selected excerpts.
// EZ's review is not for selections like this one (docs/content-system.md, 2026-12-24).
// Source: course-marketing-system/05_assets/proof-library/processed/maven-review-shortlist.json
// Employer names identify the individual reviewers, not institutional endorsements.
const reviews = [
  {
    name: "Shuyang",
    company: "OpenAI",
    role: "Member of Technical Staff",
    avatar: "/avatars/shuyang.jpg",
    en: "This course helps you build the right mindset and teach yourself more effectively.",
    zh: "很多课程教具体技巧；这门课帮你建立正确的思维方式，也让你更有效地继续自学。",
  },
  {
    name: "Chairy",
    company: "Google",
    role: "UX Manager",
    avatar: "/avatars/maven-chairy.webp",
    en: "Despite I was working on AI tools day-to-day, I find myself learning something new and in a deeper level, and be able to more effectively leverage AI to build solutions to solve my problems.",
    zh: "即使我的日常工作就是做AI工具，我仍然学到了新的、更深一层的东西，也能更有效地用AI解决自己的问题。",
  },
];

/** Two learners' words, set like the peers' quotations, with the way to the originals on Maven. */
export default function CourseReviews() {
  const { lang } = useLanguage();
  return (
    <div
      aria-label={
        lang === "en" ? "AI Builders learner reviews" : "AI Builders学员评价"
      }
    >
      <ul className="peer-list">
        {reviews.map(review => (
          <li key={review.name}>
            <figure>
              <blockquote>
                <Quotation text={review[lang]} />
              </blockquote>
              <figcaption>
                <img
                  src={review.avatar}
                  alt=""
                  loading="lazy"
                  width={44}
                  height={44}
                />
                <span>
                  <b>{review.company}</b>
                  <small>
                    {review.name} · {review.role}
                  </small>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <p className="source">
        <span>
          {lang === "en"
            ? "Excerpts from individual learners’ public course reviews."
            : "节选自学员公开课程评价，中文为译文。"}
        </span>
        <a
          className="lz-link"
          {...ext("https://maven.com/superlinear/aibuilders#reviews")}
        >
          {lang === "en" ? "Read on Maven" : "在Maven读原文"}{" "}
          <i aria-hidden="true">→</i>
        </a>
      </p>
    </div>
  );
}
