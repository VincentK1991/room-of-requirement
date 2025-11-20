import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { WorkspaceList } from './components/WorkspaceList'
import { WorkspacePage } from './components/WorkspacePage'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<WorkspaceList />} />
        <Route path="/workspace/:workspaceId" element={<WorkspacePage />} />
        <Route path="/workspace/:workspaceId/:threadId" element={<WorkspacePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App
