import type { AccountSnapshot, DiscoverAssessment, InterviewMode } from "../../shared/careeros";
import type {
  AgentReplyOutput,
  DiscoverCareerOutput,
  IdentityOutput,
  InterviewEvalOutput,
  InterviewQuestionOutput,
  ProjectBlueprintOutput,
  RoadmapOutput,
  StudyPlanOutput,
  WeeklyPlanOutput,
} from "./schemas";

function topSkillGaps(snapshot: AccountSnapshot) {
  const skillMap = new Map(snapshot.skills.map(s => [s.name.toLowerCase(), s.level]));
  return snapshot.requiredSkills
    .map(req => {
      const current = skillMap.get(req.name.toLowerCase()) ?? 0;
      return { ...req, skillName: req.name, current, gap: Math.max(0, req.targetLevel - current) };
    })
    .sort((a, b) => b.gap - a.gap);
}

export function fallbackDiscoverCareers(
  assessment: DiscoverAssessment,
  snapshot: AccountSnapshot
): DiscoverCareerOutput {
  const subjects = assessment.favoriteSubjects.join(", ") || "Mathematics & Computer Science";
  const interests = assessment.interests.join(", ") || "Problem Solving & Technology";
  const strengths = assessment.strengths.join(", ") || "Analytical Thinking";

  if (assessment.stage === "class_10" || assessment.stage === "class_11_12") {
    return {
      summary: `Based on your ${snapshot.stageLabel} profile, favorite subjects (${subjects}), and ${assessment.workStyle} style, Science with Computer Science or Interdisciplinary Design-Engineering tracks offer the strongest launchpad without prematurely narrowing options.`,
      recommendations: [
        {
          id: "career-ai-robotics-stream",
          title: "AI & Robotics Systems Engineer",
          streamOrTrack: "Science (PCM + Computer Science)",
          matchScore: 93,
          whyThisFits: `Directly connects your enjoyment of ${subjects} and strengths in ${strengths} with hands-on building in ${interests}. Taking PCM + CS keeps engineering, AI, and research universities wide open.`,
          salaryOutlook: "₹10–24 LPA entry-to-mid (India) / $95k–$155k (Global)",
          growthOutlook: "Very High (+24% 10-year demand across automation & AI)",
          dayInLife: "Designing sensor-driven prototypes, writing Python control logic, and testing intelligent systems with real hardware or simulations.",
          recommendedDegrees: ["B.Tech Computer Science & AI", "B.Tech Robotics & Automation", "B.S. Data Science"],
          requiredSkills: [
            { name: "Python Fundamentals", targetLevel: 70, priority: "critical", category: "technical" },
            { name: "Mathematics & Logic", targetLevel: 80, priority: "critical", category: "core" },
            { name: "Electronics & Sensors", targetLevel: 60, priority: "important", category: "technical" },
            { name: "Problem Decomposition", targetLevel: 75, priority: "important", category: "core" },
          ],
        },
        {
          id: "career-product-design-tech",
          title: "Human-Centered Product Designer & Creative Technologist",
          streamOrTrack: "PCM / Humanities + Design (UCEED / NID Track)",
          matchScore: 86,
          whyThisFits: `Matches your ${assessment.workStyle} inclination and curiosity in ${interests}, blending visual problem solving with interactive software prototypes.`,
          salaryOutlook: "₹8–18 LPA entry-to-mid / $85k–$140k (Global)",
          growthOutlook: "Strong (+16% growth in AI-native product interfaces)",
          dayInLife: "Sketching user flows, testing interactive prototypes with real users, and collaborating with engineers to ship intuitive apps.",
          recommendedDegrees: ["B.Des Interaction Design (IIT UCEED)", "B.Tech CS + Design"],
          requiredSkills: [
            { name: "UI/UX Prototyping", targetLevel: 70, priority: "critical", category: "tools" },
            { name: "Visual Communication", targetLevel: 75, priority: "critical", category: "core" },
            { name: "HTML/CSS Basics", targetLevel: 65, priority: "important", category: "technical" },
            { name: "User Research", targetLevel: 65, priority: "helpful", category: "soft" },
          ],
        },
        {
          id: "career-quant-fintech-stream",
          title: "Quantitative Analyst & Financial Systems Builder",
          streamOrTrack: "Commerce with Applied Mathematics or PCM + Economics",
          matchScore: 81,
          whyThisFits: `Leverages your strengths in ${strengths} and structured thinking across ${subjects} toward data-driven decision making and algorithmic modeling.`,
          salaryOutlook: "₹12–28 LPA entry-to-mid / $105k–$170k (Global)",
          growthOutlook: "High (+18% growth in fintech & quantitative risk)",
          dayInLife: "Analyzing datasets, modeling economic probabilities in Python/spreadsheets, and presenting evidence-backed recommendations.",
          recommendedDegrees: ["B.Sc Economics & Data Science", "B.Tech Mathematics & Computing"],
          requiredSkills: [
            { name: "Mathematics & Logic", targetLevel: 85, priority: "critical", category: "core" },
            { name: "Python Fundamentals", targetLevel: 70, priority: "important", category: "technical" },
            { name: "Data Storytelling", targetLevel: 70, priority: "important", category: "soft" },
            { name: "Spreadsheet Modeling", targetLevel: 75, priority: "helpful", category: "tools" },
          ],
        },
      ],
    };
  }

  return {
    summary: `Tailored for ${snapshot.name} (${snapshot.stageLabel}): combining your current strengths (${strengths}), ${assessment.workStyle} style, and focus on ${interests} points to high-leverage engineering tracks where shipped projects accelerate hiring.`,
    recommendations: [
      {
        id: "career-fullstack-ai-eng",
        title: "Full-Stack AI Software Engineer",
        streamOrTrack: "Product Engineering & Applied AI",
        matchScore: 94,
        whyThisFits: `Builds directly on your ${subjects} foundation and ${assessment.workStyle} style. With ${assessment.weeklyHours} hrs/week available, shipping full-stack apps with structured LLM workflows quickly differentiates your portfolio.`,
        salaryOutlook: "₹12–28 LPA (India) / $115k–$175k (Global)",
        growthOutlook: "Very High (+26% hiring velocity for AI-capable product engineers)",
        dayInLife: "Building responsive TypeScript frontends, designing resilient backend APIs, evaluating structured AI outputs, and monitoring latency.",
        recommendedDegrees: ["B.Tech Computer Science", "B.E. Software Engineering"],
        requiredSkills: [
          { name: "TypeScript & React", targetLevel: 85, priority: "critical", category: "technical" },
          { name: "Node.js & REST/tRPC APIs", targetLevel: 80, priority: "critical", category: "technical" },
          { name: "Data Structures & Algorithms", targetLevel: 80, priority: "important", category: "core" },
          { name: "Applied LLM Engineering", targetLevel: 75, priority: "important", category: "technical" },
          { name: "SQL & Data Modeling", targetLevel: 75, priority: "important", category: "tools" },
        ],
      },
      {
        id: "career-ml-backend-eng",
        title: "Machine Learning & Backend Platform Engineer",
        streamOrTrack: "Systems, Data Pipelines & ML Infrastructure",
        matchScore: 89,
        whyThisFits: `Matches your analytical edge in ${strengths} and interest in ${interests}, focusing on scalable inference services, data pipelines, and reliable production backends.`,
        salaryOutlook: "₹14–32 LPA (India) / $125k–$190k (Global)",
        growthOutlook: "Very High (+23% across cloud & AI infrastructure)",
        dayInLife: "Optimizing model serving APIs, benchmarking latency and accuracy, building evaluation harnesses, and deploying containerized services.",
        recommendedDegrees: ["B.Tech CS / ECE", "M.S. Machine Learning Systems"],
        requiredSkills: [
          { name: "Python", targetLevel: 85, priority: "critical", category: "technical" },
          { name: "Machine Learning Systems", targetLevel: 80, priority: "critical", category: "technical" },
          { name: "System Design", targetLevel: 75, priority: "critical", category: "core" },
          { name: "SQL & Data Modeling", targetLevel: 75, priority: "important", category: "tools" },
          { name: "Docker & Cloud Deployment", targetLevel: 70, priority: "important", category: "tools" },
        ],
      },
      {
        id: "career-devrel-solutions",
        title: "Developer Solutions & Product Engineer",
        streamOrTrack: "Technical Architecture & Customer Engineering",
        matchScore: 83,
        whyThisFits: `Capitalizes on your strengths in ${strengths} alongside clear communication—ideal if you enjoy rapid prototyping, technical writing, and solving real-world integration problems.`,
        salaryOutlook: "₹11–24 LPA (India) / $105k–$160k (Global)",
        growthOutlook: "High (+19% across developer-tool and SaaS startups)",
        dayInLife: "Architecting reference integrations, building live technical demos, writing SDK documentation, and guiding customer engineering teams.",
        recommendedDegrees: ["B.Tech CS / IT", "B.E. Electronics & Computing"],
        requiredSkills: [
          { name: "TypeScript & React", targetLevel: 80, priority: "critical", category: "technical" },
          { name: "Node.js & REST/tRPC APIs", targetLevel: 75, priority: "critical", category: "technical" },
          { name: "Technical Writing", targetLevel: 80, priority: "important", category: "soft" },
          { name: "System Design", targetLevel: 70, priority: "helpful", category: "core" },
        ],
      },
    ],
  };
}

