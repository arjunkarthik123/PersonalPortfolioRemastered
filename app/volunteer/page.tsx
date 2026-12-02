import ListView from "../components/ListView";

export const metadata = {
  title: "Extracurriculars & Leadership | Arjun Karthik",
  description: "Leadership and involvement of Arjun Karthik across MEMS, MES, McMaster Flute Ensemble, and MMEDT.",
};

export default function VolunteerPage() {
  return <ListView only={["extracurriculars"]} />;
}
