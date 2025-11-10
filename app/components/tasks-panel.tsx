"use client";

import { useState } from "react";
import clsx from "clsx";

import { TASKS } from "../mock_data/tasks";

type TasksPanelProps = {
    title?: string;
    className?: string;
};

type TaskFilter = "upcoming" | "all";

export function TasksPanel({ title = "Tasks", className }: TasksPanelProps) {
    const [filter, setFilter] = useState<TaskFilter>("upcoming");

    const tasks = filter === "upcoming" ? TASKS.filter((task) => !task.completed) : TASKS;

    return (
        <div
            className={clsx(
                "rounded-xl border border-slate-200/80 bg-white/70 px-6 py-4 shadow-sm shadow-slate-900/5 backdrop-blur",
                className
            )}
        >
            <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">{title}</p>
                <div className="flex items-center gap-1 rounded-md border border-slate-200/80 bg-[#fbfdfc]/70 p-1">
                    <button
                        type="button"
                        onClick={() => setFilter("upcoming")}
                        className={clsx(
                            "rounded-md px-2 py-1 text-xs font-medium transition cursor-pointer",
                            filter === "upcoming"
                                ? "bg-slate-200/70 text-slate-700 shadow-sm shadow-slate-700/5"
                                : "text-slate-500 hover:bg-slate-100"
                        )}
                    >
                        Upcoming
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilter("all")}
                        className={clsx(
                            "rounded-md px-2 py-1 text-xs font-medium transition cursor-pointer",
                            filter === "all"
                                ? "bg-slate-200/70 text-slate-700 shadow-sm shadow-slate-700/5"
                                : "text-slate-500 hover:bg-slate-100"
                        )}
                    >
                        All
                    </button>
                </div>
            </div>

            <div className="mt-5 flex flex-col gap-4">
                {tasks.map((task) => (
                    <div key={task.title} className="flex justify-start gap-3 px-2">
                        <span className="mt-0.5 h-4 w-4 rounded-xs border border-slate-300" />
                        <span className="flex flex-col">
                            <p className="text-sm text-slate-600">{task.title}</p>
                            <p className="text-xs text-slate-400">{task.meta}</p>
                        </span>
                    </div>
                ))}

                {tasks.length === 0 && (
                    <div className="rounded-md border border-dashed border-slate-200/80 px-3 py-4 text-center text-xs text-slate-400">
                        Nothing left here. Check the “All” tab for completed work.
                    </div>
                )}
            </div>
        </div>
    );
}
