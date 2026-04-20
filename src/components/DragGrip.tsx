interface DragGripProps {
	size?: number;
	className?: string;
}

// Two stacked rounded pills — the sheet-handle idiom.
// Reads as "drag me" universally; less mechanical than a 6-dot grid.
export function DragGrip({ size = 18, className }: DragGripProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 16 16'
			fill='currentColor'
			className={className}
			aria-hidden='true'
		>
			<rect x='4' y='5' width='8' height='1.75' rx='0.875' />
			<rect x='4' y='9.25' width='8' height='1.75' rx='0.875' />
		</svg>
	);
}
