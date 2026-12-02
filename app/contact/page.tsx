import ListView from "../components/ListView";

export const metadata = {
  title: "Contact | Arjun Karthik",
  description: "Get in touch with Arjun Karthik: arjunkarthik2003@gmail.com, (647) 545-4019, Mississauga & Hamilton, ON.",
};

export default function ContactPage() {
  return <ListView only={["contact"]} />;
}
