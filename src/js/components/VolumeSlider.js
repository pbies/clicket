import React from 'react';

const VolumeSlider = ({ volume = 80, onChange }) => {
  return (
    <>
      <h1 id="volumeLabel">volume</h1>
      <input
        type="range"
        className="custom-range"
        min="0"
        max="100"
        step="5"
        id="volume"
        value={volume}
        onChange={(e) => onChange && onChange(Number(e.target.value))}
      />
    </>
  );
};

export default VolumeSlider;
