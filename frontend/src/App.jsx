import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import InboxPage from "./pages/InboxPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import StudentsPage from "./pages/StudentsPage";
import TeacherDetailPage from "./pages/TeacherDetailPage";
import TeachersPage from "./pages/TeachersPage";
import TeamDetailPage from "./pages/TeamDetailPage";
import TeamFormPage from "./pages/TeamFormPage";
import TeamsPage from "./pages/TeamsPage";

const protect = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={protect(<HomePage />)} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/teams" element={protect(<TeamsPage />)} />
        <Route path="/teams/new" element={protect(<TeamFormPage />)} />
        <Route path="/teams/:id" element={protect(<TeamDetailPage />)} />
        <Route path="/teams/:id/edit" element={protect(<TeamFormPage />)} />
        <Route path="/students" element={protect(<StudentsPage />)} />
        <Route path="/teachers" element={protect(<TeachersPage />)} />
        <Route path="/teachers/:id" element={protect(<TeacherDetailPage />)} />
        <Route path="/inbox" element={protect(<InboxPage />)} />
        <Route path="/profile" element={protect(<ProfilePage />)} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
