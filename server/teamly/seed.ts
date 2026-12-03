import { eq } from "drizzle-orm";
import {
  collaborationProfiles,
  hackathonTeams,
  peerFeedback,
  projectAchievements,
  projectMilestones,
  projectTasks,
  savedStudents,
  studyChallenges,
  studyGroupMembers,
  studyGroups,
  studyResources,
  taskComments,
  teamActivityLogs,
  teamAiConversations,
  teamAnnouncements,
  teamInvitations,
  teamJoinRequests,
  teamMembers,
  teamMessages,
  teamNotifications,
  teamProjects,
  teamlyMeta,
  teams,
} from "../../drizzle/schema";
import { getDb } from "../db";

const SEED_VERSION = "teamly_seed_v1";

function futureIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

let seedPromise: Promise<void> | null = null;

export async function ensureTeamlySeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch(err => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const existing = await db
    .select()
    .from(teamlyMeta)
    .where(eq(teamlyMeta.key, "seed_version"))
    .limit(1);

  if (existing.length > 0 && existing[0].value === SEED_VERSION) {
    return;
  }

  // 1. Seed Collaboration Profiles (Demo Mode profiles + CareerOS preset links)
  const profilesData: Array<typeof collaborationProfiles.$inferInsert> = [
    {
      studentId: "demo-aarav",
      displayName: "Aarav",
      handle: "@aarav_ai",
      avatarColor: "#0891B2",
      education: "B.Tech Computer Science (AI/ML)",
      institution: "IIT Hyderabad (Demo Profile)",
      courseBranch: "Computer Science & AI",
      academicYear: "3rd Year",
      city: "Hyderabad",
      bio: "AI/ML student focused on clinical NLP, RAG pipelines, and trustworthy healthcare assistants. Looking to ship practical multidisciplinary projects.",
      privateEmail: "aarav.demo@private.example",
      privatePhone: "+91-90000-00001",
      technicalSkills: [
        { name: "Python", category: "language", level: "Advanced", selfReported: true },
        { name: "PyTorch", category: "ai_ml", level: "Intermediate", selfReported: true },
        { name: "FastAPI", category: "framework", level: "Intermediate", selfReported: true },
        { name: "LLM & RAG Engineering", category: "ai_ml", level: "Advanced", selfReported: true },
        { name: "SQL", category: "database", level: "Intermediate", selfReported: true },
      ],
      nonTechnicalSkills: [
        { name: "Research", level: "Advanced" },
        { name: "Leadership", level: "Intermediate" },
        { name: "Problem-solving", level: "Advanced" },
        { name: "Presentation", level: "Intermediate" },
      ],
      experienceLevel: "Intermediate",
      preferredTeamSize: "3-5",
      preferredCategories: ["AI/ML", "Healthcare", "Hackathons", "Applied Research"],
      availableHoursPerWeek: 14,
      preferredWorkingDays: ["Mon", "Wed", "Fri", "Sat"],
      collaborationMode: "Hybrid",
      communicationLanguage: "English",
      leadershipPreference: "Lead",
      preferredRoles: ["AI/ML Developer", "Team Leader", "Researcher"],
      careerGoalTitle: "Applied AI / ML Engineer",
      learningObjectives: ["Production MLOps", "Healthcare Data Privacy", "System Design"],
      githubUrl: "https://github.com/demo-aarav-ai",
      linkedinUrl: "https://linkedin.com/in/demo-aarav-ai",
      completedProjectsCount: 3,
      hackathonsCount: 2,
      achievements: ["Top 10 Finalist — Campus HealthTech Buildathon (Demo)", "Published Student ML Note"],
      certificates: ["Deep Learning Specialization (Self-Reported)"],
      seekingTeam: true,
      visibilitySettings: {
        showCity: true,
        showInstitution: true,
        showPortfolioLinks: true,
        showAvailability: true,
        discoverable: true,
      },
      isDemo: true,
    },
    {
      studentId: "demo-riya",
      displayName: "Riya",
      handle: "@riya_ui",
      avatarColor: "#6366F1",
      education: "B.Tech Information Technology",
      institution: "NIT Surathkal (Demo Profile)",
      courseBranch: "Information Technology",
      academicYear: "3rd Year",
      city: "Bengaluru",
      bio: "Frontend engineer passionate about accessible React interfaces, TypeScript architecture, and turning AI models into intuitive patient-friendly web tools.",
      privateEmail: "riya.demo@private.example",
      privatePhone: "+91-90000-00002",
      technicalSkills: [
        { name: "React", category: "framework", level: "Advanced", selfReported: true },
        { name: "TypeScript", category: "language", level: "Advanced", selfReported: true },
        { name: "Tailwind CSS", category: "framework", level: "Advanced", selfReported: true },
        { name: "REST & tRPC Integration", category: "dev_tool", level: "Intermediate", selfReported: true },
        { name: "Vite", category: "dev_tool", level: "Intermediate", selfReported: true },
      ],
      nonTechnicalSkills: [
        { name: "Communication", level: "Advanced" },
        { name: "Documentation", level: "Intermediate" },
        { name: "Problem-solving", level: "Advanced" },
      ],
      experienceLevel: "Intermediate",
      preferredTeamSize: "3-5",
      preferredCategories: ["Web Development", "Healthcare", "EdTech", "AI/ML"],
      availableHoursPerWeek: 12,
      preferredWorkingDays: ["Tue", "Thu", "Sat", "Sun"],
      collaborationMode: "Remote",
      communicationLanguage: "English",
      leadershipPreference: "Co-Lead",
      preferredRoles: ["Frontend Developer", "Developer", "Documentation Lead"],
      careerGoalTitle: "Full-Stack Product Engineer",
      learningObjectives: ["Web Accessibility (WCAG)", "Backend APIs", "Testing Automation"],
      githubUrl: "https://github.com/demo-riya-frontend",
      linkedinUrl: "https://linkedin.com/in/demo-riya-frontend",
      completedProjectsCount: 4,
      hackathonsCount: 3,
      achievements: ["Best UI Engineering — Inter-College Web Sprint (Demo)"],
      certificates: ["Meta Front-End Developer Certificate (Self-Reported)"],
      seekingTeam: true,
      visibilitySettings: {
        showCity: true,
        showInstitution: true,
        showPortfolioLinks: true,
        showAvailability: true,
        discoverable: true,
      },
      isDemo: true,
    },
    {
      studentId: "demo-arjun",
      displayName: "Arjun",
      handle: "@arjun_sys",
      avatarColor: "#0EA5E9",
      education: "B.E. Computer Engineering",
      institution: "BITS Pilani (Demo Profile)",
      courseBranch: "Computer Engineering",
      academicYear: "3rd Year",
      city: "Pune",
      bio: "Backend & systems builder specializing in Node.js APIs, relational database schemas, authentication, and reliable cloud deployments.",
      privateEmail: "arjun.demo@private.example",
      privatePhone: "+91-90000-00003",
      technicalSkills: [
        { name: "Node.js", category: "framework", level: "Advanced", selfReported: true },
        { name: "PostgreSQL", category: "database", level: "Advanced", selfReported: true },
        { name: "TypeScript", category: "language", level: "Intermediate", selfReported: true },
        { name: "Docker", category: "cloud", level: "Intermediate", selfReported: true },
        { name: "Authentication & Security", category: "dev_tool", level: "Intermediate", selfReported: true },
      ],
      nonTechnicalSkills: [
        { name: "Project management", level: "Intermediate" },
        { name: "Problem-solving", level: "Advanced" },
        { name: "Documentation", level: "Intermediate" },
      ],
      experienceLevel: "Intermediate",
      preferredTeamSize: "3-5",
      preferredCategories: ["Backend Systems", "Healthcare", "FinTech", "Cloud"],
      availableHoursPerWeek: 12,
      preferredWorkingDays: ["Mon", "Tue", "Thu", "Sat"],
      collaborationMode: "Remote",
      communicationLanguage: "English",
      leadershipPreference: "Contributor",
      preferredRoles: ["Backend Developer", "Project Manager", "Developer"],
      careerGoalTitle: "Backend & Distributed Systems Engineer",
      learningObjectives: ["Kubernetes", "High-Throughput APIs", "ML Serving"],
      githubUrl: "https://github.com/demo-arjun-backend",
      linkedinUrl: "https://linkedin.com/in/demo-arjun-backend",
      completedProjectsCount: 3,
      hackathonsCount: 2,
      achievements: ["Open-Source Contributor — Express Middleware Tools (Demo)"],
      certificates: ["AWS Cloud Practitioner (Self-Reported)"],
      seekingTeam: true,
      visibilitySettings: {
        showCity: true,
        showInstitution: true,
        showPortfolioLinks: true,
        showAvailability: true,
        discoverable: true,
      },
      isDemo: true,
    },
    {
      studentId: "demo-meera",
      displayName: "Meera",
      handle: "@meera_design",
      avatarColor: "#14B8A6",
      education: "B.Des Interaction Design",
      institution: "IDC School of Design (Demo Profile)",
      courseBranch: "Interaction & UX Design",
      academicYear: "3rd Year",
      city: "Mumbai",
      bio: "Product & UX designer crafting clear patient journeys, design systems, wireframes, and usability evaluations for student tech teams.",
      privateEmail: "meera.demo@private.example",
      privatePhone: "+91-90000-00004",
      technicalSkills: [
        { name: "Figma", category: "design_tool", level: "Advanced", selfReported: true },
        { name: "Design Systems", category: "design_tool", level: "Advanced", selfReported: true },
        { name: "Prototyping & Wireframing", category: "design_tool", level: "Advanced", selfReported: true },
        { name: "HTML/CSS", category: "language", level: "Intermediate", selfReported: true },
      ],
      nonTechnicalSkills: [
        { name: "Communication", level: "Advanced" },
        { name: "Presentation", level: "Advanced" },
        { name: "Research", level: "Advanced" },
        { name: "Documentation", level: "Intermediate" },
      ],
      experienceLevel: "Intermediate",
      preferredTeamSize: "3-5",
      preferredCategories: ["Healthcare", "EdTech", "Civic Tech", "AI/ML"],
      availableHoursPerWeek: 10,
      preferredWorkingDays: ["Mon", "Wed", "Fri", "Sun"],
      collaborationMode: "Hybrid",
      communicationLanguage: "English",
      leadershipPreference: "Flexible",
      preferredRoles: ["UI/UX Designer", "Designer", "Researcher"],
      careerGoalTitle: "Product Designer (AI & HealthTech)",
      learningObjectives: ["Frontend React Basics", "Clinical Usability Testing"],
      githubUrl: "https://github.com/demo-meera-ux",
      linkedinUrl: "https://linkedin.com/in/demo-meera-ux",
      completedProjectsCount: 5,
      hackathonsCount: 2,
      achievements: ["Winner — Student Accessibility Design Challenge (Demo)"],
      certificates: ["Google UX Design Professional Certificate (Self-Reported)"],
      seekingTeam: true,
      visibilitySettings: {
        showCity: true,
        showInstitution: true,
        showPortfolioLinks: true,
        showAvailability: true,
        discoverable: true,
      },
      isDemo: true,
    },
    {
      studentId: "demo-devika",
      displayName: "Devika Nair",
      handle: "@devika_cloud",
      avatarColor: "#0284C7",
      education: "B.Tech Computer Science",
      institution: "COEP Technological University (Demo Profile)",
      courseBranch: "Computer Science",
      academicYear: "4th Year",
      city: "Pune",
      bio: "Cloud & DevOps enthusiast focused on CI/CD pipelines, Docker containers, observability, and secure API deployments for student products.",
      privateEmail: "devika.demo@private.example",
      privatePhone: "+91-90000-00005",
      technicalSkills: [
        { name: "Docker", category: "cloud", level: "Advanced", selfReported: true },
        { name: "AWS", category: "cloud", level: "Intermediate", selfReported: true },
        { name: "GitHub Actions CI/CD", category: "dev_tool", level: "Advanced", selfReported: true },
        { name: "Linux & Networking", category: "cloud", level: "Intermediate", selfReported: true },
        { name: "Python", category: "language", level: "Intermediate", selfReported: true },
      ],
      nonTechnicalSkills: [
        { name: "Documentation", level: "Advanced" },
        { name: "Problem-solving", level: "Advanced" },
        { name: "Project management", level: "Intermediate" },
      ],
      experienceLevel: "Advanced",
      preferredTeamSize: "4-6",
      preferredCategories: ["Cloud", "Healthcare", "Civic Tech", "Hackathons"],
      availableHoursPerWeek: 10,
      preferredWorkingDays: ["Tue", "Thu", "Sat"],
      collaborationMode: "Remote",
      communicationLanguage: "English",
      leadershipPreference: "Contributor",
      preferredRoles: ["DevOps / Cloud Engineer", "Backend Developer", "Documentation Lead"],
      careerGoalTitle: "Site Reliability & Cloud Engineer",
      learningObjectives: ["Kubernetes Operators", "AI Model Deployment", "Zero-Trust Security"],
      githubUrl: "https://github.com/demo-devika-cloud",
      linkedinUrl: "https://linkedin.com/in/demo-devika-cloud",
      completedProjectsCount: 4,
      hackathonsCount: 3,
      achievements: ["Built Campus Lab Auto-Deploy Pipeline (Demo)"],
      certificates: ["Docker Certified Associate Prep (Self-Reported)"],
      seekingTeam: true,
      visibilitySettings: {
        showCity: true,
        showInstitution: true,
        showPortfolioLinks: true,
        showAvailability: true,
        discoverable: true,
      },
      isDemo: true,
    },
    {
      studentId: "demo-kabir",
      displayName: "Kabir Joshi",
      handle: "@kabir_mobile",
      avatarColor: "#7C3AED",
      education: "B.Tech Electronics & CS",
      institution: "VIT Vellore (Demo Profile)",
      courseBranch: "Electronics & Computer Science",
      academicYear: "2nd Year",
      city: "Chennai",
      bio: "Mobile & cross-platform developer building React Native and Flutter apps with clean offline sync and accessible UI.",
      privateEmail: "kabir.demo@private.example",
      privatePhone: "+91-90000-00006",
      technicalSkills: [
        { name: "React Native", category: "framework", level: "Intermediate", selfReported: true },
        { name: "Flutter", category: "framework", level: "Intermediate", selfReported: true },
        { name: "TypeScript", category: "language", level: "Intermediate", selfReported: true },
        { name: "Firebase", category: "database", level: "Intermediate", selfReported: true },
      ],
      nonTechnicalSkills: [
        { name: "Communication", level: "Intermediate" },
        { name: "Problem-solving", level: "Intermediate" },
        { name: "Presentation", level: "Intermediate" },
      ],
      experienceLevel: "Beginner",
      preferredTeamSize: "3-4",
      preferredCategories: ["Mobile Apps", "Healthcare", "Sustainability", "Hackathons"],
      availableHoursPerWeek: 12,
      preferredWorkingDays: ["Mon", "Thu", "Sat", "Sun"],
      collaborationMode: "Remote",
      communicationLanguage: "English",
      leadershipPreference: "Contributor",
      preferredRoles: ["Mobile Developer", "Frontend Developer", "Contributor"],
      careerGoalTitle: "Mobile & Full-Stack Software Engineer",
      learningObjectives: ["Backend APIs", "AI SDK Integration", "Testing"],
      githubUrl: "https://github.com/demo-kabir-mobile",
      linkedinUrl: "",
      completedProjectsCount: 2,
      hackathonsCount: 1,
      achievements: ["Shipped Campus Shuttle Tracker Prototype (Demo)"],
      certificates: [],
      seekingTeam: true,
      visibilitySettings: {
        showCity: true,
        showInstitution: true,
        showPortfolioLinks: true,
        showAvailability: true,
        discoverable: true,
      },
      isDemo: true,
    },
    {
      studentId: "demo-sana",
      displayName: "Sana Siddiqui",
      handle: "@sana_data",
      avatarColor: "#0D9488",
      education: "M.Sc. Data Science",
      institution: "University of Hyderabad (Demo Profile)",
      courseBranch: "Data Science",
      academicYear: "1st Year PG",
      city: "Hyderabad",
      bio: "Data scientist specializing in evaluation benchmarks, structured analytics, Python/SQL pipelines, and domain research for healthcare & fintech.",
      privateEmail: "sana.demo@private.example",
      privatePhone: "+91-90000-00007",
      technicalSkills: [
        { name: "Python", category: "language", level: "Advanced", selfReported: true },
        { name: "SQL", category: "database", level: "Advanced", selfReported: true },
        { name: "Scikit-learn & NLP", category: "ai_ml", level: "Advanced", selfReported: true },
        { name: "Data Visualization", category: "dev_tool", level: "Intermediate", selfReported: true },
      ],
      nonTechnicalSkills: [
        { name: "Research", level: "Advanced" },
        { name: "Documentation", level: "Advanced" },
        { name: "Presentation", level: "Intermediate" },
      ],
      experienceLevel: "Advanced",
      preferredTeamSize: "3-5",
      preferredCategories: ["AI/ML", "Healthcare", "FinTech", "Applied Research"],
      availableHoursPerWeek: 10,
      preferredWorkingDays: ["Tue", "Wed", "Sat"],
      collaborationMode: "Hybrid",
      communicationLanguage: "English",
      leadershipPreference: "Co-Lead",
      preferredRoles: ["Researcher", "AI/ML Developer", "Documentation Lead"],
      careerGoalTitle: "Data Scientist & AI Evaluation Specialist",
      learningObjectives: ["Full-Stack Deployment", "React Dashboards"],
      githubUrl: "https://github.com/demo-sana-data",
      linkedinUrl: "https://linkedin.com/in/demo-sana-data",
      completedProjectsCount: 4,
      hackathonsCount: 2,
      achievements: ["Best Evaluation Methodology — Student Data Jam (Demo)"],
      certificates: ["Stanford Machine Learning (Self-Reported)"],
      seekingTeam: true,
      visibilitySettings: {
        showCity: true,
        showInstitution: true,
        showPortfolioLinks: true,
        showAvailability: true,
        discoverable: true,
      },
      isDemo: true,
    },
    {
      studentId: "acc-ug2-priya",
      displayName: "Priya Sharma",
      handle: "@priya_sharma",
      avatarColor: "#2554D9",
      education: "2nd-Year Engineering Student",
      institution: "National Institute of Technology",
      courseBranch: "Computer Science & Engineering",
      academicYear: "2nd Year",
      city: "Bengaluru",
      bio: "2nd-year CS undergrad building TypeScript/React web apps and exploring applied LLM engineering and full-stack collaboration.",
      privateEmail: "priya.sharma@careeros.local",
      privatePhone: "",
      technicalSkills: [
        { name: "TypeScript", category: "language", level: "Intermediate", selfReported: true },
        { name: "React", category: "framework", level: "Intermediate", selfReported: true },
        { name: "Node.js", category: "framework", level: "Intermediate", selfReported: true },
        { name: "Python", category: "language", level: "Intermediate", selfReported: true },
        { name: "SQL", category: "database", level: "Intermediate", selfReported: true },
      ],
      nonTechnicalSkills: [
        { name: "Communication", level: "Intermediate" },
        { name: "Problem-solving", level: "Intermediate" },
        { name: "Documentation", level: "Intermediate" },
      ],
      experienceLevel: "Intermediate",
      preferredTeamSize: "3-5",
      preferredCategories: ["AI/ML", "Web Development", "Healthcare", "Hackathons"],
      availableHoursPerWeek: 12,
      preferredWorkingDays: ["Mon", "Wed", "Fri", "Sat"],
      collaborationMode: "Remote",
      communicationLanguage: "English",
      leadershipPreference: "Flexible",
      preferredRoles: ["Frontend Developer", "Full-Stack Developer", "Developer"],
      careerGoalTitle: "Full-Stack AI Engineer",
      learningObjectives: ["Applied LLM Engineering", "System Design", "Cloud Deployment"],
      githubUrl: "https://github.com/priya-sharma-dev",
      linkedinUrl: "https://linkedin.com/in/priya-sharma-dev",
      completedProjectsCount: 2,
      hackathonsCount: 1,
      achievements: ["Built Campus Notes App"],
      certificates: [],
      seekingTeam: true,
      visibilitySettings: {
        showCity: true,
        showInstitution: true,
        showPortfolioLinks: true,
        showAvailability: true,
        discoverable: true,
      },
      isDemo: false,
    },
  ];

  for (const p of profilesData) {
    await db
      .insert(collaborationProfiles)
      .values(p)
      .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });
  }

  // 2. Seed Teams (Demo Team: AI Innovators + 3 Recruiting Teams)
  const teamsData: Array<typeof teams.$inferInsert> = [
    {
      id: "team-ai-innovators",
      name: "AI Innovators",
      description:
        "Multidisciplinary student team building accessible AI tools for patient education, symptom triage guidance, and clinical document simplification. [Demo Data]",
      avatarColor: "#0891B2",
      category: "Healthcare",
      objective:
        "Develop an AI-powered system to simplify healthcare information and improve patient assistance.",
      requiredSkills: ["Python", "React", "Node.js", "PostgreSQL", "Figma", "Docker"],
      preferredSize: 5,
      openPositions: ["DevOps / Cloud Engineer"],
      collaborationMode: "Hybrid",
      availabilityRequirement: "10-14 hrs/week",
      recruitmentStatus: "recruiting",
      ownerStudentId: "demo-aarav",
      isHackathonTeam: true,
      isDemo: true,
    },
    {
      id: "team-finsight",
      name: "FinSight Analytics",
      description:
        "Student fintech collective building transparent personal budgeting and expense anomaly alerts for college students. [Demo Data]",
      avatarColor: "#4F46E5",
      category: "FinTech",
      objective:
        "Create an explainable financial literacy & spending analytics web dashboard for university students.",
      requiredSkills: ["React", "TypeScript", "Python", "SQL", "Data Visualization"],
      preferredSize: 4,
      openPositions: ["Frontend Developer", "Data Scientist"],
      collaborationMode: "Remote",
      availabilityRequirement: "8-10 hrs/week",
      recruitmentStatus: "recruiting",
      ownerStudentId: "demo-sana",
      isHackathonTeam: false,
      isDemo: true,
    },
    {
      id: "team-greengrid",
      name: "Campus GreenGrid",
      description:
        "Building an IoT-inspired campus energy tracker and sustainability challenge app for engineering hostels. [Demo Data]",
      avatarColor: "#0D9488",
      category: "Sustainability",
      objective:
        "Help student campuses measure and reduce peak electricity and water waste through actionable dashboards.",
      requiredSkills: ["Node.js", "React Native", "Figma", "PostgreSQL"],
      preferredSize: 4,
      openPositions: ["Backend Developer", "UI/UX Designer"],
      collaborationMode: "Remote",
      availabilityRequirement: "6-10 hrs/week",
      recruitmentStatus: "recruiting",
      ownerStudentId: "demo-kabir",
      isHackathonTeam: false,
      isDemo: true,
    },
    {
      id: "team-openedu",
      name: "OpenEdu Labs",
      description:
        "Open-source peer tutoring and adaptive quiz companion for first-year computer science students. [Demo Data]",
      avatarColor: "#0284C7",
      category: "EdTech",
      objective:
        "Build collaborative study workflows with explainable AI hints for foundational CS courses.",
      requiredSkills: ["Python", "LLM & RAG Engineering", "React", "Documentation"],
      preferredSize: 4,
      openPositions: ["AI/ML Developer", "Documentation Lead"],
      collaborationMode: "Remote",
      availabilityRequirement: "8-12 hrs/week",
      recruitmentStatus: "recruiting",
      ownerStudentId: "demo-riya",
      isHackathonTeam: false,
      isDemo: true,
    },
  ];

  for (const t of teamsData) {
    await db.insert(teams).values(t).onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });
  }

  // 3. Seed Team Members
  const membersData: Array<typeof teamMembers.$inferInsert> = [
    {
      id: "tm-ai-aarav",
      teamId: "team-ai-innovators",
      studentId: "demo-aarav",
      role: "Team Owner",
      specialtyTitle: "AI/ML Developer",
      customResponsibilities: [
        "Design medical plain-language NLP pipeline",
        "Build grounded RAG retrieval & safety disclaimers",
        "Evaluate response accuracy with clinical test prompts",
      ],
    },
    {
      id: "tm-ai-riya",
      teamId: "team-ai-innovators",
      studentId: "demo-riya",
      role: "Developer",
      specialtyTitle: "Frontend Developer",
      customResponsibilities: [
        "Build responsive React + TypeScript patient assistant UI",
        "Implement accessible symptom summary cards & language switcher",
        "Integrate backend tRPC/REST endpoints",
      ],
    },
    {
      id: "tm-ai-arjun",
      teamId: "team-ai-innovators",
      studentId: "demo-arjun",
      role: "Project Manager",
      specialtyTitle: "Backend Developer",
      customResponsibilities: [
        "Design database schema for anonymized session records",
        "Build authenticated APIs and rate limiting",
        "Coordinate deployment pipeline & API docs",
      ],
    },
    {
      id: "tm-ai-meera",
      teamId: "team-ai-innovators",
      studentId: "demo-meera",
      role: "Designer",
      specialtyTitle: "UI/UX Designer",
      customResponsibilities: [
        "Prepare patient onboarding & prescription explainer wireframes",
        "Maintain accessible color contrast & component tokens",
        "Lead usability walkthroughs with student testers",
      ],
    },
    {
      id: "tm-fin-sana",
      teamId: "team-finsight",
      studentId: "demo-sana",
      role: "Team Owner",
      specialtyTitle: "Data Scientist & Lead",
      customResponsibilities: ["Build expense anomaly detection model", "Define evaluation metrics"],
    },
    {
      id: "tm-fin-arjun",
      teamId: "team-finsight",
      studentId: "demo-arjun",
      role: "Developer",
      specialtyTitle: "Backend Developer",
      customResponsibilities: ["API schema and secure CSV ingestion"],
    },
    {
      id: "tm-green-kabir",
      teamId: "team-greengrid",
      studentId: "demo-kabir",
      role: "Team Owner",
      specialtyTitle: "Mobile Developer",
      customResponsibilities: ["Cross-platform mobile telemetry client"],
    },
    {
      id: "tm-edu-riya",
      teamId: "team-openedu",
      studentId: "demo-riya",
      role: "Team Owner",
      specialtyTitle: "Frontend Architect",
      customResponsibilities: ["Interactive quiz & peer annotation interface"],
    },
  ];

  for (const m of membersData) {
    await db
      .insert(teamMembers)
      .values(m)
      .onDuplicateKeyUpdate({ set: { specialtyTitle: m.specialtyTitle } });
  }

  // 4. Seed Pending Invitations & Join Requests
  await db
    .insert(teamInvitations)
    .values([
      {
        id: "inv-demo-1",
        teamId: "team-ai-innovators",
        inviterStudentId: "demo-aarav",
        inviteeStudentId: "demo-devika",
        proposedRole: "Developer",
        message:
          "Hi Devika! We are building AI-Powered Healthcare Assistant and need a Cloud/DevOps specialist to harden our Docker deployment.",
        status: "pending",
      },
      {
        id: "inv-demo-2",
        teamId: "team-finsight",
        inviterStudentId: "demo-sana",
        inviteeStudentId: "acc-ug2-priya",
        proposedRole: "Developer",
        message:
          "Hi Priya! Your TypeScript & React skills are a strong match for our FinSight Analytics student dashboard.",
        status: "pending",
      },
      {
        id: "inv-demo-3",
        teamId: "team-openedu",
        inviterStudentId: "demo-riya",
        inviteeStudentId: "demo-aarav",
        proposedRole: "Researcher",
        message:
          "Would love your input on our RAG hint generator for first-year CS students whenever you have bandwidth!",
        status: "pending",
      },
    ])
    .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });

  await db
    .insert(teamJoinRequests)
    .values([
      {
        id: "jr-demo-1",
        teamId: "team-ai-innovators",
        applicantStudentId: "demo-sana",
        desiredRole: "Researcher",
        message:
          "I specialize in healthcare dataset evaluation and clinical NLP metrics. Happy to help validate assistant responses.",
        status: "pending",
      },
    ])
    .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });

  await db
    .insert(savedStudents)
    .values([
      {
        id: "saved-demo-1",
        ownerStudentId: "demo-aarav",
        targetStudentId: "demo-devika",
      },
    ])
    .onDuplicateKeyUpdate({ set: { targetStudentId: "demo-devika" } });

  // 5. Seed Demo Project: AI-Powered Healthcare Assistant
  await db
    .insert(teamProjects)
    .values([
      {
        id: "proj-healthcare-ai",
        teamId: "team-ai-innovators",
        name: "AI-Powered Healthcare Assistant",
        problemStatement:
          "Patients and families frequently struggle to interpret discharge summaries, lab reports, and medication schedules due to dense clinical terminology and fragmented guidance.",
        proposedSolution:
          "Build an explainable AI-powered healthcare information assistant that simplifies medical terms into plain language, structures medication checklists, and surfaces verified safety disclaimers encouraging clinician follow-up.",
        category: "Healthcare",
        techStack: ["Python", "FastAPI", "React", "TypeScript", "Node.js", "PostgreSQL", "Figma"],
        difficulty: "Intermediate",
        expectedTimeline: "6 Weeks",
        objectives: [
          "Simplify discharge summaries & lab terminology into clear reading levels",
          "Provide structured patient follow-up checklists with zero fabricated medical advice",
          "Ship an accessible, mobile-first React interface backed by secure APIs",
        ],
        deliverables: [
          "Interactive Patient Information Web App",
          "Grounded NLP Simplification API with safety guardrails",
          "Usability Study & Figma Design System",
          "Deployment Architecture & Test Suite",
        ],
        status: "In Progress",
        aiPlan: null,
        isDemo: true,
      },
      {
        id: "proj-finsight-mvp",
        teamId: "team-finsight",
        name: "Student Budget & Anomaly Tracker",
        problemStatement:
          "College students lack transparent tools to categorize monthly spending and catch subscription leaks early.",
        proposedSolution:
          "A lightweight CSV-driven dashboard with explainable spending anomaly detection and monthly savings targets.",
        category: "FinTech",
        techStack: ["React", "TypeScript", "Python", "SQL"],
        difficulty: "Beginner",
        expectedTimeline: "4 Weeks",
        objectives: ["Automated expense categorization", "Explainable anomaly alerts"],
        deliverables: ["CSV Importer", "Interactive Spending Analytics Dashboard"],
        status: "Planning",
        aiPlan: null,
        isDemo: true,
      },
    ])
    .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });

  // 6. Seed Project Milestones
  await db
    .insert(projectMilestones)
    .values([
      {
        id: "ms-hc-1",
        projectId: "proj-healthcare-ai",
        title: "UX Wireframes & Patient Journey Sign-off",
        description: "Complete core wireframes for lab report simplifier and medication schedule view.",
        dueDateIso: futureIso(-2),
        completed: true,
      },
      {
        id: "ms-hc-2",
        projectId: "proj-healthcare-ai",
        title: "API Contract & Anonymized Storage Schema",
        description: "Finalize REST/tRPC schemas, authentication middleware, and PostgreSQL tables.",
        dueDateIso: futureIso(4),
        completed: true,
      },
      {
        id: "ms-hc-3",
        projectId: "proj-healthcare-ai",
        title: "AI Simplification Pipeline & Safety Guardrails",
        description: "Integrate Gemini structured JSON output with mandatory clinical disclaimer checks.",
        dueDateIso: futureIso(9),
        completed: false,
      },
      {
        id: "ms-hc-4",
        projectId: "proj-healthcare-ai",
        title: "End-to-End Prototype & Hackathon Demo Deck",
        description: "Connect React UI with live APIs, run accessibility checks, and finalize pitch deck.",
        dueDateIso: futureIso(16),
        completed: false,
      },
    ])
    .onDuplicateKeyUpdate({ set: { title: "UX Wireframes & Patient Journey Sign-off" } });

  // 7. Seed Kanban Tasks across all 5 columns
  const tasksData: Array<typeof projectTasks.$inferInsert> = [
    {
      id: "task-hc-1",
      projectId: "proj-healthcare-ai",
      teamId: "team-ai-innovators",
      title: "Design patient dashboard & discharge summary wireframes",
      description:
        "Create high-contrast Figma frames for mobile & desktop patient guidance with clear disclaimer banners.",
      assigneeStudentId: "demo-meera",
      priority: "high",
      status: "completed",
      dueDateIso: futureIso(-3),
      estimatedHours: 6,
      tags: ["UI/UX", "Figma", "Accessibility"],
      dependencyTaskIds: [],
      attachments: [],
      position: 0,
      createdByStudentId: "demo-aarav",
    },
    {
      id: "task-hc-2",
      projectId: "proj-healthcare-ai",
      teamId: "team-ai-innovators",
      title: "Design PostgreSQL schema & session authentication APIs",
      description:
        "Implement user sessions, anonymized document records, and role-based route protection.",
      assigneeStudentId: "demo-arjun",
      priority: "high",
      status: "completed",
      dueDateIso: futureIso(-1),
      estimatedHours: 8,
      tags: ["Backend", "Database", "Auth"],
      dependencyTaskIds: [],
      attachments: [],
      position: 1,
      createdByStudentId: "demo-arjun",
    },
    {
      id: "task-hc-3",
      projectId: "proj-healthcare-ai",
      teamId: "team-ai-innovators",
      title: "Build medical jargon simplification prompt & JSON validator",
      description:
        "Use structured JSON schema output so every simplified explanation includes plain-English meaning, questions for doctor, and safety notice.",
      assigneeStudentId: "demo-aarav",
      priority: "urgent",
      status: "in_progress",
      dueDateIso: futureIso(3),
      estimatedHours: 7,
      tags: ["AI/ML", "Python", "Safety"],
      dependencyTaskIds: ["task-hc-2"],
      attachments: [],
      position: 0,
      createdByStudentId: "demo-aarav",
    },
    {
      id: "task-hc-4",
      projectId: "proj-healthcare-ai",
      teamId: "team-ai-innovators",
      title: "Implement responsive React simplifier interface & API hooks",
      description:
        "Connect the upload/paste summary form to the backend endpoint and display structured patient cards.",
      assigneeStudentId: "demo-riya",
      priority: "high",
      status: "in_progress",
      dueDateIso: futureIso(5),
      estimatedHours: 8,
      tags: ["Frontend", "React", "TypeScript"],
      dependencyTaskIds: ["task-hc-1", "task-hc-2"],
      attachments: [],
      position: 1,
      createdByStudentId: "demo-riya",
    },
    {
      id: "task-hc-5",
      projectId: "proj-healthcare-ai",
      teamId: "team-ai-innovators",
      title: "Review medication reminder component contrast & keyboard nav",
      description:
        "Verify WCAG AA contrast ratios and screen-reader labels on interactive checklist controls.",
      assigneeStudentId: "demo-meera",
      priority: "medium",
      status: "in_review",
      dueDateIso: futureIso(4),
      estimatedHours: 4,
      tags: ["Design Review", "Accessibility"],
      dependencyTaskIds: ["task-hc-1"],
      attachments: [],
      position: 0,
      createdByStudentId: "demo-meera",
    },
    {
      id: "task-hc-6",
      projectId: "proj-healthcare-ai",
      teamId: "team-ai-innovators",
      title: "Add API rate limiting & input sanitization middleware",
      description:
        "Protect AI simplification endpoints against abusive request spikes and oversized payloads.",
      assigneeStudentId: "demo-arjun",
      priority: "medium",
      status: "todo",
      dueDateIso: futureIso(7),
      estimatedHours: 5,
      tags: ["Backend", "Security"],
      dependencyTaskIds: ["task-hc-2"],
      attachments: [],
      position: 0,
      createdByStudentId: "demo-arjun",
    },
    {
      id: "task-hc-7",
      projectId: "proj-healthcare-ai",
      teamId: "team-ai-innovators",
      title: "Prepare multilingual plain-language glossary benchmark",
      description:
        "Curate 25 anonymized sample clinical notes to evaluate simplification clarity and readability.",
      assigneeStudentId: "demo-aarav",
      priority: "low",
      status: "backlog",
      dueDateIso: futureIso(12),
      estimatedHours: 5,
      tags: ["Evaluation", "NLP"],
      dependencyTaskIds: ["task-hc-3"],
      attachments: [],
      position: 0,
      createdByStudentId: "demo-aarav",
    },
  ];

  for (const task of tasksData) {
    await db
      .insert(projectTasks)
      .values(task)
      .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });
  }

  // 8. Seed Task Comments
  await db
    .insert(taskComments)
    .values([
      {
        id: "tc-hc-1",
        taskId: "task-hc-3",
        authorStudentId: "demo-riya",
        content:
          "Once the JSON response shape is frozen, I can bind the doctor-questions list directly into the React card component.",
      },
      {
        id: "tc-hc-2",
        taskId: "task-hc-3",
        authorStudentId: "demo-aarav",
        content:
          "Great — keeping fields strictly typed: plainSummary, keyTerms[], medicationChecklist[], questionsForDoctor[], and safetyDisclaimer.",
      },
      {
        id: "tc-hc-3",
        taskId: "task-hc-5",
        authorStudentId: "demo-meera",
        content:
          "Updated badge contrast to >= 7:1 in both light and dark themes. Ready for final sign-off.",
      },
    ])
    .onDuplicateKeyUpdate({ set: { content: "Ready for final sign-off." } });

  // 9. Seed Team Announcements & Messages
  await db
    .insert(teamAnnouncements)
    .values([
      {
        id: "ann-hc-1",
        teamId: "team-ai-innovators",
        authorStudentId: "demo-aarav",
        title: "Sprint 2 Checkpoint — API + UI Integration Freeze on Friday",
        content:
          "Let's finalize the simplification JSON schema by Wednesday evening so Riya and Arjun can complete end-to-end integration ahead of our Smart India Hackathon readiness review.",
        pinned: true,
      },
    ])
    .onDuplicateKeyUpdate({ set: { pinned: true } });

  await db
    .insert(teamMessages)
    .values([
      {
        id: "msg-hc-1",
        teamId: "team-ai-innovators",
        channelName: "general",
        authorStudentId: "demo-arjun",
        parentMessageId: null,
        content:
          "Backend auth and anonymized session endpoints are merged! @riya_ui the OpenAPI/tRPC contract is ready to consume.",
        mentions: ["demo-riya"],
        reactions: { "🚀": ["demo-aarav", "demo-riya"], "🙌": ["demo-meera"] },
        readByStudentIds: ["demo-arjun", "demo-aarav", "demo-riya", "demo-meera"],
      },
      {
        id: "msg-hc-2",
        teamId: "team-ai-innovators",
        channelName: "general",
        authorStudentId: "demo-riya",
        parentMessageId: "msg-hc-1",
        content:
          "Awesome! Wiring up the patient simplifier cards now — should have a working PR tonight.",
        mentions: ["demo-arjun"],
        reactions: { "✅": ["demo-arjun"] },
        readByStudentIds: ["demo-riya", "demo-arjun", "demo-aarav"],
      },
      {
        id: "msg-hc-3",
        teamId: "team-ai-innovators",
        channelName: "architecture",
        authorStudentId: "demo-meera",
        parentMessageId: null,
        content:
          "Uploaded the updated accessibility palette and safety disclaimer hierarchy so patients clearly see this is informational support, not diagnosis.",
        mentions: ["demo-aarav", "demo-riya"],
        reactions: { "💡": ["demo-aarav"] },
        readByStudentIds: ["demo-meera", "demo-aarav"],
      },
    ])
    .onDuplicateKeyUpdate({ set: { channelName: "general" } });

  // 10. Seed Notifications & Activity Logs
  await db
    .insert(teamNotifications)
    .values([
      {
        id: "tn-demo-1",
        recipientStudentId: "demo-aarav",
        teamId: "team-ai-innovators",
        type: "announcement",
        title: "New Join Request on AI Innovators",
        message: "Sana Siddiqui requested to join as Researcher (NLP evaluation specialist).",
        linkRoute: "/teamly/teams",
        isRead: false,
      },
      {
        id: "tn-demo-2",
        recipientStudentId: "demo-aarav",
        teamId: "team-ai-innovators",
        type: "task_comment",
        title: "Riya commented on your task",
        message: "Build medical jargon simplification prompt & JSON validator",
        linkRoute: "/teamly/workspace/proj-healthcare-ai",
        isRead: false,
      },
      {
        id: "tn-demo-3",
        recipientStudentId: "acc-ug2-priya",
        teamId: "team-finsight",
        type: "invitation",
        title: "Team Invitation: FinSight Analytics",
        message: "Sana Siddiqui invited you to join FinSight Analytics as Developer.",
        linkRoute: "/teamly",
        isRead: false,
      },
    ])
    .onDuplicateKeyUpdate({ set: { isRead: false } });

  await db
    .insert(teamActivityLogs)
    .values([
      {
        id: "act-demo-1",
        teamId: "team-ai-innovators",
        projectId: "proj-healthcare-ai",
        actorStudentId: "demo-meera",
        actionType: "task_completed",
        summary: "Completed task: Design patient dashboard & discharge summary wireframes",
      },
      {
        id: "act-demo-2",
        teamId: "team-ai-innovators",
        projectId: "proj-healthcare-ai",
        actorStudentId: "demo-arjun",
        actionType: "milestone_achieved",
        summary: "Milestone achieved: API Contract & Anonymized Storage Schema",
      },
      {
        id: "act-demo-3",
        teamId: "team-ai-innovators",
        projectId: "proj-healthcare-ai",
        actorStudentId: "demo-aarav",
        actionType: "announcement_published",
        summary: "Pinned announcement: Sprint 2 Checkpoint — API + UI Integration Freeze on Friday",
      },
      {
        id: "act-demo-4",
        teamId: "team-ai-innovators",
        projectId: "proj-healthcare-ai",
        actorStudentId: "demo-riya",
        actionType: "project_updated",
        summary: "Moved React simplifier interface task to In Progress",
      },
    ])
    .onDuplicateKeyUpdate({ set: { actionType: "project_updated" } });

  // 11. Seed Hackathon Team (linked to CareerizOS Smart India Hackathon opportunity)
  await db
    .insert(hackathonTeams)
    .values([
      {
        id: "hack-demo-sih",
        teamId: "team-ai-innovators",
        projectId: "proj-healthcare-ai",
        opportunityId: "opp-sih-2027",
        hackathonName: "Smart India Hackathon (SIH) — Software Edition",
        organizer: "Ministry of Education Innovation Cell",
        eventDateIso: futureIso(26),
        registrationDeadlineIso: futureIso(12),
        eligibility: "Undergraduate & Diploma students; college SPOC nomination.",
        teamSizeRequirement: "4-6 members",
        problemStatement:
          "AI-powered multilingual patient literacy and discharge summary assistant for rural & urban outpatient clinics.",
        officialUrl: "https://www.sih.gov.in",
        verificationStatus: "verified",
        recruitmentPost:
          "Looking for a Cloud/DevOps student or Data Evaluation researcher to round out our healthcare AI team for SIH.",
        registrationProgress: "registered",
        checklist: [
          { key: "members_finalized", label: "Team members finalized", completed: true },
          { key: "roles_assigned", label: "Roles assigned", completed: true },
          { key: "problem_selected", label: "Problem statement selected", completed: true },
          { key: "idea_prepared", label: "Project idea prepared", completed: true },
          { key: "repo_created", label: "Repository created", completed: true },
          { key: "prototype_started", label: "Initial prototype started", completed: true },
          { key: "presentation_assigned", label: "Presentation assigned", completed: false },
          { key: "deadline_recorded", label: "Submission deadline recorded", completed: true },
        ],
        isDemo: true,
      },
    ])
    .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });

  // 12. Seed Collaborative Study Groups
  const groupsData: Array<typeof studyGroups.$inferInsert> = [
    {
      id: "sg-dsa-sprint",
      name: "DSA Pattern Mastery Circle",
      topicCategory: "Data Structures & Algorithms",
      description:
        "Weekly peer problem-solving on Graphs, Dynamic Programming, and Sliding Window patterns with code walkthroughs. [Demo Data]",
      weeklyTarget: "Solve 6 curated medium problems & review 2 peer solutions",
      collaborationMode: "Remote",
      creatorStudentId: "demo-arjun",
      aiStudyPlan: null,
      isDemo: true,
    },
    {
      id: "sg-applied-ai",
      name: "Applied AI & Healthcare NLP Lab",
      topicCategory: "Artificial Intelligence",
      description:
        "Hands-on study group reading RAG papers, structured LLM outputs, and evaluation harnesses. [Demo Data]",
      weeklyTarget: "Reproduce 1 retrieval pipeline & peer-review 1 evaluation notebook",
      collaborationMode: "Hybrid",
      creatorStudentId: "demo-aarav",
      aiStudyPlan: null,
      isDemo: true,
    },
    {
      id: "sg-web-builders",
      name: "Modern React & TypeScript Builders",
      topicCategory: "Web Development",
      description:
        "Frontend architecture, accessible components, state design, and API integration sprints. [Demo Data]",
      weeklyTarget: "Build 1 accessible UI pattern & review teammate PRs",
      collaborationMode: "Remote",
      creatorStudentId: "demo-riya",
      aiStudyPlan: null,
      isDemo: true,
    },
    {
      id: "sg-interview-prep",
      name: "SDE & ML Interview Readiness Pod",
      topicCategory: "Interview Preparation",
      description:
        "Mock system design rounds, behavioral STAR storytelling, and project architecture defenses. [Demo Data]",
      weeklyTarget: "Complete 1 timed peer mock interview per week",
      collaborationMode: "Remote",
      creatorStudentId: "demo-devika",
      aiStudyPlan: null,
      isDemo: true,
    },
  ];

  for (const g of groupsData) {
    await db.insert(studyGroups).values(g).onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });
  }

  await db
    .insert(studyGroupMembers)
    .values([
      { id: "sgm-1", groupId: "sg-applied-ai", studentId: "demo-aarav", role: "Lead", weeklyProgressPct: 85 },
      { id: "sgm-2", groupId: "sg-applied-ai", studentId: "demo-sana", role: "Member", weeklyProgressPct: 75 },
      { id: "sgm-3", groupId: "sg-applied-ai", studentId: "acc-ug2-priya", role: "Member", weeklyProgressPct: 60 },
      { id: "sgm-4", groupId: "sg-dsa-sprint", studentId: "demo-arjun", role: "Lead", weeklyProgressPct: 80 },
      { id: "sgm-5", groupId: "sg-dsa-sprint", studentId: "demo-riya", role: "Member", weeklyProgressPct: 70 },
      { id: "sgm-6", groupId: "sg-web-builders", studentId: "demo-riya", role: "Lead", weeklyProgressPct: 90 },
      { id: "sgm-7", groupId: "sg-web-builders", studentId: "demo-meera", role: "Member", weeklyProgressPct: 65 },
      { id: "sgm-8", groupId: "sg-interview-prep", studentId: "demo-devika", role: "Lead", weeklyProgressPct: 70 },
    ])
    .onDuplicateKeyUpdate({ set: { weeklyProgressPct: 75 } });

  await db
    .insert(studyChallenges)
    .values([
      {
        id: "sc-1",
        groupId: "sg-applied-ai",
        title: "Build a strict JSON-schema clinical term simplifier",
        description:
          "Prompt an LLM to output plain-English definitions with zero ungrounded claims and validate with Zod.",
        difficulty: "Intermediate",
        dueDateIso: futureIso(5),
        completedByStudentIds: ["demo-aarav"],
      },
      {
        id: "sc-2",
        groupId: "sg-dsa-sprint",
        title: "Graph Shortest Path & Topological Sort Pack (5 problems)",
        description: "Complete Dijkstra, Kahn's algorithm, and Course Schedule II with complexity notes.",
        difficulty: "Intermediate",
        dueDateIso: futureIso(6),
        completedByStudentIds: ["demo-arjun"],
      },
      {
        id: "sc-3",
        groupId: "sg-web-builders",
        title: "Accessible Keyboard-Navigable Kanban Card Component",
        description: "Implement drag-and-drop plus full keyboard status switching with ARIA labels.",
        difficulty: "Intermediate",
        dueDateIso: futureIso(4),
        completedByStudentIds: ["demo-riya"],
      },
    ])
    .onDuplicateKeyUpdate({ set: { difficulty: "Intermediate" } });

  await db
    .insert(studyResources)
    .values([
      {
        id: "sr-1",
        groupId: "sg-applied-ai",
        authorStudentId: "demo-aarav",
        title: "Evaluation Rubric Template for Grounded RAG Assistants",
        resourceType: "notes",
        urlOrContent:
          "Check every output across 3 axes: Faithfulness (no fabricated facts), Readability (<= Grade 8 level), and Safety Disclaimer presence.",
        peerReviews: [
          {
            authorStudentId: "demo-sana",
            authorName: "Sana Siddiqui",
            note: "Super clear rubric — added a section for edge-case medication dosages.",
            createdAtIso: futureIso(-1),
          },
        ],
      },
      {
        id: "sr-2",
        groupId: "sg-web-builders",
        authorStudentId: "demo-riya",
        title: "WCAG AA Contrast & Focus Ring Quick Checklist",
        resourceType: "notes",
        urlOrContent:
          "Ensure 4.5:1 contrast for body text, visible focus outlines on keyboard tab, and descriptive aria-labels on icon-only buttons.",
        peerReviews: [],
      },
    ])
    .onDuplicateKeyUpdate({ set: { resourceType: "notes" } });

  // 13. Seed Constructive Peer Feedback & Pending Career Sync Achievements
  await db
    .insert(peerFeedback)
    .values([
      {
        id: "pf-demo-1",
        projectId: "proj-healthcare-ai",
        teamId: "team-ai-innovators",
        fromStudentId: "demo-riya",
        toStudentId: "demo-aarav",
        technical: 5,
        collaboration: 5,
        communication: 4,
        reliability: 5,
        problemSolving: 5,
        comment:
          "Aarav structured the JSON response contract early and proactively documented safety guardrails so frontend integration was smooth.",
      },
      {
        id: "pf-demo-2",
        projectId: "proj-healthcare-ai",
        teamId: "team-ai-innovators",
        fromStudentId: "demo-aarav",
        toStudentId: "demo-arjun",
        technical: 5,
        collaboration: 5,
        communication: 5,
        reliability: 5,
        problemSolving: 5,
        comment:
          "Arjun shipped clean database schemas and API auth ahead of schedule and unblocked the rest of the team quickly.",
      },
      {
        id: "pf-demo-3",
        projectId: "proj-healthcare-ai",
        teamId: "team-ai-innovators",
        fromStudentId: "demo-arjun",
        toStudentId: "demo-meera",
        technical: 5,
        collaboration: 5,
        communication: 5,
        reliability: 5,
        problemSolving: 4,
        comment:
          "Meera's Figma wireframes and accessibility contrast pass gave the entire project a cohesive, trustworthy medical UI.",
      },
    ])
    .onDuplicateKeyUpdate({ set: { reliability: 5 } });

  await db
    .insert(projectAchievements)
    .values([
      {
        id: "ach-demo-aarav",
        studentId: "demo-aarav",
        projectId: "proj-healthcare-ai",
        teamId: "team-ai-innovators",
        projectName: "AI-Powered Healthcare Assistant",
        roleTitle: "AI/ML Developer & Team Owner",
        completedTasks: [
          "Medical jargon simplification prompt & strict JSON schema design",
          "Clinical safety disclaimer & non-diagnosis guardrail architecture",
        ],
        approvedDeliverables: [
          "Grounded NLP Simplification Pipeline Specification",
          "Smart India Hackathon Team Architecture Brief",
        ],
        demonstratedSkills: ["Python", "LLM & RAG Engineering", "FastAPI", "Team Leadership"],
        recommendationText:
          "You have demonstrated practical AI/ML engineering and collaborative leadership on AI-Powered Healthcare Assistant. Review and approve to add this project and self-reported skill evidence to your CareerizOS portfolio.",
        approvalStatus: "pending_review",
        syncedToCareerOS: false,
        syncedAtIso: null,
      },
      {
        id: "ach-demo-arjun",
        studentId: "demo-arjun",
        projectId: "proj-healthcare-ai",
        teamId: "team-ai-innovators",
        projectName: "AI-Powered Healthcare Assistant",
        roleTitle: "Backend Developer",
        completedTasks: [
          "Design PostgreSQL schema & session authentication APIs",
          "API Contract & Anonymized Storage Schema milestone",
        ],
        approvedDeliverables: [
          "Anonymized Patient Session Schema",
          "Authenticated REST/tRPC Backend Endpoints",
        ],
        demonstratedSkills: ["Node.js", "PostgreSQL", "API Development", "Authentication & Security"],
        recommendationText:
          "You have demonstrated practical backend development experience through this collaborative project. Consider approving API development, database design, and authentication for your CareerizOS project portfolio.",
      approvalStatus: "pending_review",
      syncedToCareerOS: false,
      syncedAtIso: null,
    },
  ])
    .onDuplicateKeyUpdate({ set: { syncedToCareerOS: false } });

  await db
    .insert(teamAiConversations)
    .values([
      {
        id: "taic-ai-innovators",
        teamId: "team-ai-innovators",
        projectId: "proj-healthcare-ai",
        messages: [
          {
            id: "taim-welcome-1",
            role: "assistant",
            content:
              "Hello AI Innovators! I'm your Team AI Agent grounded in your live project (**AI-Powered Healthcare Assistant**), team roster (Aarav, Riya, Arjun, Meera), Kanban tasks, and milestones. Ask me to analyze skill gaps, break features into tasks, detect blockers, draft a hackathon checklist, or generate a weekly team report.",
            reasoning:
              "Initialized with live team members, 7 tracked tasks (2 completed, 2 in progress, 1 in review, 1 to do, 1 backlog), and 4 milestones.",
            provider: "careeros-grounded-engine-v1",
            timestampIso: new Date().toISOString(),
          },
        ],
      },
    ])
    .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });

  // Mark seed complete only after all inserts succeed
  await db
    .insert(teamlyMeta)
    .values({ key: "seed_version", value: SEED_VERSION })
    .onDuplicateKeyUpdate({ set: { value: SEED_VERSION } });
}
