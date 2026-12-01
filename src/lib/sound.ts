/*
  A short two-note chime, generated in code with the browser's Web Audio API.
  No sound file needed (so no licence to track, nothing to download).
*/

export function playChime() {
  try {
    const audio = new AudioContext();
    const notes = [660, 880]; // frequencies in Hz: two rising notes

    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator(); // makes the tone
      const volume = audio.createGain(); // controls loudness
      const startAt = audio.currentTime + index * 0.25;

      oscillator.frequency.value = frequency;
      oscillator.type = "sine"; // the softest wave shape
      // Fade out over 0.6 s so it sounds like a bell, not a beep
      volume.gain.setValueAtTime(0.2, startAt);
      volume.gain.exponentialRampToValueAtTime(0.001, startAt + 0.6);

      oscillator.connect(volume).connect(audio.destination); // tone → volume → speakers
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.6);
    });

    window.setTimeout(() => audio.close(), 1500); // free the audio resources afterwards
  } catch {
    // Some browsers block sound until the user has clicked on the page; ignore.
  }
}
