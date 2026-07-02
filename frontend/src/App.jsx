import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import BrowsePage from './pages/BrowsePage'
import ListingDetailPage from './pages/ListingDetailPage'
import TenantProfilePage from './pages/TenantProfilePage'
import InterestsPage from './pages/InterestsPage'
import OwnerDashboardPage from './pages/OwnerDashboardPage'
import CreateListingPage from './pages/CreateListingPage'
import ChatPage from './pages/ChatPage'
import AdminDashboardPage from './pages/AdminDashboardPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />

            <Route element={<ProtectedRoute roles={['tenant']} />}>
              <Route path="browse" element={<BrowsePage />} />
              <Route path="profile" element={<TenantProfilePage />} />
              <Route path="interests" element={<InterestsPage />} />
              <Route path="listings/:id" element={<ListingDetailPage />} />
            </Route>

            <Route element={<ProtectedRoute roles={['owner']} />}>
              <Route path="owner" element={<OwnerDashboardPage />} />
              <Route path="owner/listings/new" element={<CreateListingPage />} />
            </Route>

            <Route element={<ProtectedRoute roles={['tenant', 'owner']} />}>
              <Route path="chat" element={<ChatPage />} />
            </Route>

            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="admin" element={<AdminDashboardPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
