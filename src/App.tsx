import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Problem from './components/Problem';
import Fleet from './components/Fleet';
import Hardware from './components/Hardware';
import SwarmLogic from './components/SwarmLogic';
import Formations from './components/Formations';
import Sandbox from './components/Sandbox';
import Footer from './components/Footer';

export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <Problem />
      <Fleet />
      <Hardware />
      <Sandbox />
      <SwarmLogic />
      <Formations />
      <Footer />
    </div>
  );
}
