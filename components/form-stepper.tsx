"use client";

import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type FormStep = {
	id: string;
	title: string;
	short: string;
	icon?: LucideIcon;
};

interface FormStepperProps {
	steps: FormStep[];
	stepIndex: number;
	onStepClick?: (index: number) => void;
	ariaLabel?: string;
}

export function FormStepper({
	steps,
	stepIndex,
	onStepClick,
	ariaLabel = "Form progress",
}: FormStepperProps) {
	const currentStep = steps[stepIndex];
	const stepRefs = useRef<(HTMLLIElement | null)[]>([]);

	useEffect(() => {
		stepRefs.current[stepIndex]?.scrollIntoView({
			behavior: "smooth",
			block: "nearest",
			inline: "center",
		});
	}, [stepIndex]);

	return (
		<nav aria-label={ariaLabel} className="mb-4 flex flex-col gap-2 sm:mb-6 sm:gap-3">
			{/* Mobile: compact circles — fits 6 steps without overlap */}
			<ol className="flex min-w-0 items-center justify-between gap-0.5 sm:hidden">
				{steps.map((step, i) => {
					const done = i < stepIndex;
					const active = i === stepIndex;
					const clickable = Boolean(onStepClick && i < stepIndex);
					const Icon = step.icon;

					return (
						<li
							key={`${step.id}-mobile`}
							ref={(el) => {
								stepRefs.current[i] = el;
							}}
							className="flex min-w-0 flex-1 justify-center"
						>
							<button
								type="button"
								disabled={!clickable}
								onClick={() => clickable && onStepClick?.(i)}
								title={step.title}
								aria-current={active ? "step" : undefined}
								aria-label={`${i + 1}. ${step.title}`}
								className={cn(
									"flex size-9 max-w-full items-center justify-center rounded-full border-2 text-[10px] font-bold transition",
									active &&
										"border-primary bg-primary text-primary-foreground",
									done &&
										!active &&
										"border-amber-600 bg-amber-600 text-white",
									!active && !done && "border-border bg-muted text-muted-foreground",
									clickable && "hover:opacity-90",
								)}
							>
								{done ? (
									<Check className="size-3.5" aria-hidden />
								) : active && Icon ? (
									<Icon className="size-3.5" aria-hidden />
								) : (
									<span className="tabular-nums">{i + 1}</span>
								)}
							</button>
						</li>
					);
				})}
			</ol>

			{/* sm+: full pills with number, icon, and short label */}
			<ol
				className="hidden w-full min-w-0 gap-2 sm:grid"
				style={{
					gridTemplateColumns: `repeat(${Math.min(steps.length, 6)}, minmax(0, 1fr))`,
				}}
			>
				{steps.map((step, i) => {
					const done = i < stepIndex;
					const active = i === stepIndex;
					const clickable = Boolean(onStepClick && i < stepIndex);
					const Icon = step.icon;

					return (
						<li key={step.id} className="min-w-0">
							<button
								type="button"
								disabled={!clickable}
								onClick={() => clickable && onStepClick?.(i)}
								title={step.title}
								aria-current={active ? "step" : undefined}
								className={cn(
									"flex h-full w-full min-w-0 items-center justify-start gap-1.5 rounded-full border px-2.5 py-1.5 text-left text-sm font-medium transition",
									active &&
										"border-primary bg-primary/10 text-primary",
									done &&
										!active &&
										"border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
									!active && !done && "border-border text-muted-foreground",
									clickable && "hover:bg-muted/60",
								)}
							>
								<span
									className={cn(
										"flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
										active && "bg-primary text-primary-foreground",
										done && !active && "bg-amber-600 text-white",
										!active && !done && "bg-muted text-muted-foreground",
									)}
								>
									{done ? <Check className="size-3.5" /> : i + 1}
								</span>
								{Icon ? (
									<span
										className={cn(
											"flex shrink-0 items-center justify-center",
											active && "text-primary",
											done && !active && "text-amber-700 dark:text-amber-300",
											!active && !done && "text-muted-foreground",
										)}
									>
										<Icon className="size-3.5" aria-hidden />
									</span>
								) : null}
								<span className="hidden min-w-0 truncate md:inline">
									{step.short}
								</span>
							</button>
						</li>
					);
				})}
			</ol>

			<p className="text-pretty text-xs text-muted-foreground sm:text-sm">
				Step {stepIndex + 1} of {steps.length}:{" "}
				<span className="font-medium text-foreground">{currentStep?.title}</span>
			</p>
		</nav>
	);
}