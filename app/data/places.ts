import type { StaticImageData } from "next/image";

import arjun from "../assets/arjun.png";
import citi from "../assets/citi.svg";
import flute from "../assets/flute.jpg";
import industry from "../assets/industry.jpg";
import island from "../assets/island.png";
import engineering from "../assets/mcmaster_engineering.svg";
import mcmaster from "../assets/macLogo.svg";
import medical from "../assets/medical_insurance.svg";
import medt from "../assets/medt.png";
import mes from "../assets/mes.png";
import nlpLab from "../assets/nlp_lab.png";
import sqrchat from "../assets/sqr.png";
import crime from "../assets/THEFT_OF_IDENTITY.png";
import transpire from "../assets/transpire.png";
import veoneer from "../assets/veoneerlogo.avif";
import crimeThumb from "../assets/thumbs/la-crime.webp";
import fluteThumb from "../assets/thumbs/flute.webp";
import islandThumb from "../assets/thumbs/island.webp";
import memsThumb from "../assets/thumbs/mems.webp";
import sqrchatThumb from "../assets/thumbs/sqrchat.webp";

export type RegionId = "about" | "projects" | "coops" | "extracurriculars" | "academia" | "contact";

export interface Region {
  id: RegionId;
  name: string;
  intro: string;
}

export interface Place {
  id: string;
  region: RegionId;
  /** Short name shown on the map. */
  label: string;
  title: string;
  org?: string;
  period?: string;
  location?: string;
  summary?: string;
  points?: string[];
  roles?: { role: string; period: string; summary?: string }[];
  paper?: { title: string; authors: string; venue: string; date: string; keywords: string[]; abstract: string };
  skills?: string[];
  /** Picture shown at the top of the story. */
  image?: { src: StaticImageData; alt: string; fit?: "contain" | "portrait" };
  /** Logo shown beside the picture on the list page. */
  affiliation?: { src: StaticImageData; alt: string };
  /** What fills the place's cell on the map. Places without one use an icon. */
  cell?: { src: StaticImageData; fit: "cover" | "logo" };
  link?: { href: string; text: string };
}

// The order here is the order of the legend and the next/previous buttons.
export const regions: Region[] = [
  { id: "about", name: "About me", intro: "Who I am and what I work with." },
  { id: "projects", name: "Projects", intro: "Things I have built, from messaging to machine learning." },
  { id: "coops", name: "Co-ops", intro: "Three software roles in finance, manufacturing and e-commerce." },
  { id: "extracurriculars", name: "Extracurriculars", intro: "Leading a society, playing the flute and building a prosthetic hand." },
  { id: "academia", name: "Academia", intro: "Natural language processing research and teaching at McMaster." },
  { id: "contact", name: "Contact", intro: "How to reach me." },
];

export const listOrder: RegionId[] = ["about", "coops", "academia", "projects", "extracurriculars", "contact"];

