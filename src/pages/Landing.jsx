import { useEffect, useRef, useState } from 'react';
import LetterMarkup from './LetterMarkup.jsx';
import { useLetterEffects } from '../lib/useLetterEffects.js';
import { DEFAULT_LETTER, normalizeLetter } from '../lib/letterDefaults.js';
import Snowfall from '../components/Snowfall.jsx';
import ChristmasApology from '../components/ChristmasApology.jsx';
import { isChristmasSeason } from '../lib/season.js';
import '../styles/letter.css';

export default function Landing() {
  const rootRef = useRef(null);
  const [letter, setLetter] = useState(DEFAULT_LETTER);

  useLetterEffects(rootRef);

  useEffect(() => {
    let alive = true;
    fetch('/api/letter')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && data && data.letter) setLetter(normalizeLetter(data.letter));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const christmas = isChristmasSeason();

  return (
    <div ref={rootRef} className="letter-root">
      {christmas && <Snowfall />}
      <ChristmasApology />
      <LetterMarkup letter={letter} />
    </div>
  );
}
