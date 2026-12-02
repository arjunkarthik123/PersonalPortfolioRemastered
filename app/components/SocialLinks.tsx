import { FaGithub, FaLinkedin } from "react-icons/fa";
import { contact } from "../data/places";

export default function SocialLinks() {
  return (
    <>
      <a className="social" href={contact.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
        <FaLinkedin aria-hidden="true" />
      </a>
      <a className="social" href={contact.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub">
        <FaGithub aria-hidden="true" />
      </a>
    </>
  );
}
