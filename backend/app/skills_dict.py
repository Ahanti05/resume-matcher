from dataclasses import dataclass


@dataclass(frozen=True)
class SkillEntry:
    canonical: str
    category: str
    aliases: tuple[str, ...]
    # When True, match aliases case-sensitively unless listed in list context
    case_sensitive_aliases: tuple[str, ...] = ()


# Curated dictionary tailored for software developer internships.
# Categories: Languages, Frameworks & Libraries, Databases, Cloud & DevOps, Tools & Practices, Soft Skills
SKILLS_DICTIONARY: tuple[SkillEntry, ...] = (
    # --- Languages ---
    SkillEntry("Python", "Languages", ("python", "py", "python3")),
    SkillEntry("JavaScript", "Languages", ("javascript", "js", "ecmascript", "es6")),
    SkillEntry("TypeScript", "Languages", ("typescript", "ts")),
    SkillEntry("Java", "Languages", ("java", "jdk", "jvm")),
    SkillEntry("C++", "Languages", ("c++", "cpp")),
    SkillEntry("C#", "Languages", ("c#", "csharp", "c-sharp")),
    SkillEntry("C", "Languages", (), case_sensitive_aliases=("C",)),
    SkillEntry("Go", "Languages", ("golang",), case_sensitive_aliases=("Go",)),
    SkillEntry("Rust", "Languages", ("rust", "rustlang")),
    SkillEntry("SQL", "Languages", ("sql",)),
    SkillEntry("HTML", "Languages", ("html", "html5")),
    SkillEntry("CSS", "Languages", ("css", "css3")),
    SkillEntry("Bash", "Languages", ("bash", "shell scripting", "shell script")),
    SkillEntry("Kotlin", "Languages", ("kotlin",)),
    SkillEntry("Swift", "Languages", ("swift",)),
    SkillEntry("Ruby", "Languages", ("ruby",)),
    SkillEntry("PHP", "Languages", ("php",)),

    # --- Frameworks & Libraries ---
    SkillEntry("React", "Frameworks & Libraries", ("react", "react.js", "reactjs")),
    SkillEntry("Next.js", "Frameworks & Libraries", ("next.js", "nextjs")),
    SkillEntry("Vue.js", "Frameworks & Libraries", ("vue", "vue.js", "vuejs")),
    SkillEntry("Angular", "Frameworks & Libraries", ("angular", "angularjs")),
    SkillEntry("Node.js", "Frameworks & Libraries", ("node", "node.js", "nodejs")),
    SkillEntry("Express.js", "Frameworks & Libraries", ("express", "express.js", "expressjs")),
    SkillEntry("FastAPI", "Frameworks & Libraries", ("fastapi",)),
    SkillEntry("Django", "Frameworks & Libraries", ("django",)),
    SkillEntry("Flask", "Frameworks & Libraries", ("flask",)),
    SkillEntry("Spring Boot", "Frameworks & Libraries", ("spring boot", "springboot", "spring")),
    SkillEntry(".NET", "Frameworks & Libraries", (".net", "dotnet", "asp.net")),
    SkillEntry("Tailwind CSS", "Frameworks & Libraries", ("tailwind", "tailwind css", "tailwindcss")),
    SkillEntry("GraphQL", "Frameworks & Libraries", ("graphql",)),
    SkillEntry("Redux", "Frameworks & Libraries", ("redux",)),
    SkillEntry("PyTorch", "Frameworks & Libraries", ("pytorch", "torch")),
    SkillEntry("TensorFlow", "Frameworks & Libraries", ("tensorflow", "tf")),
    SkillEntry("scikit-learn", "Frameworks & Libraries", ("scikit-learn", "sklearn")),
    SkillEntry("Pandas", "Frameworks & Libraries", ("pandas",)),
    SkillEntry("NumPy", "Frameworks & Libraries", ("numpy",)),

    # --- Databases ---
    SkillEntry("PostgreSQL", "Databases", ("postgresql", "postgres", "psql")),
    SkillEntry("MySQL", "Databases", ("mysql",)),
    SkillEntry("SQLite", "Databases", ("sqlite", "sqlite3")),
    SkillEntry("MongoDB", "Databases", ("mongodb", "mongo")),
    SkillEntry("Redis", "Databases", ("redis",)),
    SkillEntry("Firebase", "Databases", ("firebase", "firestore")),
    SkillEntry("DynamoDB", "Databases", ("dynamodb",)),
    SkillEntry("Supabase", "Databases", ("supabase",)),

    # --- Cloud & DevOps ---
    SkillEntry("AWS", "Cloud & DevOps", ("aws", "amazon web services")),
    SkillEntry("GCP", "Cloud & DevOps", ("gcp", "google cloud", "google cloud platform")),
    SkillEntry("Azure", "Cloud & DevOps", ("azure", "microsoft azure")),
    SkillEntry("Docker", "Cloud & DevOps", ("docker", "containers", "containerization")),
    SkillEntry("Kubernetes", "Cloud & DevOps", ("kubernetes", "k8s")),
    SkillEntry("CI/CD", "Cloud & DevOps", ("ci/cd", "cicd", "github actions", "gitlab ci", "jenkins")),
    SkillEntry("Terraform", "Cloud & DevOps", ("terraform",)),
    SkillEntry("Linux", "Cloud & DevOps", ("linux", "ubuntu")),
    SkillEntry("Vercel", "Cloud & DevOps", ("vercel",)),
    SkillEntry("Nginx", "Cloud & DevOps", ("nginx",)),

    # --- Tools & Practices ---
    SkillEntry("Git", "Tools & Practices", ("git", "github", "gitlab", "version control")),
    SkillEntry("REST APIs", "Tools & Practices", ("rest", "rest api", "rest apis", "restful", "restful api")),
    SkillEntry("Unit Testing", "Tools & Practices", ("unit testing", "unit tests", "pytest", "jest", "vitest", "junit")),
    SkillEntry("Agile", "Tools & Practices", ("agile", "scrum", "kanban")),
    SkillEntry("Object-Oriented Programming", "Tools & Practices", ("oop", "object-oriented programming", "object oriented programming")),
    SkillEntry("Data Structures & Algorithms", "Tools & Practices", ("data structures", "algorithms", "dsa")),
    SkillEntry("Microservices", "Tools & Practices", ("microservices", "microservice")),
    SkillEntry("WebSockets", "Tools & Practices", ("websockets", "websocket")),
    SkillEntry("OAuth / JWT", "Tools & Practices", ("oauth", "jwt", "json web token")),
    SkillEntry("Figma", "Tools & Practices", ("figma",)),

    # --- Soft Skills ---
    SkillEntry("Communication", "Soft Skills", ("communication", "communicate clearly", "written communication")),
    SkillEntry("Collaboration", "Soft Skills", ("collaboration", "collaborate", "teamwork", "cross-functional")),
    SkillEntry("Problem Solving", "Soft Skills", ("problem solving", "problem-solving", "troubleshooting", "debugging")),
    SkillEntry("Ownership", "Soft Skills", ("ownership", "self-starter", "proactive", "initiative")),
    SkillEntry("Mentorship / Code Review", "Soft Skills", ("code review", "code reviews", "peer review")),
    SkillEntry("Time Management", "Soft Skills", ("time management", "prioritization", "deadlines")),
)
