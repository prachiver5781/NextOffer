import React from "react";
import { parseTechnologies } from "../../utils/projectUtils";
import { normalizeExternalUrl } from "../../utils/validationUtils";
import { PLATFORM_RULES } from "../../ValidationInputs";

function formatLinkUrl(key, val) {
  if (!val) return "";
  const rule = PLATFORM_RULES[key];
  return rule ? rule.normalize(val) : val.startsWith("http") ? val : `https://${val}`;
}

const ClassicTemplate = React.memo(function ClassicTemplate({ resume }) {
  const p = resume.personal || {};
  const links = resume.links || {};
  const skills = resume.skills || [];
  const projects = resume.projects || [];
  const education = resume.education || [];
  const experience = resume.experience || [];
  const certifications = resume.certifications || [];
  const achievements = resume.selectedAchievements || [];

  const activeLinks = [
    { key: "github", label: "GitHub", url: formatLinkUrl("github", links.github) },
    { key: "linkedin", label: "LinkedIn", url: formatLinkUrl("linkedin", links.linkedin) },
    { key: "leetcode", label: "LeetCode", url: formatLinkUrl("leetcode", links.leetcode) },
    { key: "hackerrank", label: "HackerRank", url: formatLinkUrl("hackerrank", links.hackerrank) },
    { key: "portfolio", label: "Portfolio", url: formatLinkUrl("portfolio", links.portfolio) }
  ].filter((item) => Boolean(links[item.key]?.trim()));

  return (
    <div className="resume-paper classic-template" data-testid="resume-template-classic">
      {/* Header */}
      <header className="classic-header">
        <h1 className="classic-name">{p.name || "Your Full Name"}</h1>
        {p.headline && <div className="classic-headline">{p.headline}</div>}

        <div className="classic-contacts">
          {p.email && <span>{p.email}</span>}
          {p.phone && <span>• {p.phone}</span>}
          {p.location && <span>• {p.location}</span>}
          {activeLinks.map((item) => (
            <span key={item.key}>
              •{" "}
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                {item.label}
              </a>
            </span>
          ))}
        </div>
      </header>

      {/* Summary */}
      {p.summary?.trim() && (
        <section className="classic-section">
          <h2 className="classic-section-title">Professional Summary</h2>
          <p className="classic-body-text">{p.summary}</p>
        </section>
      )}

      {/* Education */}
      {education.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-title">Education</h2>
          {education.map((edu) => (
            <div key={edu.id} className="classic-entry">
              <div className="classic-entry-row">
                <strong className="classic-entry-title">
                  {edu.specialization ? `${edu.degree} (${edu.specialization})` : edu.degree}
                </strong>
                {(edu.batch || edu.year) && (
                  <span className="classic-entry-date">
                    {[edu.batch, edu.year].filter(Boolean).join(" · ")}
                  </span>
                )}
              </div>
              <div className="classic-entry-row">
                <span className="classic-entry-sub">{edu.institution}</span>
                {edu.score && <span className="classic-entry-score">{edu.score}</span>}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Technical Skills */}
      {skills.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-title">Technical Skills</h2>
          <p className="classic-body-text">{skills.join(" • ")}</p>
        </section>
      )}

      {/* Projects */}
      {projects.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-title">Projects</h2>
          {projects.map((proj) => {
            const techLabel = parseTechnologies(proj.technologies).join(", ");
            const dateRange = [proj.startDate, proj.completionDate].filter(Boolean).join(" – ");
            return (
              <div key={proj.id} className="classic-entry">
                <div className="classic-entry-row">
                  <strong className="classic-entry-title">{proj.name}</strong>
                  {dateRange && <span className="classic-entry-date">{dateRange}</span>}
                </div>
                {techLabel && <div className="classic-entry-tech">Tech Stack: {techLabel}</div>}
                <p className="classic-body-text">{proj.shortDescription || proj.description}</p>
                {proj.keyFeatures && (
                  <p className="classic-body-subtext">Key Features: {proj.keyFeatures}</p>
                )}
                {(proj.githubUrl || proj.liveUrl) && (
                  <div className="classic-entry-links">
                    {proj.githubUrl && (
                      <a href={normalizeExternalUrl(proj.githubUrl)} target="_blank" rel="noopener noreferrer">
                        GitHub
                      </a>
                    )}
                    {proj.liveUrl && (
                      <a href={normalizeExternalUrl(proj.liveUrl)} target="_blank" rel="noopener noreferrer">
                        Live Demo
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Experience */}
      {experience.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-title">Work Experience & Internships</h2>
          {experience.map((exp) => (
            <div key={exp.id} className="classic-entry">
              <div className="classic-entry-row">
                <strong className="classic-entry-title">
                  {exp.role}{exp.company ? ` — ${exp.company}` : ""}
                </strong>
                {exp.duration && <span className="classic-entry-date">{exp.duration}</span>}
              </div>
              {exp.location && <div className="classic-entry-sub">{exp.location}</div>}
              {exp.description && <p className="classic-body-text">{exp.description}</p>}
            </div>
          ))}
        </section>
      )}

      {/* Certifications */}
      {certifications.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-title">Certifications</h2>
          {certifications.map((cert) => (
            <div key={cert.id} className="classic-entry">
              <div className="classic-entry-row">
                <strong className="classic-entry-title">{cert.name}</strong>
                {cert.year && <span className="classic-entry-date">{cert.year}</span>}
              </div>
              <div className="classic-entry-row">
                <span className="classic-entry-sub">{cert.issuer}</span>
                {cert.link && (
                  <a href={normalizeExternalUrl(cert.link)} target="_blank" rel="noopener noreferrer" className="classic-inline-link">
                    Credential
                  </a>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Achievements */}
      {achievements.length > 0 && (
        <section className="classic-section">
          <h2 className="classic-section-title">Achievements & Honors</h2>
          {achievements.map((ach) => (
            <div key={ach.id} className="classic-entry">
              <div className="classic-entry-row">
                <strong className="classic-entry-title">{ach.title}</strong>
                {ach.year && <span className="classic-entry-date">{ach.year}</span>}
              </div>
              {ach.organization && <div className="classic-entry-sub">{ach.organization}</div>}
              {ach.description && <p className="classic-body-text">{ach.description}</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
});

export default ClassicTemplate;
