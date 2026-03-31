import { Route, Switch, Redirect } from 'wouter'
import { isLoggedIn, getUser } from './lib/auth'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Schedule from './pages/Schedule'
import Availability from './pages/Availability'
import SwapRequests from './pages/SwapRequests'
import Navbar from './components/Navbar'

function PrivateRoute({ component: Component, ...rest }: { component: React.ComponentType; path: string }) {
  if (!isLoggedIn()) return <Redirect to="/login" />
  return (
    <Route {...rest}>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <Component />
      </main>
    </Route>
  )
}

export default function App() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <PrivateRoute path="/dashboard" component={Dashboard} />
      <PrivateRoute path="/schedule" component={Schedule} />
      <PrivateRoute path="/availability" component={Availability} />
      <PrivateRoute path="/swaps" component={SwapRequests} />
      <Route>
        {isLoggedIn() ? <Redirect to="/dashboard" /> : <Redirect to="/login" />}
      </Route>
    </Switch>
  )
}