export const places: Place[] = [
  {
    id: "about",
    region: "about",
    label: "About me",
    title: "Arjun Karthik",
    org: "Software Engineering & Management, McMaster University",
    period: "Class of 2027",
    summary:
      "I am a final-year Software Engineering & Management student specializing in distributed systems, cloud microservices, and applied machine learning. My degree combines software engineering with finance, accounting and marketing, so I can turn technical work into commercial results.",
    image: { src: arjun, alt: "Arjun Karthik smiling in front of a tree", fit: "portrait" },
    affiliation: { src: engineering, alt: "McMaster University Engineering" },
    cell: { src: arjun, fit: "cover" },
  },

  // Projects
  {
    id: "sqrchat",
    region: "projects",
    label: "SQRChat",
    title: "SQRChat",
    period: "January 2024 – April 2024",
    summary:
      "A low-latency real-time encrypted messaging application designed for high-concurrency organizational communication with live state synchronization.",
    points: [
      "Engineered full-duplex WebSocket messaging in Python Flask, achieving sub-100ms message delivery across 50+ concurrent users.",
      "Integrated Firebase real-time state synchronization with bcrypt authentication and cryptographic message payload security.",
      "Built responsive client interfaces supporting seamless cross-device communication.",
    ],
    skills: ["React", "React Native", "Flask", "WebSockets", "Firebase", "Cryptography", "bcrypt"],
    image: { src: sqrchat, alt: "SQRChat sign-in screen", fit: "contain" },
    cell: { src: sqrchatThumb, fit: "cover" },
    link: { href: "https://github.com/SFWRENG-3A04/SQRChat", text: "View SQRChat on GitHub" },
  },
  {
    id: "island-pathfinder",
    region: "projects",
    label: "Island Pathfinder",
    title: "Island Pathfinder",
    period: "January 2023 – April 2023",
    summary:
      "A shortest-path mesh visualizer that computes optimal routes across procedurally generated island terrain. The map you are exploring is based on it: every route you take here is found with Dijkstra's algorithm too.",
    points: [
      "Implemented Dijkstra’s shortest-path algorithm in Java across dynamically generated 2D/3D topological node meshes.",
      "Designed configurable terrain difficulty and obstacle weighting parsed dynamically via the Apache Commons CLI library.",
      "Validated algorithm reliability and edge-case graph connectivity with an exhaustive JUnit unit test suite.",
    ],
    skills: ["Java", "Maven", "Apache Commons CLI", "JUnit", "Graph Algorithms"],
    image: { src: island, alt: "A generated island made of coloured cells, with cities marked in red", fit: "contain" },
    cell: { src: islandThumb, fit: "cover" },
    link: { href: "https://github.com/arjunkarthik123/Island-Pathfinder", text: "View Island Pathfinder on GitHub" },
  },
  {
    id: "medical-insurance",
    region: "projects",
    label: "Insurance Classifier",
    title: "Insurance Classifier",
    period: "September 2025 – December 2025",
    summary:
      "An end-to-end deep learning pipeline that predicts medical insurance risk tiers and healthcare premiums.",
    points: [
      "Engineered a multi-layer feed-forward neural network in PyTorch utilizing ReLU activations, Dropout regularization, and Adam optimization.",
      "Preprocessed demographic, behavioral, and clinical patient attributes using Scikit-learn pipelines with standard scaling and one-hot encoding.",
      "Achieved an R² evaluation score of 0.92, minimizing mean absolute error on unseen test partitions.",
    ],
    skills: ["Python", "PyTorch", "Scikit-learn", "Deep Learning", "Neural Networks", "Data Preprocessing"],
    image: { src: medical, alt: "Diagram of the classifier's neural network", fit: "contain" },
    cell: { src: medical, fit: "cover" },
  },
  {
    id: "la-crime",
    region: "projects",
    label: "LA Crime Detection",
    title: "LA Crime Detection",
    period: "September 2025 – December 2025",
    summary:
      "Machine learning classification and spatial-temporal pattern detection on open LAPD crime incident databases.",
    points: [
      "Extracted, cleaned, and preprocessed hundreds of thousands of municipal crime records across Los Angeles police divisions, analyzing temporal crime spikes and victim demographics.",
      "Engineered multi-class classification models to predict offense categories and weapon involvement from spatial-temporal features.",
      "Constructed geographic hotspot clusters and correlation matrices to identify high-density incident locations.",
    ],
    skills: ["Python", "Pandas", "Scikit-learn", "Geospatial Analytics", "Random Forest", "Matplotlib"],
    image: { src: crime, alt: "Crime density map of Los Angeles for theft of identity", fit: "contain" },
    cell: { src: crimeThumb, fit: "cover" },
    link: { href: "https://github.com/charcoalyy/la-crime", text: "View LA Crime Detection on GitHub" },
  },

  // Co-ops
  {
    id: "citi",
    region: "coops",
    label: "Citi",
    title: "Software Engineer Intern",
    org: "Citi",
    period: "May 2026 – August 2026",
    location: "Mississauga, ON",
    points: [
      "Engineered Java and Spring Boot microservices supporting an accounting platform processing 1M+ transactions daily, developing new features and optimizing Oracle SQL queries by eliminating redundant queries and indexing common lookups to reduce data latency by 15%.",
      "Led the migration of enterprise auditing workflows from AngularJS to React, developing modular UI components that reduced workflow completion time by 25%.",
      "Migrated enterprise ETL pipelines from Ab Initio to PySpark, optimizing distributed data processing through data partitioning and improved file-format handling to reduce daily processing times by 20% across 100K+ financial records.",
      "Built a React dashboard with custom Node.js REST APIs and Jira integration, implementing real-time refresh, issue filtering, and Citi authentication to enable centralized live issue tracking and updates.",
    ],
    skills: ["Java", "Spring Boot", "PySpark", "Oracle SQL", "React", "Node.js", "REST APIs", "Microservices", "ETL Pipelines", "Jira API"],
    cell: { src: citi, fit: "logo" },
  },
  {
    id: "veoneer",
    region: "coops",
    label: "Veoneer",
    title: "Software Engineering Intern",
    org: "Veoneer Canada Safety Systems",
    period: "May 2024 – August 2025",
    location: "Markham, ON",
    points: [
      "Architected a secure internal C# Web API handling 1,000+ daily requests with 99.5% availability, using application monitoring and logging to support reliable real-time data exchange across distributed manufacturing nodes.",
      "Engineered a real-time event-monitoring and automated paging system in C# .NET integrated with Oracle SQL, reducing response time by 45% and incident escalation time by 63% across 40 production lines, saving up to $1,500 per incident.",
      "Designed a full-stack web tool utilizing Next.js and Flask for automated SQL database entry, eliminating human data entry errors and saving engineering teams 15+ hours weekly.",
      "Spearheaded a legacy file-processing system migration from Visual Basic to C# .NET, accelerating file load times by 30% and expanding multi-format data ingestion capabilities.",
      "Developed two full-stack dashboards using Next.js showcasing production-critical metrics, providing elevated visibility for senior executive management.",
    ],
    skills: ["C#", ".NET Core", "Next.js", "Python", "Flask", "Oracle SQL", "Flutter", "PowerBI", "Industrial IoT"],
    cell: { src: veoneer, fit: "logo" },
  },
  {
    id: "transpire",
    region: "coops",
    label: "Transpire",
    title: "Software Developer Co-op",
    org: "Transpire Technologies",
    period: "May 2023 – August 2023",
    location: "Mississauga, ON",
    points: [
      "Developed a responsive e-commerce web application catalog in ReactJS for 250+ products, driving a 50% increase in online user traffic and customer interaction.",
      "Automated 100+ unit and end-to-end integration test suites in TypeScript using the Playwright framework, improving testing cycle throughput and reliability by 200%.",
      "Collaborated with project managers in an Agile workflow to rapidly prototype, iterate, and deliver customer-facing web application features.",
    ],
    skills: ["ReactJS", "TypeScript", "Playwright", "E-Commerce", "WordPress", "End-to-End Testing", "Agile"],
    cell: { src: transpire, fit: "logo" },
  },

  // Extracurriculars
  {
    id: "mems",
    region: "extracurriculars",
    label: "MEMS",
    title: "McMaster Engineering and Management Society",
    roles: [
      {
        role: "Co-President",
        period: "May 2026 – Present",
        summary:
          "Serving as the chief executive representing all Engineering & Management undergraduate students at McMaster. Leading executive portfolio leads (Finance, Academic Affairs, Social, Industry Relations) to spearhead career mentorship, alumni panels, and corporate engagement.",
      },
      {
        role: "Industry Night Chair",
        period: "May 2025 – April 2026",
        summary:
          "Directed the overall planning, executive committees, corporate sponsorship acquisition, and execution for the annual Engineering & Management Industry Night gala.",
      },
      {
        role: "VP Finance",
        period: "May 2024 – April 2025",
        summary:
          "Managed the society's finances, including budgeting, processing reimbursements, and preparing financial statements.",
      },
      {
        role: "Industry Night Co-Chair",
        period: "May 2023 – April 2024",
        summary:
          "Co-directed the overall planning, executive committees, corporate sponsorship acquisition, and execution for the annual Engineering & Management Industry Night gala.",
      },
    ],
    skills: ["Executive Leadership", "Corporate Sponsorship", "Event Orchestration", "Stakeholder Management"],
    image: { src: industry, alt: "Arjun speaking at the podium at MEMS Industry Night" },
    cell: { src: memsThumb, fit: "cover" },
  },
  {
    id: "flute",
    region: "extracurriculars",
    label: "Flute Ensemble",
    title: "McMaster Flute Ensemble",
    roles: [
      {
        role: "Flute Player & Ensemble Musician",
        period: "2022 – 2023",
        summary:
          "Performed classical, contemporary, and chamber repertoire as a flautist in the McMaster Flute Ensemble during the 2022–2023 season, participating in weekly rehearsals and university campus recitals.",
      },
    ],
    skills: ["Flute Performance", "Ensemble Collaboration", "Creative Discipline", "Musical Expression"],
    image: { src: flute, alt: "The McMaster Flute Ensemble on stage, seen from above" },
    cell: { src: fluteThumb, fit: "cover" },
  },
  {
    id: "mes",
    region: "extracurriculars",
    label: "MES",
    title: "McMaster Engineering Society",
    roles: [
      {
        role: "Software Developer, Infrastructure Technology Team",
        period: "May 2025 – April 2026",
        summary:
          "Contributed web features and administrative dashboard management to the official McMaster Engineering Welcome Week portal, enhancing real-time event coordination and engagement for incoming engineering students.",
      },
      {
        role: "Data Coordinator",
        period: "May 2022 – April 2023",
        summary:
          "Analyzed faculty-wide student census data and survey feedback on behalf of the McMaster Engineering Society (representing 5,000+ engineering students) to uncover trends in student workload, mental health, and academic support, providing data-driven recommendations to faculty administration.",
      },
    ],
    skills: ["Full-Stack Web Development", "Dashboard Management", "Data Analysis", "Student Advocacy"],
    cell: { src: mes, fit: "logo" },
  },
  {
    id: "medt",
    region: "extracurriculars",
    label: "MED-T",
    title: "McMaster Medical Engineering Design Team",
    roles: [
      {
        role: "Software Team Member, Prosthetics Division",
        period: "September 2023 – April 2024",
        summary:
          "Engineered and maintained C++ embedded control software to calibrate the articulation and finger mobility of a functional 3D-printed prosthetic hand prototype.",
      },
      {
        role: "Outreach Team Member",
        period: "November 2021 – August 2023",
        summary:
          "Promoted biomedical engineering innovations to high school and university students through interactive workshops and distinguished guest speaker seminars.",
      },
    ],
    skills: ["C++ Software", "Prosthetics Mobility", "Biomedical Outreach", "Team Collaboration"],
    cell: { src: medt, fit: "logo" },
  },

  // Academia
  {
    id: "nlp",
    region: "academia",
    label: "Undergraduate Research Assistant",
    title: "Undergraduate Research Assistant",
    org: "McMaster University, Faculty of Engineering, Department of Computing & Software",
    period: "May 2026 – Present",
    location: "Hamilton, ON",
    points: [
      "Conducting research in subjective Natural Language Processing and Perspectivist Modeling under the supervision of Dr. Charles Welch.",
      "Co-authored research paper submission to ACL ARR 2026 investigating annotator background modeling and subjective text ambiguity.",
      "Developed a Transformer-based NLP classifier in PyTorch integrating trainable 32D annotator embeddings to model individual perspectives, boosting performance from a 62% baseline to 70%.",
      "Engineered a multi-GPU training pipeline with parallelized 5-fold cross-validation benchmarking 19 hyperparameter configurations across 28K+ text-annotator pairs, reducing runtime by 5x.",
    ],
    paper: {
      title: "A Guide to Perspectivist Modeling: Lessons Across Subjective NLP Tasks",
      authors:
        "Arjun Karthik, Vanessa Lai, Daniel Hu, Shreya Adrita Banik, Madhav Kalia, Scarlett Cleary, Sanika Surose, Allison Lahnala, Milad Alshomary, Charles Welch",
      venue: "ACL ARR 2026 (October submission)",
      date: "10 Oct 2026, revised 13 Oct 2026",
      keywords: ["perspectivism", "annotator modeling", "annotator disagreement"],
      abstract:
        "Recent interest in perspectivist approaches to subjective natural language processing tasks has led to several prominent approaches to model annotator backgrounds in order to predict their views. We review recent perspectivist models, grouping them based on the way parameters are dedicated to individuals and how information from others is used. Implementations are tested in a systematic evaluation across four datasets representing a breadth of recently attempted tasks. We provide recommendations for approaches to perspectivist modeling and include new state-of-the-art results.",
    },
    skills: ["Python", "PyTorch", "Transformers", "NLP", "Multi-GPU Distributed Training", "Cross-Validation", "Deep Learning"],
    cell: { src: nlpLab, fit: "logo" },
  },
  {
    id: "teaching",
    region: "academia",
    label: "Undergraduate Teaching Assistant",
    title: "Undergraduate Teaching Assistant",
    org: "McMaster University, Faculty of Engineering",
    period: "September 2023 – Present",
    location: "Hamilton, ON",
    points: [
      "Instructing and mentoring hundreds of undergraduate students across first-year cornerstone engineering computation and design (ENGINEER 1P13) and third-year engineering economics, project decision-making, and professional practice (ENGINEER 3PX3).",
      "Facilitating interactive laboratories and tutorials, guiding students through structured algorithmic problem solving in Python, design milestone rubrics, and economic feasibility.",
      "Providing in-depth 1-on-1 code reviews, technical debugging assistance, and milestone project critiques for 50+ students.",
      "Collaborating directly with course professors and instructional leadership to evaluate deliverables, refine grading rubrics, and coordinate examinations.",
    ],
    skills: ["Mentorship", "Python", "Engineering Economics", "Code Review", "Academic Instruction"],
    cell: { src: mcmaster, fit: "logo" },
  },

  // Contact
  {
    id: "contact",
    region: "contact",
    label: "Contact",
    title: "Contact",
    summary:
      "I am seeking new graduate roles in software engineering, full-stack development, and AI or machine learning. I am open to remote or on-site work across North America, particularly in the Greater Toronto and Greater Vancouver areas.",
  },
];

