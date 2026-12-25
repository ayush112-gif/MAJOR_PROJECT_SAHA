import React from 'react';
import AIAssistant from './components/AIAssistant';

export default function App() {
  return (
    <div className="h-screen w-screen overflow-hidden bg-[#0B0C0E] text-[#ECEEF2] selection:bg-[#E5A93C]/30 selection:text-white">
      <AIAssistant />
    </div>
  );
}
