import { Link, Navigate, Route, Routes } from 'react-router'
import AppLayout from './AppLayout'
import GearPage from './pages/GearPage'

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/trips" replace />} />
        <Route path="trips" element={<h1>Trips</h1>} />
        <Route path="gear" element={<GearPage />} />
        <Route path="friends" element={<h1>Friends</h1>} />
        <Route path="settings" element={<h1>Settings</h1>} />
        <Route
          path="*"
          element={
            <>
              <h1>Page not found</h1>
              <Link className="mt-4 inline-block text-green-800 underline" to="/trips">
                Back to trips
              </Link>
            </>
          }
        />
      </Route>
    </Routes>
  )
}

export default App
