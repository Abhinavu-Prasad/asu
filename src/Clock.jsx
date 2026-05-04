import { useEffect, useState } from 'react';

const AnalogClock = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = time.getSeconds();
  const minutes = time.getMinutes();
  const hours = time.getHours();

  const secondDegrees = (seconds / 60) * 360;
  const minuteDegrees = ((minutes + seconds / 60) / 60) * 360;
  const hourDegrees = ((hours % 12 + minutes / 60) / 12) * 360;

  return (
    <div className="relative w-64 h-64 rounded-full border border-border bg-surface shadow-lg flex items-center justify-center">
      {/* Center dot */}
      <div className="absolute w-8 h-8 bg-primary rounded-full z-10" />
      
      {/* Hour Hand */}
      <div 
        className="absolute top-0 left-0 w-full h-full"
        style={{ transform: `rotate(${hourDegrees}deg)` }}
      >
        <div className="absolute bottom-1/2 left-[calc(50%-2px)] w-[4px] h-[16px] bg-text rounded-full" />
      </div>

      {/* Minute Hand */}
      <div 
        className="absolute top-0 left-0 w-full h-full"
        style={{ transform: `rotate(${minuteDegrees}deg)` }}
      >
        <div className="absolute bottom-1/2 left-[calc(50%-1px)] w-[2px] h-[24px] bg-text-muted rounded-full" />
      </div>

      {/* Second Hand */}
      <div 
        className="absolute top-0 left-0 w-full h-full"
        style={{ transform: `rotate(${secondDegrees}deg)` }}
      >
        <div className="absolute bottom-1/2 left-[calc(50%-0.5px)] w-[1px] h-[28px] bg-error rounded-full" />
      </div>
    </div>
  );
};

export default AnalogClock;
