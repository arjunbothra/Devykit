/**
 * The ATS-friendly resume template for the LaTeX editor. Every value is a
 * placeholder (Your Name, Job Title 1, Project 1, Achievement 1, ...) whose text
 * explains what to write there. It's sized to fill one A4 page.
 */
export const RESUME_TEX = String.raw`%======================================================================
%  ATS-FRIENDLY RESUME TEMPLATE  |  DevyKit LaTeX editor (devykit.site)
%======================================================================
%
%  HOW TO EDIT
%  1. Replace every placeholder with your own details: Your Name,
%     Job Title 1, Company 1, Project 1, Achievement 1 and so on.
%     The placeholder bullets also explain what to write in each spot.
%  2. Press Compile (or Ctrl/Cmd + S) to update the PDF preview.
%  3. When you're happy, use Download > PDF.
%
%  QUICK REFERENCE
%  \textbf{text}          bold (use it for numbers and key skills)
%  \textit{text}          italic
%  \href{https://...}{text}   clickable link
%  --                     en dash for date ranges: Aug 2022 -- May 2026
%  \% \& \# \$ \_          type these special characters with a backslash
%  Any line starting with % is a comment and never appears in the PDF.
%
%  ADD, REMOVE OR REORDER
%  - New job: copy a whole block from \resumeSubheading down to its
%    \resumeItemListEnd, and paste it where you want it.
%  - New bullet point: copy one \resumeItem{...} line.
%  - New project: copy a block from \resumeProjectHeading down to its
%    \resumeItemListEnd.
%  - Remove a section: delete from its %-----NAME----- line down to the
%    next one. Reorder sections by cutting and pasting whole sections.
%
%  KEEP IT ATS-FRIENDLY (applicant tracking systems)
%  - Keep one column and the standard headings (Education, Skills,
%    Experience, Projects) so the parser can find each part.
%  - Start each bullet with an action verb and add a number wherever
%    you can: users, %, time saved, rank, grade.
%  - Reuse the exact keywords from the job description you apply to.
%  - Stay on one page. If the PDF spills onto a second page, shorten
%    bullets or remove the oldest or least relevant entries.
%  - Header icons are decorative. For the plainest possible output,
%    change \showiconstrue to \showiconsfalse below.
%
%  FONTS: uncomment one line in FONT OPTIONS to change the typeface.
%======================================================================

\documentclass[a4paper,10pt]{article}

\usepackage{latexsym}
\usepackage[empty]{fullpage}
\usepackage{titlesec}
\usepackage{marvosym}
\usepackage[usenames,dvipsnames]{color}
\usepackage{verbatim}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\usepackage{fancyhdr}
\usepackage[english]{babel}
\usepackage{tabularx}
\input{glyphtounicode}
\usepackage{fontawesome5}
\usepackage{accsupp}

%----------ICONS----------
% \showiconstrue shows icons in the header; \showiconsfalse hides them.
\newif\ifshowicons
\showiconstrue
\newcommand{\icon}[1]{\ifshowicons\BeginAccSupp{method=plain,ActualText={}}#1\EndAccSupp{}\ \fi}

%----------FONT OPTIONS----------
% Uncomment ONE line to change the font:
% \usepackage[sfdefault]{roboto}
% \usepackage[default]{sourcesanspro}
% \usepackage{charter}

\pagestyle{fancy}
\fancyhf{} % clear all header and footer fields
\fancyfoot{}
\renewcommand{\headrulewidth}{0pt}
\renewcommand{\footrulewidth}{0pt}

% Margins
\addtolength{\oddsidemargin}{-0.5in}
\addtolength{\evensidemargin}{-0.5in}
\addtolength{\textwidth}{1in}
\addtolength{\topmargin}{-.6in}
\addtolength{\textheight}{1.0in}

\urlstyle{same}
\raggedbottom
\raggedright
\setlength{\tabcolsep}{0in}
\setlength{\footskip}{3.60004pt}

% Section headings: small caps with a rule underneath
\titleformat{\section}{
  \vspace{-4pt}\scshape\raggedright\large
}{}{0em}{}[\color{black}\titlerule \vspace{-5pt}]

% Make the PDF text machine readable (important for ATS)
\pdfgentounicode=1

%----------CUSTOM COMMANDS (no need to edit)----------
% \resumeSubheading{Title}{Location}{Organisation}{Dates}
\newcommand{\resumeSubheading}[4]{
  \vspace{-2pt}\item
    \begin{tabular*}{0.97\textwidth}[t]{l@{\extracolsep{\fill}}r}
      \textbf{#1} & #2 \\
      \textit{\small#3} & \textit{\small #4} \\
    \end{tabular*}\vspace{-7pt}
}

% \resumeProjectHeading{Name and link}{Technologies or dates}
\newcommand{\resumeProjectHeading}[2]{%
  \vspace{-2pt}\item
  \begin{tabular*}{0.97\textwidth}{l@{\extracolsep{\fill}}r}
    \small\textbf{#1} & \small\emph{#2} \\
  \end{tabular*}\vspace{-3pt}
}

% \resumeItem{One bullet point}
\newcommand{\resumeItem}[1]{%
  \item\small{#1\vspace{-2pt}}%
}

\newcommand{\resumeItemListStart}{\begin{itemize}[leftmargin=0.15in,label=\textbullet]}
\newcommand{\resumeItemListEnd}{\end{itemize}\vspace{-5pt}}
\renewcommand\labelitemii{$\vcenter{\hbox{\tiny$\bullet$}}$}
\newcommand{\resumeSubHeadingListStart}{\begin{itemize}[leftmargin=0.15in, label={}]}
\newcommand{\resumeSubHeadingListEnd}{\end{itemize}}

%======================================================================
%  RESUME STARTS HERE: edit everything below
%======================================================================
\begin{document}

%----------HEADING----------
% Your name, then one line of contact details. Use a professional email.
\begin{center}
  {\Huge \scshape Your Name} \\ \vspace{3pt}
  \icon{\faMapPin}City, State, Country \\
  \vspace{3pt}
  \small
  \href{tel:+15550000000}{\raisebox{-0.2\height}{\icon{\faPhone}}+1 (555) 000-0000} \quad
  \href{mailto:your.email@example.com}{\raisebox{-0.2\height}{\icon{\faEnvelope}}your.email@example.com} \quad
  \href{https://www.linkedin.com/in/your-profile}{\raisebox{-0.2\height}{\icon{\faLinkedin}}LinkedIn} \quad
  \href{https://github.com/your-username}{\raisebox{-0.2\height}{\icon{\faGithub}}GitHub} \quad
  \href{https://your-portfolio.example.com}{\raisebox{-0.2\height}{\icon{\faGlobe}}Portfolio}
\end{center}

%-----------SUMMARY-----------
% Optional: 2 to 3 lines on who you are, what you're good at and the role you want.
\section{Summary}
\small{Write a short summary here: your current role or degree, your strongest skills and what you're looking for. For example: final-year Computer Science student with hands-on experience building web applications in \textbf{React} and \textbf{Node.js}, seeking a software engineering internship where I can ship production features.}

%-----------EDUCATION-----------
% Students: keep Education near the top. Add GPA only if it helps you.
\section{Education}
  \resumeSubHeadingListStart
    \resumeSubheading
      {University or College Name}{City, Country}
      {Degree, Major (e.g. Bachelor of Technology in Computer Science); GPA: X.XX / 4.00}{Month Year -- Month Year}
      \resumeItemListStart
        \resumeItem{\textbf{Relevant coursework:} Course 1, Course 2, Course 3, Course 4, Course 5 (pick ones that match the job).}
        \resumeItem{\textbf{Honours:} scholarships, dean's list, academic awards or a thesis title, if you have them.}
      \resumeItemListEnd
    \resumeSubheading
      {School Name (secondary or high school)}{City, Country}
      {Qualification or Board (e.g. Senior Secondary Certificate); Score: XX\%}{Month Year -- Month Year}
  \resumeSubHeadingListEnd

%-----------SKILLS-----------
% Group skills into 4 to 6 rows. List the ones from the job description first.
\section{Technical Skills}
\begin{itemize}[leftmargin=0.15in, label={}]
    \small{\item{
    \textbf{Skill Category 1}{: Skill 1, Skill 2, Skill 3, Skill 4, Skill 5 (e.g. programming languages)} \\
    \textbf{Skill Category 2}{: Skill 1, Skill 2, Skill 3, Skill 4 (e.g. frameworks and libraries)} \\
    \textbf{Skill Category 3}{: Skill 1, Skill 2, Skill 3, Skill 4 (e.g. databases and cloud platforms)} \\
    \textbf{Skill Category 4}{: Skill 1, Skill 2, Skill 3, Skill 4 (e.g. developer tools and version control)} \\
    \textbf{Skill Category 5}{: Skill 1, Skill 2, Skill 3 (e.g. concepts like data structures or system design)} \\
    \textbf{Languages}{: Language 1 (fluent), Language 2 (professional), Language 3 (basic)}
    }}
\end{itemize}

%-----------EXPERIENCE-----------
% Most recent first. 2 to 4 bullets per role. Internships count as experience.
\section{Experience}
  \resumeSubHeadingListStart

    \resumeSubheading
      {Job Title 1 (most recent)}{City, Country or Remote}
      {Company 1}{Month Year -- Present}
      \resumeItemListStart
        \resumeItem{Start with an action verb and say what you did, e.g. \textbf{Built}, \textbf{Led} or \textbf{Designed} a specific product, feature or process for a named team or customer.}
        \resumeItem{Show the result with a number, e.g. reduced page load time by \textbf{40\%}, served \textbf{10,000+} users or cut costs by \textbf{\$5K} a month.}
        \resumeItem{Name the main tools and skills you used, matching the words in the job description you're applying to.}
        \resumeItem{Mention collaboration or ownership, e.g. worked with \textbf{3} engineers and a designer to ship a feature end to end.}
      \resumeItemListEnd

    \resumeSubheading
      {Job Title 2}{City, Country}
      {Company 2}{Month Year -- Month Year}
      \resumeItemListStart
        \resumeItem{Describe your biggest achievement in this role and the impact it had on the team, product or business.}
        \resumeItem{Add a second accomplishment with a measurable outcome, e.g. saved \textbf{5 hours} a week by automating a manual report.}
        \resumeItem{Include a skill you want to be hired for, shown through something you actually did rather than just listed.}
      \resumeItemListEnd

    \resumeSubheading
      {Job Title 3 (or internship)}{City, Country}
      {Company 3}{Month Year -- Month Year}
      \resumeItemListStart
        \resumeItem{Keep each bullet to one or two lines. Lead with the outcome, then briefly explain how you achieved it.}
        \resumeItem{Remove roles that aren't relevant to the job you want, so the page stays focused on what matters.}
        \resumeItem{Part-time jobs, teaching assistant roles and freelance work all count: highlight the transferable skills.}
      \resumeItemListEnd

  \resumeSubHeadingListEnd

%-----------PROJECTS-----------
% 2 to 3 projects that prove the skills the employer wants. Link to code or a demo.
\section{Projects}
  \resumeSubHeadingListStart

    \resumeProjectHeading
      {\href{https://github.com/your-username/project-1}{\textbf{Project 1} \icon{\faExternalLink*}}}{Technology 1, Technology 2, Technology 3}
      \resumeItemListStart
        \resumeItem{One line on what the project does, who it's for and the problem it solves.}
        \resumeItem{What you built and how, naming the main \textbf{technologies} and any interesting technical decisions.}
        \resumeItem{A result: number of users, performance gains, a hackathon placing or what you learned.}
      \resumeItemListEnd

    \resumeProjectHeading
      {\href{https://github.com/your-username/project-2}{\textbf{Project 2} \icon{\faExternalLink*}}}{Technology 1, Technology 2}
      \resumeItemListStart
        \resumeItem{Pick projects that show skills the employer is looking for, ideally ones you can talk about in an interview.}
        \resumeItem{Explain your part clearly if it was a team project, e.g. designed the database and built the REST API.}
      \resumeItemListEnd

    \resumeProjectHeading
      {\textbf{Project 3}}{Technology 1, Technology 2}
      \resumeItemListStart
        \resumeItem{No link? Remove the \textbackslash href wrapper as shown here, and keep just the bold project name.}
        \resumeItem{Coursework, research and open-source contributions also make strong projects.}
      \resumeItemListEnd

  \resumeSubHeadingListEnd

%-----------ACHIEVEMENTS-----------
% Awards, rankings, certifications, publications, leadership and volunteering.
\section{Achievements and Certifications}
  \resumeSubHeadingListStart
    \item
    \resumeItemListStart
      \resumeItem{\textbf{Achievement 1:} an award, ranking or competition result, e.g. ranked \textbf{150} out of \textbf{25,000+} participants.}
      \resumeItem{\textbf{Achievement 2:} a certification with the issuer and year, e.g. Certification Name, Issuing Organisation (2025).}
      \resumeItem{\textbf{Achievement 3:} a leadership or volunteering role, e.g. led a club of \textbf{40} members and organised \textbf{5} events.}
      \resumeItem{\textbf{Achievement 4:} a publication, scholarship, open-source contribution or anything else that sets you apart.}
      \resumeItem{\textbf{Achievement 5:} a hackathon, olympiad or case competition result, with the placing and number of teams.}
    \resumeItemListEnd
  \resumeSubHeadingListEnd

\end{document}
`;
