// Everything in this file is made up: the student, the school, the fair and the employers.

export const student = {
  name: "Maya Okafor", first: "Maya", major: "CS", majorName: "computer science", classOf: 2028,
  skills: ["Python", "React", "SQL"],
  // Used to write the opening line for each stop.
  projects: {
    Python: "a Python tool that predicts which campus shuttles will run late",
    React: "a React app my residence hall uses to share leftover groceries",
    SQL: "a SQL database that tracks gear for our outdoor club",
  },
};

export const fair = {
  name: "Spring Engineering & Tech Career Fair", school: "Larkmont University",
  date: "Wednesday, February 10, 2027", place: "Whitcombe Field House",
  opens: 600, closes: 900, // minutes after midnight
};

export const majorNames = {
  CS: "Computer science", DS: "Data science", EE: "Electrical eng.", ME: "Mechanical eng.",
  CE: "Civil eng.", BIO: "Biology", BUS: "Business", DES: "Design",
};

// booth, name, industry, line (1 = short, 5 = very long), majors (null = not listed),
// skills, role, type, sponsors visas ("yes" | "no" | "unknown"), question to ask, extras
const rows = [
  ["A1", "Quillfern Software", "Developer tools", 5, ["CS", "DS"], ["Python", "React"], "Software Engineering Intern", "Internship", "yes", "What did last summer's interns ship, and is any of it still running?", { following: true }],
  ["A2", "Marrowby Foods", "Food production", 1, ["BIO", "BUS"], [], "Quality Intern", "Internship", "no", "What does a normal day on the plant floor look like?"],
  ["A3", "Tollgrove Bank", "Financial services", 4, ["CS", "BUS", "DS"], ["SQL"], "Technology Analyst Intern", "Internship", "yes", "How do interns get matched to a team?"],
  ["A4", "Ostrava Bridgeworks", "Construction", 2, ["CE", "ME"], [], "Field Engineer", "Full-time", "no", "Which projects are breaking ground this year?"],
  ["A5", "Pellucid Health", "Health tech", 3, ["CS", "DS", "BIO"], ["Python", "SQL"], "Data Engineering Intern", "Internship", "yes", "How do you test changes when the data is about real patients?", { following: true }],
  ["A6", "Nimbleroot", "Agriculture tech", 1, ["CS", "BIO"], ["Python"], "Field Data Intern", "Internship", "unknown", "How much of the job is code, and how much is out on farms?"],
  ["A7", "Vantry Logistics", "Shipping", 2, ["BUS"], ["SQL"], "Operations Intern", "Internship", "no", "Which decisions still get made on a spreadsheet?"],
  ["B1", "Hexmoor Games", "Video games", 5, ["CS", "DES"], ["Python"], "Gameplay Engineering Intern", "Internship", "no", "How early do interns get to work on something players will see?"],
  ["B2", "Calloway Civil", "Civil engineering", 1, ["CE"], [], "Structural Intern", "Internship", "yes", "What software do your new engineers wish they had learned?"],
  ["B3", "Brindle & Oak", "Retail", 2, ["BUS", "DES"], ["React"], "Digital Product Intern", "Internship", "no", "Who decides what gets built for the online store?"],
  ["B4", "Sunhollow Energy", "Clean energy", 2, ["CS", "EE", "ME"], ["Python", "SQL"], "Grid Software Intern", "Internship", "yes", "What's the hardest thing to predict about the grid?"],
  ["B5", "Kestrelwing Robotics", "Robotics", 4, ["CS", "EE", "ME"], ["Python"], "Robotics Software Intern", "Internship", "no", "How often do you test on real robots instead of in simulation?", { leaves: 750 }],
  ["B6", "Lumen Yard", "Lighting", 1, ["EE"], [], "Hardware Intern", "Internship", "unknown", "How long does it take a design to reach a shelf?"],
  ["B7", "Thistle Insurance", "Insurance", 1, null, ["SQL"], "Claims Technology Intern", "Internship", "yes", "Are you hiring computer science majors for this role?"],
  ["C1", "Orrery Aerospace", "Aerospace", 5, ["ME", "EE", "CS"], ["Python"], "Flight Software Intern", "Internship", "no", "What does code review look like for something that flies?"],
  ["C2", "Fernhill Schools", "Education", 1, null, [], "Teaching Fellow", "Full-time", "unknown", "How are new teachers supported in the first year?"],
  ["C3", "Paperlantern", "Education tech", 2, ["CS", "DES"], ["React", "SQL"], "Full-Stack Intern", "Internship", "yes", "How do you find out whether a feature helped students learn?"],
  ["C4", "Dunmore Steel", "Manufacturing", 1, ["ME"], [], "Process Engineer", "Full-time", "no", "What changed on the line in the last five years?"],
  ["C5", "Saltmarsh Analytics", "Consulting", 3, ["DS", "CS", "BUS"], ["Python", "SQL"], "Data Analyst Intern", "Internship", "yes", "Can you walk me through one project from start to finish?"],
  ["C6", "Wickerby Homes", "Real estate", 1, ["BUS", "CE"], [], "Development Intern", "Internship", "no", "How do you choose where to build?"],
  ["C7", "Tidepool Labs", "Ocean research", 1, ["BIO", "DS"], ["Python"], "Research Software Intern", "Internship", "unknown", "Would you consider a computer science major who has worked with sensor data?"],
  ["D1", "Juniper Transit", "Public transit", 1, ["CS", "CE", "DS"], ["Python", "SQL"], "Rider Data Intern", "Internship", "yes", "What do riders complain about that data could fix?"],
  ["D2", "Copperline Telecom", "Telecom", 3, ["EE", "CS"], [], "Network Engineering Intern", "Internship", "yes", "What does an outage look like from the inside?"],
  ["D3", "Honeyfield Dairy", "Food production", 1, ["BIO"], [], "Food Science Intern", "Internship", "no", "What are you testing right now?"],
  ["D4", "Arclight Security", "Cybersecurity", 4, ["CS"], ["Python"], "Security Engineering Intern", "Internship", "no", "What do you wish more applicants knew about security?"],
  ["D5", "Mossgate Pharma", "Pharmaceuticals", 3, ["BIO", "DS"], ["Python"], "Lab Automation Intern", "Internship", "yes", "Who writes the code that runs the lab equipment?"],
  ["D6", "Redfinch Media", "Media", 2, ["DES", "BUS"], ["React"], "Web Intern", "Internship", "no", "How do designers and engineers split the work?"],
  ["D7", "Granite Loop", "Outdoor gear", 2, ["ME", "DES"], [], "Product Design Intern", "Internship", "no", "How many prototypes does one jacket take?"],
  ["E1", "Cobblewick", "Payments", 3, ["CS", "DS"], ["React", "SQL"], "Product Engineering Intern", "Internship", "yes", "How do you catch mistakes before they touch someone's money?", { following: true }],
  ["E2", "Harborlight Clinics", "Healthcare", 1, null, [], "Patient Services Associate", "Full-time", "unknown", "What does training look like?"],
  ["E3", "Sprocket & Vale", "Automotive", 3, ["ME", "EE"], [], "Vehicle Systems Intern", "Internship", "no", "How much of the work is hands-on?"],
  ["E4", "Tamarind Travel", "Travel", 1, ["CS", "BUS"], ["React"], "Front-End Intern", "Internship", "unknown", "What would you want an intern to finish by August?"],
  ["E5", "Northquill Press", "Publishing", 1, ["BUS", "DES"], [], "Marketing Intern", "Internship", "no", "How do you decide which books to push?"],
  ["E6", "Basalt Systems", "Cloud computing", 5, ["CS", "EE"], ["Python"], "Infrastructure Intern", "Internship", "yes", "What's something interns break, and what happens next?"],
  ["E7", "Willowmere Parks", "Government", 1, ["CE", "BIO"], [], "Park Planning Intern", "Internship", "no", "How does the public weigh in on plans?"],
  ["F1", "Gablestone", "Property tech", 2, ["CS", "BUS"], ["React", "Python"], "Software Intern", "Internship", "no", "How big is the engineering team, and who would I learn from?"],
  ["F2", "Pinwheel Toys", "Toys", 2, ["ME", "DES"], [], "Toy Design Intern", "Internship", "no", "How do you test a toy with kids?"],
  ["F3", "Everline Water", "Utilities", 1, ["CE", "CS"], ["SQL"], "Asset Data Intern", "Internship", "yes", "How do you find a leak nobody has reported yet?"],
  ["F4", "Mirefield Defense", "Defense", 3, ["EE", "ME", "CS"], ["Python"], "Systems Engineer", "Full-time", "no", "Which roles open up for new graduates?"],
  ["F5", "Lark & Ledger", "Accounting", 2, ["BUS"], ["SQL"], "Audit Intern", "Internship", "yes", "How is automation changing the first year on the job?"],
  ["F6", "Ambervale AI", "Machine learning", 4, ["CS", "DS"], ["Python", "SQL"], "Machine Learning Intern", "Internship", "unknown", "How do you decide a model is good enough to release?", { leaves: 780 }],
  ["F7", "Stonecrop Labs", "Materials science", 1, ["ME", "BIO"], [], "Lab Intern", "Internship", "no", "What are you trying to replace?"],
];

export const employers = rows.map(([booth, name, industry, line, majors, skills, role, type, sponsors, ask, extra = {}]) => ({
  id: booth, booth, name, industry, line, majors, skills, role, type, sponsors, ask,
  following: false, leaves: fair.closes, ...extra,
}));
