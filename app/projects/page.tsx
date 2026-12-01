import ListView from "../components/ListView";

export const metadata = {
  title: "Projects | Arjun Karthik",
  description: "Featured engineering projects by Arjun Karthik: SQRChat, Island Pathfinder, Medical Insurance Classifier, and LA Crime Detection.",
};

export default function ProjectsPage() {
  return <ListView only={["projects"]} />;
}
