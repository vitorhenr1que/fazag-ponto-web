
import React, { useState } from 'react';

const weekdays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

interface CalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  entries: { dataHora: string }[];
}

const CalendarView: React.FC<CalendarProps> = ({ selectedDate, onSelectDate, entries }) => {
  const [viewDate, setViewDate] = useState(new Date(selectedDate));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = [];
  // Previous month padding
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`pad-${i}`} className="h-10 sm:h-14"></div>);
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const isSelected = date.toDateString() === selectedDate.toDateString();
    const hasEntries = entries.some(e => new Date(e.dataHora).toDateString() === date.toDateString());
    
    days.push(
      <button
        key={day}
        onClick={() => onSelectDate(date)}
        className={`h-10 sm:h-14 flex flex-col items-center justify-center rounded-lg transition-all relative ${
          isSelected 
            ? 'bg-blue-600 text-white font-bold' 
            : 'hover:bg-blue-50 text-slate-700'
        }`}
      >
        <span>{day}</span>
        {hasEntries && !isSelected && (
          <span className="absolute bottom-1.5 w-1 h-1 bg-blue-400 rounded-full"></span>
        )}
      </button>
    );
  }

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-slate-100">
        <h3 className="font-bold text-slate-800">
          {monthNames[month]} {year}
        </h3>
        <div className="flex gap-1">
          <button 
            onClick={() => setViewDate(new Date(year, month - 1))}
            className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
          </button>
          <button 
            onClick={() => setViewDate(new Date(year, month + 1))}
            className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>
      <div className="p-2">
        <div className="grid grid-cols-7 mb-2">
          {weekdays.map(day => (
            <div key={day} className="text-center text-[10px] font-bold text-slate-400 py-1">
              <span aria-hidden="true">{day[0]}</span>
              <span className="sr-only">{day}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days}
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