export function fallbackGenerateRoadmap(snapshot: AccountSnapshot): RoadmapOutput {
  const gaps = topSkillGaps(snapshot);
  const gap1 = gaps[0]?.skillName || "Core Technical Foundations";
  const gap2 = gaps[1]?.skillName || "Applied Project Architecture";
  const gap3 = gaps[2]?.skillName || "System Design & Evaluation";

  return {
    rationale: `Generated for ${snapshot.name} (${snapshot.stageLabel}) targeting ${snapshot.activeCareerTitle}. Prioritizes your largest verified skill gaps (${gap1}, ${gap2}) before scaling to portfolio proof and interviews.`,
    milestones: [
      {
        id: `rm-${Date.now()}-1`,
        phase: "short_term",
        title: `Close core fundamentals gap in ${gap1}`,
        description: `Complete structured drills and mini-assessments to push ${gap1} past target readiness for ${snapshot.activeCareerTitle}.`,
        timeline: "Weeks 1–3",
        priority: "high",
        linkedSkill: gap1,
        deliverable: `3 solved applied exercises + passing knowledge check in ${gap1}`,
      },
      {
        id: `rm-${Date.now()}-2`,
        phase: "short_term",
        title: `Build foundational mini-prototype using ${gap2}`,
        description: `Ship a scoped, documented working prototype applying ${gap2} cleanly with version control.`,
        timeline: "Weeks 4–6",
        priority: "high",
        linkedSkill: gap2,
        deliverable: "Public repository with architecture diagram and setup README",
      },
      {
        id: `rm-${Date.now()}-3`,
        phase: "short_term",
        title: "Audit and publish grounded Professional Identity",
        description: "Align resume summary, LinkedIn headline, and portfolio pitch strictly to verified skills and shipped deliverables.",
        timeline: "Weeks 7–8",
        priority: "medium",
        linkedSkill: gap1,
        deliverable: "Reviewed 1-page resume summary & updated portfolio pitch",
      },
      {
        id: `rm-${Date.now()}-4`,
        phase: "mid_term",
        title: `Ship flagship capstone project for ${snapshot.activeCareerTitle}`,
        description: `Design, build, test, and deploy an end-to-end showcase project combining ${gap1} and ${gap2}.`,
        timeline: "Months 3–5",
        priority: "high",
        linkedSkill: gap2,
        deliverable: "Live deployed capstone + technical write-up + demo walkthrough",
      },
      {
        id: `rm-${Date.now()}-5`,
        phase: "mid_term",
        title: `Participate in a stage-aligned Hackathon or Competition`,
        description: "Apply rapid execution under real deadlines to earn external validation and peer feedback.",
        timeline: "Months 5–6",
        priority: "medium",
        linkedSkill: gap3,
        deliverable: "Submitted hackathon build with documented problem-solution narrative",
      },
      {
        id: `rm-${Date.now()}-6`,
        phase: "long_term",
        title: `Master ${gap3} & complete 5 Mock Interview cycles`,
        description: `Run technical and behavioral mock interviews grounded in your shipped projects until average score exceeds 82%.`,
        timeline: "Months 7–9",
        priority: "high",
        linkedSkill: gap3,
        deliverable: "5 scored mock interview transcripts with >=82% readiness",
      },
      {
        id: `rm-${Date.now()}-7`,
        phase: "long_term",
        title:
          snapshot.stage === "class_10"
            ? "Finalize Stream & Olympiad / Summer Camp Applications"
            : "Execute Targeted Internship / Entry-Level Application Sprint",
        description:
          snapshot.stage === "class_10"
            ? "Lock subject stream selection and submit applications to top STEM/design workshops and olympiads."
            : "Submit tailored applications to high-match roles and track follow-ups through the Application Pipeline.",
        timeline: "Months 9–12",
        priority: "high",
        linkedSkill: gap1,
        deliverable: "Tracked shortlist of 10+ targeted applications with tailored pitches",
      },
    ],
  };
}

