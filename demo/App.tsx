import type { RouteObject } from "react-router-dom";
import { Navigate, Outlet } from "react-router-dom";
import { ThemeProvider } from "./components/ThemeToggle";
import { DemoLayout } from "./components/DemoLayout";
import { DemoLayout2 } from "./components/DemoLayout2";
import { DemoLayout3 } from "./components/DemoLayout3";
import { DemoLayout4 } from "./components/DemoLayout4";
import { DemoPage } from "./pages/DemoPage";
import { Dashboard2Page } from "./pages/Dashboard2Page";
import { Dashboard3Page } from "./pages/Dashboard3Page";
import { Dashboard4Page } from "./pages/Dashboard4Page";
import { WhatsNewPage } from "./pages/WhatsNewPage";
import { UserCreatePage } from "./pages/UserCreatePage";
import { UserDetailPage } from "./pages/UserDetailPage";
import { UserCreatePage3 } from "./pages/UserCreatePage3";
import { UserDetailPage3 } from "./pages/UserDetailPage3";
import { ProfilePage4 } from "./pages/ProfilePage4";
import { UsersPage4 } from "./pages/UsersPage4";
import { DocsPage } from "./pages/DocsPage";
import { ShowcasePage } from "./pages/ShowcasePage";
import { LoginPage } from "./pages/LoginPage";
import { ErrorPage } from "./pages/ErrorPage";
import { RequireAuth } from "./auth";

export const routes: RouteObject[] = [
  {
    path: "/",
    element: (
      <ThemeProvider defaultTheme="system" storageKey="nova-theme">
        <Outlet />
      </ThemeProvider>
    ),
    children: [
      {
        // 2.4, the current shell: Dashboard4 holds the new components.
        // Dashboard3 stays frozen at 2.3 content on /v2.3.
        element: (
          <RequireAuth>
            <DemoLayout4 />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Dashboard4Page /> },
          { path: "whats-new", element: <WhatsNewPage /> },
          { path: "showcase", element: <ShowcasePage /> },
          { path: "users", element: <UsersPage4 /> },
          // The page that used to live at /users/:userId is a profile.
          { path: "profile/:userId", element: <ProfilePage4 /> },
        ],
      },
      {
        // 2.3, frozen additively: identical markup, pinned via
        // data-nova-version so versions.css can hold it still while 2.4 moves.
        path: "v2.3",
        element: (
          <RequireAuth>
            <DemoLayout3 version="2.3" />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Dashboard3Page /> },
          { path: "showcase", element: <ShowcasePage /> },
          { path: "users/new", element: <UserCreatePage3 /> },
          { path: "users/:userId", element: <UserDetailPage3 /> },
        ],
      },
      {
        // 2.2, the previous shell, unchanged, reachable via the version switcher
        path: "v2",
        element: (
          <RequireAuth>
            <DemoLayout2 basePath="/v2" />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Dashboard2Page /> },
          { path: "users/new", element: <UserCreatePage /> },
          { path: "users/:userId", element: <UserDetailPage /> },
        ],
      },
      {
        // 1.22, pre-rebrand panels, unchanged, reachable via the version switcher
        element: (
          <RequireAuth>
            <DemoLayout />
          </RequireAuth>
        ),
        children: [{ path: "legacy", element: <DemoPage /> }],
      },
      {
        path: "login",
        element: <LoginPage />,
      },
      {
        path: "error",
        element: <ErrorPage />,
      },
      {
        path: "docs",
        element: <Navigate to="/docs/getting-started" replace />,
      },
      {
        path: "docs/:componentId",
        element: <DocsPage />,
      },
      {
        path: "*",
        element: <Navigate to="/" replace />,
      },
    ],
  },
];
