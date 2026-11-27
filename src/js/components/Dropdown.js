import React from 'react';

const Dropdown = ({ options = [], selected = '', onChange }) => {
  return (
    <select
      name="clickSounds"
      id="clickSounds"
      value={selected}
      onChange={(e) => onChange && onChange(e.target.value)}
    >
      {options.length === 0 ? (
        <option value="">No sound presets found</option>
      ) : (
        options.map((val) => (
          <option key={val} value={val}>
            {val}
          </option>
        ))
      )}
    </select>
  );
};

export default Dropdown;
