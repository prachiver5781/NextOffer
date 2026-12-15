import React from "react";
import { parseTechnologies } from "../../utils/projectUtils";
import { normalizeExternalUrl } from "../../utils/validationUtils";
import { PLATFORM_RULES } from "../../ValidationInputs";

function formatLinkUrl(key, val) {
  if (!val) return "";
  const rule = PLATFORM_RULES[key];
  return rule ? rule.normalize(val) : val.startsWith("http") ? val : `https://${val}`;
}

const ModernTemplate = React.memo(function ModernTemplate({ resume }) {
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
    <div className="resume-paper modern-template" data-testid="resume-template-modern">
      {/* Accent Header */}
      <header className="modern-header">
        <div>
          <h1 className="modern-name">{p.name || "Your Full Name"}</h1>
          {p.headline && <div className="modern-headline">{p.headline}</div>}
        </div>

        <div className="modern-contact-grid">
          {p.email && <span>{p.email}</span>}
          {p.phone && <span>{p.phone}</span>}
          {p.location && <span>{p.location}</span>}
        </div>

        {activeLinks.length > 0 && (
          <div className="modern-links-row">
            {activeLinks.map((item) => (
              <a key={item.key} href={item.url} target="_blank" rel="noopener noreferrer">
                {item.label}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Summary */}
      {p.summary?.trim() && (
        <section className="modern-section">
          <h2 className="modern-section-title">Profile</h2>
          <p className="modern-body-text">{p.summary}</p>
        </section>
      )}

      {/* Technical Skills */}
      {skills.length > 0 && (
        <section className="modern-section">
          <h2 className="modern-section-title">Technical Stack</h2>
          <div className="modern-skills-grid">
            {skills.map((skill) => (
              <span key={skill} className="modern-skill-pill">
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Projects */}
      {projects.length > 0 && (
        <section className="modern-section">
          <h2 className="modern-section-title">Featured Projects</h2>
          {projects.map((proj) => {
            const techs = parseTechnologies(proj.technologies);
            const dateRange = [proj.startDate, proj.completionDate].filter(Boolean).join(" – ");
            return (
              <div key={proj.id} className="modern-card-entry">
                <div className="modern-entry-top">
                  <strong>{proj.name}</strong>
                  {dateRange && <span className="modern-date">{dateRange}</span>}
                </div>
                {techs.length > 0 && (
                  <div className="modern-tech-line">{techs.join(" · ")}</div>
                )}
                <p className="modern-body-text">{proj.shortDescription || proj.description}</p>
                {proj.learningOutcomes && (
                  <p className="modern-sub-note">Outcome: {proj.learningOutcomes}</p>
                )}
                {(proj.githubUrl || proj.liveUrl) && (
                  <div className="modern-entry-links">
                    {proj.githubUrl && (
                      <a href={normalizeExternalUrl(proj.githubUrl)} target="_blank" rel="noopener noreferrer">
                        Source Code ↗
                      </a>
                    )}
                    {proj.liveUrl && (
                      <a href={normalizeExternalUrl(proj.liveUrl)} target="_blank" rel="noopener noreferrer">
                        Live Demo ↗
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
        <section className="modern-section">
          <h2 className="modern-section-title">Experience</h2>
          {experience.map((exp) => (
            <div key={exp.id} className="modern-card-entry">
              <div className="modern-entry-top">
                <strong>
                  {exp.role}{exp.company ? ` · ${exp.company}` : ""}
                </strong>
                {exp.duration && <span className="modern-date">{exp.duration}</span>}
              </div>
              {exp.location && <div className="modern-tech-line">{exp.location}</div>}
              {exp.description && <p className="modern-body-text">{exp.description}</p>}
            </div>
          ))}
        </section>
      )}

      {/* Education */}
      {education.length > 0 && (
        <section className="modern-section">
          <h2 className="modern-section-title">Education</h2>
          {education.map((edu) => (
            <div key={edu.id} className="modern-edu-row">
              <div>
                <strong>
                  {edu.specialization ? `${edu.degree} — ${edu.specialization}` : edu.degree}
                </strong>
                <div className="modern-edu-sub">{edu.institution}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                {(edu.batch || edu.year) && (
                  <div className="modern-date">{[edu.batch, edu.year].filter(Boolean).join(" · ")}</div>
                )}
                {edu.score && <div className="modern-score">{edu.score}</div>}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Certifications & Achievements */}
      {(certifications.length > 0 || achievements.length > 0) && (
        <div className="modern-two-col">
          {certifications.length > 0 && (
            <section className="modern-section">
              <h2 className="modern-section-title">Certifications</h2>
              {certifications.map((cert) => (
                <div key={cert.id} className="modern-compact-item">
                  <strong>{cert.name}</strong>
                  <span>
                    {cert.issuer}{cert.year ? ` (${cert.year})` : ""}
                    {cert.link && (
                      <>
                        {" · "}
                        <a
                          href={normalizeExternalUrl(cert.link)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "#4f46e5" }}
                        >
                          Credential ↗
                        </a>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </section>
          )}

          {achievements.length > 0 && (
            <section className="modern-section">
              <h2 className="modern-section-title">Achievements</h2>
              {achievements.map((ach) => (
                <div key={ach.id} className="modern-compact-item">
                  <strong>{ach.title}</strong>
                  {(ach.organization || ach.year) && (
                    <span>
                      {[ach.organization, ach.year].filter(Boolean).join(" · ")}
                    </span>
                  )}
                  {ach.description && (
                    <span style={{ marginTop: "2px", color: "#334155" }}>{ach.description}</span>
                  )}
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
});

export default ModernTemplate;
