module.exports = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/src/setupTests.js"],
  moduleNameMapper: {
    "\\.(css|less|scss|sass)$": "identity-obj-proxy",
    "\\.(png|jpg|jpeg|gif|svg|webp)$": "<rootDir>/src/__mocks__/fileMock.cjs"
  },
  transform: {
    "^.+\\.[jt]sx?$": "babel-jest"
  },
  testMatch: ["<rootDir>/src/__tests__/**/*.test.{js,jsx}"],
  collectCoverageFrom: [
    "src/Dashboard.jsx",
    "src/Settings.jsx",
    "src/QuickNotes.jsx",
    "src/Library.jsx",
    "src/Practice.jsx",
    "src/Roadmap.jsx",
    "src/CareerDetails.jsx",
    "src/MockInterview.jsx",
    "src/Submissions.jsx",
    "src/Profile.jsx",
    "src/Resume.jsx",
    "src/Login.jsx",
    "src/submissionUtils.js",
    "src/store/**/*.{js,jsx}",
    "src/pages/**/*.{js,jsx}",
    "src/hooks/**/*.{js,jsx}",
    "src/components/**/*.{js,jsx}",
    "src/utils/**/*.{js,jsx}",
    "!src/utils/pdfExport.js"
  ]
};
