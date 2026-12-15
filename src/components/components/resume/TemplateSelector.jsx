import React from "react";
import { RESUME_TEMPLATES } from "../../utils/resumeUtils";

const TemplateSelector = React.memo(function TemplateSelector({ selectedTemplate, onSelect }) {
  return (
    <div className="template-selector-bar" role="radiogroup" aria-label="Resume template selector">
      {RESUME_TEMPLATES.map((tpl) => {
        const active = selectedTemplate === tpl.id;
        return (
          <button
            key={tpl.id}
            type="button"
            role="radio"
            aria-checked={active}
            className={`template-option-btn ${active ? "active" : ""}`}
            onClick={() => onSelect(tpl.id)}
          >
            <div className="template-option-title">
              {tpl.name} Template {active && "✓"}
            </div>
            <div className="template-option-sub">{tpl.subtitle}</div>
          </button>
        );
      })}
    </div>
  );
});

export default TemplateSelector;
