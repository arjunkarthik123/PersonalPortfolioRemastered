"use client";

import { useState } from "react";
import { basePath, contact, resumeFile } from "../data/places";

export default function ContactDetails() {
  const [status, setStatus] = useState("");

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setStatus("Email copied");
    } catch {
      setStatus("Your browser blocked copying. Select the address to copy it.");
    }
  };

  return (
    <div className="contact">
      <dl>
        <dt>Email</dt>
        <dd>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
          <button type="button" className="text-button" onClick={copyEmail}>
            Copy email
          </button>
          <span role="status">{status}</span>
        </dd>
        <dt>Phone or text</dt>
        <dd>
          <a href={contact.phone.href}>{contact.phone.text}</a>
        </dd>
        <dt>Location</dt>
        <dd>
          {contact.location}. {contact.status}.
        </dd>
        <dt>Elsewhere</dt>
        <dd>
          <a href={contact.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a href={contact.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </dd>
      </dl>
      <a className="button" href={`${basePath}/${resumeFile}`} download={resumeFile}>
        Download resume
      </a>
    </div>
  );
}
