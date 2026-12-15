import React, { Suspense, forwardRef } from "react";

const ClassicTemplate = React.lazy(() => import("./ClassicTemplate"));
const ModernTemplate = React.lazy(() => import("./ModernTemplate"));

const TemplateFallback = (
  <div className="empty-state-box" style={{ padding: "40px" }}>
    Loading resume template...
  </div>
);

const ResumePreview = React.memo(
  forwardRef(function ResumePreview({ resume }, ref) {
    return (
      <div className="resume-preview-viewport">
        <div ref={ref} className="resume-export-surface">
          <Suspense fallback={TemplateFallback}>
            {resume.template === "modern" ? (
              <ModernTemplate resume={resume} />
            ) : (
              <ClassicTemplate resume={resume} />
            )}
          </Suspense>
        </div>
      </div>
    );
  })
);

export default ResumePreview;
