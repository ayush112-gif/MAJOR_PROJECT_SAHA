import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  CornerDownLeft,
  AudioLines,
  Plus,
  PanelLeft,
  Zap,
  GraduationCap,
  Code2,
  Briefcase,
  Users,
  MessageSquare,
  X
} from 'lucide-react';

export default function CommandPalette({
  isOpen,
  onClose,
  presets,
  recentHistory,
  hasDecision,
  onNewSession,
  onOpenVoice,
  onToggleSidebar,
  onOpenDossier,
  onSelectPreset,
  onLoadHistory
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const items = useMemo(() => {
    const actions = [
      {
        id: 'new',
        group: 'Actions',
        label: 'New Session',
        sub: 'Clear thread and start fresh',
        shortcut: 'N',
        icon: Plus,
        run: () => onNewSession()
      },
      {
        id: 'voice',
        group: 'Actions',
        label: 'Launch Live Voice-to-Voice',
        sub: 'Full-screen audio-reactive assistant',
        shortcut: '⌃⇧V',
        icon: AudioLines,
        run: () => onOpenVoice()
      },
      {
        id: 'sidebar',
        group: 'Actions',
        label: 'Toggle Navigation Sidebar',
        sub: 'Expand or collapse workspace rail',
        shortcut: '⌃B',
        icon: PanelLeft,
        run: () => onToggleSidebar()
      }
    ];
    if (hasDecision) {
      actions.push({
        id: 'dossier',
        group: 'Actions',
        label: 'Open Full Explainable Dossier',
        sub: 'View risk gauge, checklist & factor attributions',
        shortcut: 'D',
        icon: Zap,
        run: () => onOpenDossier()
      });
    }

    const scenarioIcons = { Academic: GraduationCap, Wellbeing: Code2, Career: Briefcase, Workplace: Users };
    const scenarioItems = presets.map((p, idx) => ({
      id: `preset-${idx}`,
      group: 'Scenarios',
      label: p.title,
      sub: p.text,
      shortcut: `${idx + 1}`,
      icon: scenarioIcons[p.tag] || Zap,
      run: () => onSelectPreset(p.text)
    }));

    const histItems = (recentHistory || []).slice(0, 5).map((h) => ({
      id: `hist-${h.id}`,
      group: 'Recent Sessions',
      label: h.messages?.find((m) => m.role === 'user')?.content || `Session #${h.id}`,
      sub: h.detected_emotion ? h.detected_emotion.replace('_', ' ') : 'General conversation',
      icon: MessageSquare,
      run: () => onLoadHistory(h)
    }));

    const all = [...actions, ...scenarioItems, ...histItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (i) => i.label.toLowerCase().includes(q) || (i.sub || '').toLowerCase().includes(q) || i.group.toLowerCase().includes(q)
    );
  }, [query, presets, recentHistory, hasDecision, onNewSession, onOpenVoice, onToggleSidebar, onOpenDossier, onSelectPreset, onLoadHistory]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, items, activeIndex, onClose]);

  if (!isOpen) return null;

  const grouped = items.reduce((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {});

  let flatIdx = -1;

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[28px] bg-[#1E1F20] border border-white/[0.08] shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden animate-spatial-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-5 h-14 border-b border-white/[0.06]">
          <Search className="w-4 h-4 text-[#C4C7C5] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands, scenarios, or chats…"
            className="flex-1 bg-transparent text-[14.5px] text-[#E3E3E3] placeholder-[#8E918F] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E918F] hover:text-[#E3E3E3] hover:bg-[#282A2C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[360px] overflow-y-auto p-2 space-y-3">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#5C6370]">
              No matching commands or sessions for “{query}”
            </div>
          ) : (
            Object.entries(grouped).map(([group, groupItems]) => (
              <div key={group}>
                <div className="px-2.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#5C6370]">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {groupItems.map((item) => {
                    flatIdx += 1;
                    const idx = flatIdx;
                    const active = idx === activeIndex;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          item.run();
                          onClose();
                        }}
                        className={`w-full px-3 py-2.5 rounded-[16px] flex items-center gap-3 text-left transition-colors ${
                          active
                            ? 'bg-[#282A2C] text-[#E3E3E3]'
                            : 'text-[#C4C7C5] hover:bg-[#282A2C]/60'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            active
                              ? 'bg-[#004A77] text-[#C2E7FF]'
                              : 'bg-[#131314] text-[#C4C7C5]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium truncate text-[#ECEEF2]">{item.label}</div>
                          <div className="text-[11px] text-[#5C6370] truncate">{item.sub}</div>
                        </div>
                        {item.shortcut ? (
                          <span className="kbd-key flex-shrink-0">{item.shortcut}</span>
                        ) : active ? (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[#E5A93C] flex-shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-5 py-2.5 border-t border-white/[0.06] bg-[#18191A] flex items-center justify-between text-[11px] text-[#8E918F]">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><kbd className="kbd-key">↑</kbd><kbd className="kbd-key">↓</kbd> navigate</span>
            <span className="flex items-center gap-1"><kbd className="kbd-key">↵</kbd> select</span>
            <span className="flex items-center gap-1"><kbd className="kbd-key">esc</kbd> close</span>
          </div>
          <span className="text-[#A8C7FA]">NeuroDecide</span>
        </div>
      </div>
    </div>
  );
}

