import React, { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

export default function CalendarWidget({ activeDates = [], selectedDate, onSelectDate }) {
    const [currentDate, setCurrentDate] = useState(new Date());

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday

    // Start Monday
    const startDay = firstDay === 0 ? 6 : firstDay - 1;

    const days = [];
    for (let i = 0; i < startDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    const monthNames = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    const formatDate = (d) => {
        return `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    };

    const isActive = (day) => {
        if (!day) return false;
        const dateStr = formatDate(day);
        return activeDates.includes(dateStr);
    };

    const isSelected = (day) => {
        if (!day) return false;
        const dateStr = formatDate(day);
        return selectedDate === dateStr;
    }

    const changeMonth = (delta) => {
        setCurrentDate(new Date(year, month + delta, 1));
    };

    return (
        <div className="bg-white dark:bg-[#1e293b] border border-gray-200 dark:border-gray-700 rounded-2xl p-6 text-gray-900 dark:text-white h-full shadow-sm hover:shadow-md transition-shadow flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg tracking-wide text-gray-900 dark:text-white">{monthNames[month]} <span className="text-gray-400 dark:text-gray-500">{year}</span></h3>
                <div className="flex gap-2">
                    <button onClick={() => changeMonth(-1)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white">
                        <ChevronLeftIcon className="w-5 h-5" />
                    </button>
                    <button onClick={() => changeMonth(1)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white">
                        <ChevronRightIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-4">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                    <div key={i} className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">{d}</div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1 place-items-center flex-1">
                {days.map((day, idx) => {
                    const active = isActive(day);
                    const selected = isSelected(day);
                    const isToday = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();

                    return (
                        <div key={idx} className="w-full aspect-square flex items-center justify-center">
                            {day && (
                                <button
                                    onClick={() => onSelectDate(formatDate(day))}
                                    className={`
                        w-9 h-9 rounded-xl flex flex-col items-center justify-center text-sm font-semibold transition-all duration-200
                        ${selected ? 'bg-black dark:bg-[#22c55e] text-white shadow-lg shadow-black/20 dark:shadow-green-500/20 scale-105' : ''}
                        ${!selected && isToday ? 'bg-gray-100 dark:bg-gray-800 text-black dark:text-white border border-gray-200 dark:border-gray-600' : ''}
                        ${!selected && !isToday ? 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800' : ''}
                        relative
                    `}
                                >
                                    <span className="z-10">{day}</span>
                                    {active && !selected && (
                                        <div className="absolute bottom-1.5 w-1 h-1 bg-green-500 rounded-full"></div>
                                    )}
                                    {active && selected && (
                                        <div className="absolute bottom-1.5 w-1 h-1 bg-white/70 rounded-full"></div>
                                    )}
                                </button>
                            )}
                        </div>
                    )
                })}
            </div>

            <div className="mt-4 text-center">
                <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">Hint: Click a day to view details</p>
            </div>
        </div>
    );
}