export function fallbackGenerateStudyPlan(snapshot: AccountSnapshot): StudyPlanOutput {
  const gaps = topSkillGaps(snapshot).slice(0, 4);
  const selected = gaps.length > 0 ? gaps : [
    { name: "Problem Solving", targetLevel: 75, current: 45, gap: 30, priority: "critical" as const, category: "core" as const },
  ];

  return {
    focusNote: `Targeted upskilling for ${snapshot.name} (${snapshot.activeCareerTitle}) focusing on your top ${selected.length} verified skill gaps.`,
    topics: selected.map((g, idx) => ({
      id: `study-gen-${Date.now()}-${idx}`,
      skillName: g.name,
      title: `${g.name}: Core Mechanics & Applied Practice`,
      cadence: idx < 2 ? "daily" : "weekly",
      estimatedHours: Math.max(2, Math.min(8, Math.ceil(g.gap / 6) || 4)),
      summary: `Bridge your ${g.gap}% gap in ${g.name} (currently ${g.current}% vs target ${g.targetLevel}%) through focused conceptual study and one verifiable hands-on artifact.`,
      practiceTask: `Build a small, testable ${g.name} exercise relevant to ${snapshot.activeCareerTitle}, document edge cases, and explain trade-offs in 5 bullet points.`,
      resources: [
        `Official ${g.name} Documentation & Interactive Guide`,
        `Hands-On ${g.name} Mini-Lab Workbook`,
        `Architecture Case Studies for ${snapshot.activeCareerTitle}`,
      ],
      quiz: [
        {
          id: `q-${idx}-1`,
          question: `When building a portfolio artifact to demonstrate ${g.name}, what makes the evidence strongest to evaluators?`,
          options: [
            "Listing the skill keyword without examples",
            "Shipping a working implementation with clear trade-offs and tests",
            "Copying a tutorial repository unchanged",
            "Memorizing definitions without applying them",
          ],
          correctIndex: 1,
          explanation: "Evaluators look for applied proof—working code/artifacts, edge-case handling, and clear design rationale.",
        },
        {
          id: `q-${idx}-2`,
          question: `What is the best first step when your ${g.name} proficiency is ${g.current}% and target is ${g.targetLevel}%?`,
          options: [
            "Skip fundamentals and attempt an unstructured large system",
            "Break the gap into scoped weekly practice tasks with measurable checkpoints",
            "Wait until interviews begin before practicing",
            "Switch career goals immediately",
          ],
          correctIndex: 1,
          explanation: "Incremental, checkpointed practice closes skill gaps reliably and compounds into project readiness.",
        },
        {
          id: `q-${idx}-3`,
          question: `How does strengthening ${g.name} impact your readiness for ${snapshot.activeCareerTitle}?`,
          options: [
            "It unlocks higher match scores on internships and stronger technical interview depth",
            "It has no effect on project quality",
            "It only matters after graduation",
            "It replaces the need for communication skills",
          ],
          correctIndex: 0,
          explanation: "Core role skills directly improve both project execution quality and role-match readiness.",
        },
      ],
    })),
  };
}

