import { useState } from 'react';
import './Onboarding.css';
import { markOnboardingComplete } from '../api';

const steps = [
  {
    title: 'Welcome to DoTrack',
    body: 'This app turns advice you watch or read into a real checklist you actually do — not just another video you forget by tomorrow.',
  },
  {
    title: 'Paste advice or a YouTube link',
    body: 'Paste notes, a transcript, or a YouTube URL. Choose Rule-based (free, built by hand) or AI-powered (more accurate) extraction.',
  },
  {
    title: 'Sections keep things organized',
    body: 'Give your advice a topic, like "Overthinking" or "Focus." Adding more advice later lets you merge it into the same section instead of starting over.',
  },
  {
    title: 'Check off, build a streak',
    body: 'Check off tasks daily. Miss a day? You have a few streak freezes before it resets — so one bad day doesn\'t undo your progress.',
  },
];

function Onboarding({ onClose }) {
  const [step, setStep] = useState(0);
  const isLast = step === steps.length - 1;

 

function handleNext() {
  if (isLast) {
    markOnboardingComplete().catch(() => {});
    onClose();
  } else {
    setStep(step + 1);
  }
}

function handleSkip() {
  markOnboardingComplete().catch(() => {});
  onClose();
}

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-modal">
        <h2>{steps[step].title}</h2>
        <p>{steps[step].body}</p>
        <div className="onboarding-dots">
          {steps.map((_, i) => (
            <span key={i} className={i === step ? 'dot active' : 'dot'} />
          ))}
        </div>
        <div className="onboarding-actions">
          <button className="skip-btn" onClick={handleSkip}>Skip</button>
          <button className="next-btn" onClick={handleNext}>{isLast ? 'Get started' : 'Next'}</button>
        </div>
      </div>
    </div>
  );
}

export default Onboarding;