import Image from "next/image";
import ContactDetails from "./ContactDetails";
import { coursework, skills, type Place } from "../data/places";

interface StoryProps {
  place: Place;
  /** 2 in the map panel; 3 in the overview, where the region name is the h2. */
  level?: 2 | 3;
  headingId?: string;
  inList?: boolean;
}

export default function Story({ place, level = 2, headingId, inList }: StoryProps) {
  const Title = level === 2 ? "h2" : "h3";
  const Sub = level === 2 ? "h3" : "h4";
  const { image, paper } = place;
  const affiliation = inList ? place.affiliation : undefined;
  const picture = image && (
    <div className={`story-image ${image.fit ? `story-image-${image.fit}` : ""}`}>
      <Image src={image.src} alt={image.alt} fill sizes="(max-width: 767px) 100vw, 640px" />
    </div>
  );
  const facts = [place.period, place.location].filter(Boolean).join(", ");

  return (
    <article className="story">
      {affiliation ? (
        <div className="story-pair">
          {picture}
          <div className="story-logo">
            <Image src={affiliation.src} alt={affiliation.alt} fill sizes="220px" />
          </div>
        </div>
      ) : (
        picture
      )}
      {!image && place.cell?.fit === "logo" && (
        <div className="story-logo">
          <Image src={place.cell.src} alt="" fill sizes="200px" />
        </div>
      )}

      <Title className="story-title" id={headingId} tabIndex={headingId ? -1 : undefined}>
        {place.title}
      </Title>
      {place.org && <p className="story-org">{place.org}</p>}
      {facts && <p className="story-facts">{facts}</p>}
      {place.summary && <p className="story-summary">{place.summary}</p>}

      {place.roles?.map((r) => (
        <section key={r.role} className="story-role">
          <Sub>{r.role}</Sub>
          <p className="story-facts">{r.period}</p>
          {r.summary && <p>{r.summary}</p>}
        </section>
      ))}

      {place.points && (
        <ul className="story-points">
          {place.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      {paper && (
        <section className="story-paper">
          <Sub>Paper submission</Sub>
          <p className="story-paper-title">{paper.title}</p>
          <p className="story-facts">
            {paper.venue}. {paper.date}.
          </p>
          <dl>
            <dt>Abstract</dt>
            <dd>{paper.abstract}</dd>
            <dt>Authors</dt>
            <dd>{paper.authors}</dd>
            <dt>Keywords</dt>
            <dd>{paper.keywords.join(", ")}</dd>
          </dl>
        </section>
      )}

      {place.skills && (
        <>
          <Sub>Skills</Sub>
          <p>{place.skills.join(", ")}</p>
        </>
      )}

      {place.id === "about" && (
        <>
          <Sub>Degree</Sub>
          <p>Bachelor of Engineering & Management (B.Eng.Mgt), Software Engineering</p>
          <Sub>Coursework</Sub>
          <p>{coursework.join(", ")}</p>
          {Object.entries(skills).map(([group, items]) => (
            <div key={group}>
              <Sub>{group}</Sub>
              <p>{items.join(", ")}</p>
            </div>
          ))}
        </>
      )}

      {place.id === "contact" && <ContactDetails />}

      {place.link && (
        <p>
          <a className="button" href={place.link.href} target="_blank" rel="noopener noreferrer">
            {place.link.text}
          </a>
        </p>
      )}
    </article>
  );
}