export function fallbackGenerateProjectBlueprint(
  snapshot: AccountSnapshot,
  focusSkill?: string
): ProjectBlueprintOutput {
  const gaps = topSkillGaps(snapshot);
  const targetSkill = focusSkill || gaps[0]?.skillName || "Core Engineering";
  const secondSkill = gaps[1]?.skillName || snapshot.skills[0]?.name || "System Design";
  const isSchool = snapshot.stage === "class_10" || snapshot.stage === "class_11_12";

  const title = isSchool
    ? `Smart Study & Sensor Telemetry Lab (${targetSkill})`
    : `Production-Grade ${snapshot.activeCareerTitle.split(" ")[0]} Workbench for ${targetSkill}`;

  return {
    id: `proj-gen-${Date.now()}`,
    title,
    tagline: `Hands-on capstone closing your ${targetSkill} gap with verifiable deliverables for ${snapshot.activeCareerTitle}.`,
    difficulty: isSchool ? "Beginner" : snapshot.stage === "final_year" ? "Advanced" : "Intermediate",
    targetSkills: [targetSkill, secondSkill],
    techStack: isSchool
      ? ["Python", "Interactive Charts", "Markdown Report", "Git"]
      : ["TypeScript", "React", "Node.js", "PostgreSQL / JSON Schema", "Vitest"],
    architectureNotes: `Modular 3-layer design: (1) Input validation & clean domain schema for ${targetSkill}, (2) Core processing engine with unit-tested edge cases, and (3) Interactive evaluation dashboard showcasing live metrics.`,
    deliverables: [
      `Clean, documented codebase implementing ${targetSkill} end-to-end`,
      "Automated test suite verifying core logic and edge cases",
      "Architecture diagram & concise engineering trade-off notes",
      "Shareable portfolio README with reproducible setup steps",
    ],
    milestones: [
      { id: `pm-${Date.now()}-1`, title: "Define problem statement, scope, and data schema" },
      { id: `pm-${Date.now()}-2`, title: `Implement core ${targetSkill} workflow` },
      { id: `pm-${Date.now()}-3`, title: "Add error handling, validation, and unit tests" },
      { id: `pm-${Date.now()}-4`, title: "Polish UI/demo walkthrough and publish README" },
    ],
    readmeTemplate: `# ${title}\n\n> Built by ${snapshot.name} (${snapshot.stageLabel}) targeting **${snapshot.activeCareerTitle}**.\n\n## Problem & Goal\nDesigned specifically to demonstrate applied competence in **${targetSkill}** and **${secondSkill}** with zero hand-waving.\n\n## Architecture\n- Modular separation between domain schemas, core engine, and presentation layer\n- Strict input validation and graceful error recovery\n\n## Verified Deliverables\n- Working end-to-end implementation\n- Unit-tested core flows\n- Clear trade-offs and lessons learned\n\n## Run Locally\n\`\`\`bash\n# Install dependencies and launch\npnpm install && pnpm dev\n\`\`\`\n`,
  };
}

