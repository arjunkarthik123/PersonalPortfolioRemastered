import ListView from "../components/ListView";

export const metadata = {
  title: "About Me | Arjun Karthik",
  description: "About Arjun Karthik: Software Engineering & Management student at McMaster University.",
};

export default function AboutMePage() {
  return <ListView only={["about"]} />;
}
