"use client";

import {
	useCallback,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { usePathname } from "@/i18n/routing";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BrandLogo } from "@/components/brand-logo";
import { EASE } from "@/components/home/motion";
import { DEFAULT_APP_NAME } from "@/lib/env";

const INTRO_KEY = "mak-advert-intro-v8";
const BUILD_MS = 2400;
const HOLD_MS = 500;
const EXIT_MS = 750;

const RING_C = 2 * Math.PI * 46;

function subscribeNoop() {
	return () => {};
}

function useIsClient() {
	return useSyncExternalStore(subscribeNoop, () => true, () => false);
}

function IntroLoader({ onComplete }: { onComplete: () => void }) {
	const reduceMotion = useReducedMotion();
	const [phase, setPhase] = useState<"in" | "out">("in");
	const onCompleteRef = useRef(onComplete);

	useEffect(() => {
		onCompleteRef.current = onComplete;
	}, [onComplete]);

	useEffect(() => {
		if (reduceMotion) {
			onCompleteRef.current();
			return;
		}

		const exitTimer = window.setTimeout(
			() => setPhase("out"),
			BUILD_MS + HOLD_MS,
		);
		const doneTimer = window.setTimeout(
			() => onCompleteRef.current(),
			BUILD_MS + HOLD_MS + EXIT_MS,
		);

		return () => {
			window.clearTimeout(exitTimer);
			window.clearTimeout(doneTimer);
		};
	}, [reduceMotion]);

	if (reduceMotion) return null;

	const progressDuration = (BUILD_MS + HOLD_MS) / 1000;

	return (
		<motion.div
			className="fixed inset-0 z-100 flex items-center justify-center overflow-hidden bg-brand-deep"
			aria-hidden
			aria-busy
			initial={{ opacity: 1 }}
			animate={phase === "out" ? { opacity: 0 } : { opacity: 1 }}
			transition={{ duration: EXIT_MS / 1000, ease: EASE }}
		>
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 opacity-[0.35]"
				style={{
					background:
						"radial-gradient(ellipse 60% 50% at 50% 45%, color-mix(in oklch, var(--primary) 12%, transparent), transparent 70%)",
				}}
			/>

			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 opacity-[0.06]"
				style={{
					backgroundImage: `linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)`,
					backgroundSize: "56px 56px",
					maskImage:
						"radial-gradient(ellipse 70% 60% at 50% 50%, black 20%, transparent 75%)",
				}}
			/>

			<motion.div
				className="relative z-10 flex flex-col items-center px-6"
				animate={
					phase === "out"
						? { opacity: 0, scale: 0.98, filter: "blur(6px)" }
						: { opacity: 1, scale: 1, filter: "blur(0px)" }
				}
				transition={{ duration: EXIT_MS / 1000, ease: EASE }}
			>
				<div className="relative flex size-28 items-center justify-center sm:size-32">
					<svg
						className="absolute inset-0 size-full -rotate-90"
						viewBox="0 0 100 100"
						fill="none"
						aria-hidden
						focusable="false"
					>
						<title>Loading</title>
						<circle
							cx="50"
							cy="50"
							r="46"
							stroke="rgba(255,255,255,0.08)"
							strokeWidth="1"
						/>
						<motion.circle
							cx="50"
							cy="50"
							r="46"
							stroke="var(--primary)"
							strokeWidth="1.5"
							strokeLinecap="round"
							strokeDasharray={RING_C}
							initial={{ strokeDashoffset: RING_C }}
							animate={{ strokeDashoffset: 0 }}
							transition={{
								duration: progressDuration,
								ease: [0.4, 0, 0.2, 1],
							}}
						/>
					</svg>

					<motion.div
						className="relative flex items-center justify-center"
						initial={{ opacity: 0, scale: 0.94 }}
						animate={{ opacity: 1, scale: 1 }}
						transition={{ duration: 0.55, delay: 0.15, ease: EASE }}
					>
						<BrandLogo
							size={80}
							priority
							className="ring-1 ring-white/10 shadow-[0_12px_40px_-16px_rgba(0,0,0,0.8)]"
						/>
					</motion.div>
				</div>

				<motion.div
					className="mt-10 text-center sm:mt-11"
					initial={{ opacity: 0, y: 14 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5, delay: 0.35, ease: EASE }}
				>
					<h1 className="text-[1.35rem] font-semibold tracking-[-0.03em] text-white sm:text-[1.65rem]">
						<span className="text-primary">{DEFAULT_APP_NAME.split(" ")[0]}</span>
						{DEFAULT_APP_NAME.includes(" ")
							? ` ${DEFAULT_APP_NAME.split(" ").slice(1).join(" ")}`
							: null}
					</h1>
					<div className="mx-auto mt-4 h-px w-16 bg-linear-to-r from-transparent via-primary/50 to-transparent sm:w-20" />
					<p className="mt-4 text-[10px] font-medium uppercase tracking-[0.22em] text-white/40 sm:text-[11px]">
						Jobs &amp; adverts · Ethiopia
					</p>
				</motion.div>

				<div className="mt-8 flex items-center gap-2" aria-hidden>
					{[0, 1, 2].map((i) => (
						<motion.span
							key={i}
							className="size-1 rounded-full bg-primary/70"
							animate={{ opacity: [0.25, 1, 0.25] }}
							transition={{
								duration: 1.1,
								repeat: Number.POSITIVE_INFINITY,
								delay: i * 0.18,
								ease: "easeInOut",
							}}
						/>
					))}
				</div>
			</motion.div>
		</motion.div>
	);
}

function useIntroPending() {
	return useSyncExternalStore(
		subscribeNoop,
		() => !sessionStorage.getItem(INTRO_KEY),
		() => false,
	);
}

export function PublicIntroGate({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	const reduceMotion = useReducedMotion();
	const isClient = useIsClient();
	const introPending = useIntroPending();
	const isHome = pathname === "/";
	const [dismissed, setDismissed] = useState(false);

	const showIntro =
		isClient && isHome && !reduceMotion && !dismissed && introPending;

	const handleComplete = useCallback(() => {
		sessionStorage.setItem(INTRO_KEY, "1");
		setDismissed(true);
	}, []);

	if (!isClient && isHome) {
		return <div className="min-h-screen bg-brand-deep" aria-hidden />;
	}

	return (
		<>
			{children}
			<AnimatePresence>
				{showIntro && <IntroLoader onComplete={handleComplete} />}
			</AnimatePresence>
		</>
	);
}