export function fallbackRefineIdentity(
  snapshot: AccountSnapshot,
  style: "concise" | "impact" | "early_career" = "impact"
): IdentityOutput {
  const topSkills = [...snapshot.skills]
    .sort((a, b) => b.level - a.level)
    .slice(0, 5)
    .map(s => `${s.name} (${s.level}%)`);
  const topSkillNames = [...snapshot.skills]
    .sort((a, b) => b.level - a.level)
    .slice(0, 4)
    .map(s => s.name);

  const completedProjects = snapshot.completedProjects;
  const projectPhrase =
    completedProjects.length > 0
      ? `Proven through completed builds including ${completedProjects.map(p => p.title).join(" and ")}.`
      : snapshot.inProgressProjects.length > 0
        ? `Currently building ${snapshot.inProgressProjects[0]} to translate fundamentals into shipped proof.`
        : `Actively building portfolio-ready projects aligned with ${snapshot.activeCareerTitle}.`;

  const evidenceUsed: string[] = [
    `Education Stage: ${snapshot.stageLabel} at ${snapshot.institution}`,
    `Verified Skills: ${topSkills.join(", ")}`,
    ...(completedProjects.length > 0
      ? completedProjects.map(p => `Completed Project: ${p.title} (${p.techStack.join(", ")})`)
      : ["No completed projects claimed — accurately reflects current build stage"]),
  ];

  const tonePrefix =
    style === "concise"
      ? `${snapshot.stageLabel} focused on ${snapshot.activeCareerTitle}.`
      : style === "early_career"
        ? `Curious, execution-focused ${snapshot.stageLabel} at ${snapshot.institution} preparing for ${snapshot.activeCareerTitle}.`
        : `${snapshot.stageLabel} at ${snapshot.institution} building verifiable readiness for ${snapshot.activeCareerTitle}.`;

  const gaps = topSkillGaps(snapshot).filter(g => g.gap > 0);
  const feedback: string[] = [
    completedProjects.length === 0
      ? "Complete at least 1 Build Studio project so your resume summary can cite concrete shipped deliverables."
      : `Highlight technical trade-offs and measurable architecture choices from ${completedProjects[0].title} in interviews.`,
    gaps[0]
      ? `Close your ${gaps[0].gap}% gap in ${gaps[0].skillName} before listing it as a core competency.`
      : "Your core target skills meet target levels—focus on mock interview storytelling and targeted applications.",
    "Zero unverified degrees, internships, or fabricated metrics were included—keep every bullet backed by an inspectable artifact.",
  ];

  return {
    resumeSummary: `${tonePrefix} Strongest foundations in ${topSkillNames.join(", ")}. ${projectPhrase} Roadmap completion stands at ${snapshot.roadmapProgressPct}% with ongoing structured upskilling.`,
    linkedinHeadline: `${snapshot.stageLabel} | Aspiring ${snapshot.activeCareerTitle} | ${topSkillNames.slice(0, 3).join(" · ")}`,
    linkedinAbout: `I am ${snapshot.name}, a ${snapshot.stageLabel} at ${snapshot.institution} working toward becoming a ${snapshot.activeCareerTitle}.\n\nWhat I actively work with: ${topSkillNames.join(", ")}.\n\n${projectPhrase}\n\nI value evidence-backed engineering, structured learning, and collaborating on real-world technical challenges.`,
    portfolioPitch: `Hi, I'm ${snapshot.name} (${snapshot.stageLabel}). I'm building toward ${snapshot.activeCareerTitle} using ${topSkillNames.slice(0, 3).join(", ")}. ${projectPhrase} I'm focused on shipping clean, reliable solutions and growing fast through hands-on feedback.`,
    readinessFeedback: feedback,
    evidenceUsed,
  };
}