export const coursework = [
  "Large System Design",
  "Data Structures & Algorithms",
  "Applied Machine Learning",
  "Natural Language Processing",
  "Object-Oriented Programming",
  "Relational Databases & SQL",
  "Corporate Finance & Accounting",
  "Marketing Strategy & Operations",
];

export const skills: Record<string, string[]> = {
  Languages: ["Python", "Java", "C#", "TypeScript", "JavaScript", "SQL", "C++", "HTML/CSS"],
  "Frameworks and libraries": ["Spring Boot", "React", "Next.js", "PyTorch", ".NET Core", "Flask", "PySpark", "Node.js", "Playwright"],
  "Tools and platforms": ["Git & GitHub", "Azure DevOps", "Oracle SQL", "Firebase", "Linux/Unix", "Maven", "Apache Commons", "Jira"],
  Strengths: ["Distributed Systems", "Microservices", "Object-Oriented Design", "Machine Learning", "ETL Pipelines", "Agile Project Management"],
};

export const contact = {
  email: "arjunkarthik2003@gmail.com",
  phone: { href: "tel:+16475454019", text: "+1 (647) 545-4019" },
  location: "Toronto, Ontario, Canada",
  status: "US and Canada dual citizen",
  linkedin: "https://www.linkedin.com/in/arjun-karthik-a931681b4/",
  github: "https://github.com/arjunkarthik123",
};

/** Plain <a> tags skip the GitHub Pages base path, so it is added by hand. */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const resumeFile = "Arjun_Karthik_Resume_October_2026.pdf";

export const placesIn = (region: RegionId) => places.filter((p) => p.region === region);
