
import React from 'react';

const Moon = () => {
  return (
    <div className="relative w-64 h-64 md:w-80 md:h-80 mx-auto flex items-center justify-center">
      <img
        src="/moon.png"
        alt="Луна"
        draggable="false"
        className="block w-full h-full object-contain"
      />
    </div>
  );
};

export default Moon;