export function fallbackAgentReply(
  snapshot: AccountSnapshot,
  userMessage: string
): AgentReplyOutput {
  const gaps = topSkillGaps(snapshot);
  const topGap = gaps[0];
  const nextMilestone = snapshot.pendingMilestones[0];
  const msgLow = userMessage.toLowerCase();

  const groundedFacts = [
    `Stage: ${snapshot.stageLabel} (${snapshot.institution})`,
    `Active Career Goal: ${snapshot.activeCareerTitle}`,
    `Live Readiness Score: ${snapshot.readinessScore}% | Roadmap: ${snapshot.roadmapProgressPct}%`,
    topGap
      ? `Largest Skill Gap: ${topGap.skillName} (${topGap.current}% / ${topGap.targetLevel}%)`
      : "Core required skills on track",
    `Completed Projects: ${snapshot.completedProjects.length}`,
  ];

  const suggestedActions: AgentReplyOutput["suggestedActions"] = [];

  if (topGap) {
    suggestedActions.push({
      id: `act-study-${Date.now()}`,
      type: "add_study_topic",
      label: `Add "${topGap.skillName}" Drill to Study Plan`,
      summary: `Creates a targeted practice module to close your ${topGap.gap}% gap in ${topGap.skillName}.`,
      title: `${topGap.skillName} Applied Sprint`,
      detail: `Hands-on practice session targeting ${topGap.skillName} for ${snapshot.activeCareerTitle}.`,
      phaseOrDay: "weekly",
      linkedSkill: topGap.skillName,
    });
  }

  suggestedActions.push({
    id: `act-rm-${Date.now() + 1}`,
    type: "add_roadmap_milestone",
    label: "Add Focused Short-Term Milestone to Roadmap",
    summary: `Adds an actionable deliverable to your Short-Term roadmap for ${snapshot.activeCareerTitle}.`,
    title: msgLow.includes("interview")
      ? `Complete 2 scored Mock Interviews for ${snapshot.activeCareerTitle}`
      : `Ship verified mini-deliverable in ${topGap?.skillName || "core stack"}`,
    detail: `Grounded milestone created by CareerOS AI Agent in response to your current ${snapshot.readinessScore}% readiness.`,
    phaseOrDay: "short_term",
    linkedSkill: topGap?.skillName || snapshot.skills[0]?.name || "Core Skills",
  });

  suggestedActions.push({
    id: `act-sched-${Date.now() + 2}`,
    type: "add_schedule_block",
    label: "Schedule 90-Min Deep Work Block (Wed)",
    summary: "Adds a dedicated focus block to your Weekly Schedule.",
    title: `Deep Practice: ${topGap?.skillName || nextMilestone || snapshot.activeCareerTitle}`,
    detail: "Focused study and implementation block synced to Weekly Planner.",
    phaseOrDay: "Wed",
    linkedSkill: topGap?.skillName || "Focus",
  });

  const reply = `Looking at your live profile (**${snapshot.name}**, ${snapshot.stageLabel}, targeting **${snapshot.activeCareerTitle}**), your Readiness Score is currently **${snapshot.readinessScore}%** with **${snapshot.roadmapProgressPct}%** roadmap completion and **${snapshot.completedProjects.length}** completed project(s).\n\nRegarding *"${userMessage.slice(0, 120)}"*:\n\n1. **Highest-Leverage Focus:** ${topGap ? `Closing your **${topGap.gap}% gap in ${topGap.skillName}** (${topGap.current}% → ${topGap.targetLevel}%) will give you the fastest jump in readiness and role match.` : "Your core skills are strong—prioritize shipping demonstrable project depth and interview articulation."}\n2. **Next Milestone in Queue:** ${nextMilestone ? `Finish *"${nextMilestone}"* next so your roadmap momentum stays continuous.` : "Add your next stretch milestone in Dynamic Roadmap."}\n3. **Immediate Execution:** Use the one-click cross-module actions below to push these steps straight into your Roadmap, Study Plan, or Weekly Schedule.`;

  return {
    reply,
    groundedFacts,
    suggestedActions,
  };
}

