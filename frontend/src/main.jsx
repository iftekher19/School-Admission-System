import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { StudentProvider } from "./app/StudentContext";
import { LanguageProvider } from "./app/LanguageContext";
import NeonRealtimeProvider from "./app/NeonRealtimeProvider";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <NeonRealtimeProvider>
      <LanguageProvider>
        <StudentProvider>
          <App />
        </StudentProvider>
      </LanguageProvider>
    </NeonRealtimeProvider>
  </React.StrictMode>
);
