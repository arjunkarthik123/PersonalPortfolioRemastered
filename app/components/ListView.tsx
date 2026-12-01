import SocialLinks from "./SocialLinks";
import Story from "./Story";
import { basePath, listOrder, placesIn, regions, resumeFile, type RegionId } from "../data/places";

/** Everything on the map as a plain page. Pass regions to show only some of it. */
export default function ListView({ only }: { only?: RegionId[] }) {
  const shown = listOrder.filter((id) => !only || only.includes(id)).map((id) => regions.find((r) => r.id === id)!);

  return (
    <div className="list">
      <header className="list-header">
        <p className="list-name">
          <a href={`${basePath}/`}>Arjun Karthik</a>
        </p>
        <nav aria-label="Site">
          <a href={`${basePath}/`}>Map</a>
          {only && <a href={`${basePath}/list`}>Full list</a>}
          <SocialLinks />
          <a href={`${basePath}/${resumeFile}`} download={resumeFile}>
            Resume
          </a>
        </nav>
      </header>

      <main>
        {!only && (
          <>
            <h1>Everything, in one list</h1>
            <nav className="list-contents" aria-label="Sections">
              {shown.map((r) => (
                <a key={r.id} href={`#${r.id}`} data-region={r.id}>
                  {r.name}
                </a>
              ))}
            </nav>
          </>
        )}
        {shown.map((r) => {
          const Heading = only ? "h1" : "h2";
          return (
            <section key={r.id} id={r.id} data-region={r.id} className="list-region">
              <Heading className="list-region-name">{r.name}</Heading>
              {placesIn(r.id).map((p) => (
                <Story key={p.id} place={p} level={only ? 2 : 3} inList />
              ))}
            </section>
          );
        })}
      </main>
    </div>
  );
}
