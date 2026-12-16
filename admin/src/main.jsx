import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "react-hot-toast";
import { RouterProvider, createBrowserRouter } from "react-router";
import Layout from "./components/Layout";
import "./index.css";
import { setUnauthorizedHandler } from "./lib/api";
import Dashboard from "./pages/Dashboard";
import Enquiries from "./pages/Enquiries";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import ProjectForm from "./pages/ProjectForm";
import Projects from "./pages/Projects";
import Settings from "./pages/Settings";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: true, staleTime: 15_000 } },
});

setUnauthorizedHandler(() => {
  queryClient.setQueryData(["me"], undefined);
  if (window.location.pathname !== "/login") window.location.assign("/login");
});

const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "projects", element: <Projects /> },
      { path: "projects/new", element: <ProjectForm /> },
      { path: "projects/:id", element: <ProjectForm /> },
      { path: "enquiries", element: <Enquiries /> },
      { path: "settings", element: <Settings /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3500,
          style: { background: "#212a3b", color: "#fff", border: "1px solid #2e3a4f", fontSize: "16px", borderRadius: "14px" },
          success: { iconTheme: { primary: "#f59e0b", secondary: "#140f06" } },
        }}
      />
    </QueryClientProvider>
  </StrictMode>
);
