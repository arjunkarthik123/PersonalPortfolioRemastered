import ListView from "../components/ListView";

export const metadata = {
  title: "Work Experience | Arjun Karthik",
  description: "Work experience of Arjun Karthik across Citi, Veoneer, Transpire Technologies, Academic Research, and Teaching.",
};

export default function WorkPage() {
  return <ListView only={["coops", "academia"]} />;
}