export function fallbackWeeklyPlan(snapshot: AccountSnapshot): WeeklyPlanOutput {
  const gaps = topSkillGaps(snapshot);
  const g1 = gaps[0]?.skillName || "Core Foundations";
  const g2 = gaps[1]?.skillName || "Applied Practice";
  const nextMs = snapshot.pendingMilestones[0] || `Advance ${snapshot.activeCareerTitle} roadmap`;
  const activeProj = snapshot.inProgressProjects[0] || "Capstone Prototype";

  return {
    title: `7-Day Precision Sprint — ${snapshot.activeCareerTitle}`,
    objective: `Raise ${snapshot.name}'s readiness from ${snapshot.readinessScore}% by closing ${g1} gaps, advancing "${activeProj}", and completing a scored mock interview.`,
    days: [
      {
        day: "Mon",
        focus: `${g1} Core Study`,
        tasks: [`Study core concepts in ${g1} (60m)`, `Complete 1 hands-on drill & take Knowledge Check`],
        durationHours: 2,
      },
      {
        day: "Tue",
        focus: `Roadmap Execution`,
        tasks: [`Work on milestone: ${nextMs}`, `Log concrete notes & update checklist progress`],
        durationHours: 2,
      },
      {
        day: "Wed",
        focus: `Build Studio Sprint`,
        tasks: [`Implement next build milestone for ${activeProj}`, `Commit clean code & update architecture notes`],
        durationHours: 2.5,
      },
      {
        day: "Thu",
        focus: `${g2} Upskilling`,
        tasks: [`Practice ${g2} problem set`, `Document 3 key takeaways in Saved Vault`],
        durationHours: 1.5,
      },
      {
        day: "Fri",
        focus: `Mock Interview & Identity`,
        tasks: [`Complete 1 scored Mock Interview session`, `Refine resume summary with verified progress`],
        durationHours: 1.5,
      },
      {
        day: "Sat",
        focus: `Deep Build & Opportunities`,
        tasks: [`2-hour uninterrupted capstone build block`, `Review upcoming deadlines in Opportunities Radar`],
        durationHours: 3,
      },
      {
        day: "Sun",
        focus: `Review & Plan Ahead`,
        tasks: [`Review Readiness Score movement`, `Archive weekly notes & set next week's top 3 priorities`],
        durationHours: 1,
      },
    ],
  };
}

export function fallbackInterviewQuestion(
  snapshot: AccountSnapshot,
  mode: InterviewMode,
  previousQuestions: string[]
): InterviewQuestionOutput {
  const topSkill = [...snapshot.skills].sort((a, b) => b.level - a.level)[0]?.name || "Problem Solving";
  const topGap = topSkillGaps(snapshot)[0]?.skillName || "System Fundamentals";
  const completedProj = snapshot.completedProjects[0]?.title;
  const idx = previousQuestions.length;

  const banks: Record<InterviewMode, InterviewQuestionOutput[]> = {
    technical: [
      {
        question: completedProj
          ? `Walk me through the architecture of your completed project "${completedProj}". What was the toughest technical trade-off you had to make, and what would you redesign with more time?`
          : `You're targeting ${snapshot.activeCareerTitle} with strengths in ${topSkill}. Explain how you would design and debug a small, reliable application using ${topSkill} when edge-case inputs arrive.`,
        focusArea: completedProj ? "Project Architecture & Trade-offs" : `${topSkill} Applied Depth`,
        hint: "Structure your answer: Context → Architecture Choice → Specific Trade-off → Concrete Result/Learning.",
        groundedIn: completedProj ? `Completed Project: ${completedProj}` : `Verified Skill: ${topSkill}`,
      },
      {
        question: `In your profile, ${topGap} is an active growth area for ${snapshot.activeCareerTitle}. How would you explain a core principle of ${topGap} to a teammate and apply it to prevent production bugs?`,
        focusArea: `Role Readiness (${topGap})`,
        hint: "Be honest about what you know cleanly, give a concrete example, and explain how you test assumptions.",
        groundedIn: `Target Skill Gap: ${topGap}`,
      },
      {
        question: `Suppose a feature built with ${topSkill} becomes noticeably slow under 10x more data or users. Walk step-by-step through how you would diagnose the bottleneck before optimizing.`,
        focusArea: "Debugging & Performance Reasoning",
        hint: "Measure before guessing: isolate input size, profiling/logging, algorithmic complexity, and caching.",
        groundedIn: `Career Goal: ${snapshot.activeCareerTitle}`,
      },
    ],
    behavioral: [
      {
        question: `Tell me about a time during your work at ${snapshot.institution} when a project or assignment did not go as planned. How did you adapt and what changed in your process afterward?`,
        focusArea: "Ownership & Resilience (STAR)",
        hint: "Use STAR: Situation (15%), Task (15%), Action you personally took (50%), Result & Lesson (20%).",
        groundedIn: `Stage: ${snapshot.stageLabel} at ${snapshot.institution}`,
      },
      {
        question: `Describe how you balance learning new skills like ${topGap} alongside deadlines and coursework. Give a specific example from the last few months.`,
        focusArea: "Prioritization & Execution",
        hint: "Mention concrete scheduling habits, trade-offs you made, and how you measured progress.",
        groundedIn: `Active Roadmap Progress: ${snapshot.roadmapProgressPct}%`,
      },
    ],
    admission_stream: [
      {
        question: `Why does ${snapshot.activeCareerTitle} (${snapshot.activeCareerTrack}) genuinely excite you right now, and how do your favorite subjects (${snapshot.favoriteSubjects.slice(0, 2).join(", ") || "core subjects"}) connect to that curiosity?`,
        focusArea: "Stream & Career Clarity",
        hint: "Connect a real subject or mini-project you enjoyed to a specific problem you want to solve.",
        groundedIn: `Subjects: ${snapshot.favoriteSubjects.join(", ") || snapshot.stageLabel}`,
      },
      {
        question: `If you had a free weekend with access to mentors and simple tools, what problem in your school or community would you prototype a solution for, and why?`,
        focusArea: "Curiosity & Problem Framing",
        hint: "Define who has the problem, why current solutions fall short, and the simplest version you'd test first.",
        groundedIn: `Interests: ${snapshot.interests.join(", ") || snapshot.activeCareerTitle}`,
      },
    ],
  };

  const bank = banks[mode];
  return bank[idx % bank.length];
}

export function fallbackEvaluateAnswer(
  snapshot: AccountSnapshot,
  question: string,
  answer: string
): InterviewEvalOutput {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasStructure = /(first|second|because|trade-?off|result|built|tested|learned|step|approach|example)/i.test(answer);
  const mentionsRealSkill = snapshot.skills.some(s =>
    answer.toLowerCase().includes(s.name.toLowerCase().split(" ")[0])
  );
  const mentionsProject = snapshot.completedProjects.some(p =>
    answer.toLowerCase().includes(p.title.toLowerCase().split(" ")[0])
  );

  const lengthScore = Math.min(92, Math.max(32, Math.round(30 + wordCount * 0.9)));
  const clarity = Math.min(95, Math.round(lengthScore * (hasStructure ? 1.05 : 0.88)));
  const depth = Math.min(94, Math.round(lengthScore * (mentionsRealSkill ? 1.06 : 0.85)));
  const evidence = Math.min(96, Math.round((mentionsProject ? 86 : mentionsRealSkill ? 74 : 56) + Math.min(10, wordCount / 10)));
  const communication = Math.min(94, Math.round((clarity + lengthScore) / 2));
  const score = Math.round(clarity * 0.25 + depth * 0.3 + evidence * 0.25 + communication * 0.2);

  const strengths: string[] = [];
  if (wordCount >= 35) strengths.push("Provided enough detail to follow your reasoning rather than a one-line reply.");
  if (hasStructure) strengths.push("Used clear logical transitions and cause-and-effect framing.");
  if (mentionsRealSkill || mentionsProject) strengths.push("Anchored the response in real skills/work from your profile.");
  if (strengths.length === 0) strengths.push("Addressed the core topic directly and stayed concise.");

  const improvements: string[] = [];
  if (wordCount < 45) improvements.push("Expand your answer to ~75–120 words with one concrete example and measurable outcome.");
  if (!hasStructure) improvements.push("Signpost your reasoning clearly (e.g., Context → Decision/Trade-off → Verification/Outcome).");
  if (!mentionsProject && snapshot.completedProjects.length > 0) {
    improvements.push(`Reference a specific design choice from "${snapshot.completedProjects[0].title}" to boost grounded credibility.`);
  } else {
    improvements.push(`Tie your explanation to one specific technical or study artifact relevant to ${snapshot.activeCareerTitle}.`);
  }

  return {
    score,
    rubric: { clarity, depth, evidence, communication },
    strengths,
    improvements,
    sampleUpgrade: `Tip for "${question.slice(0, 70)}...": Open with a 1-sentence direct thesis, walk through the concrete steps or trade-offs you chose using your verified skills, and close with what you verified or would improve next.`,
  };
}
