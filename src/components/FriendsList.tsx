import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import {
	AnimatePresence,
	motion,
	Reorder,
	useDragControls,
} from "framer-motion";
import { ContextMenu } from "./ContextMenu";
import { EmptySky } from "./EmptySky";
import { FriendCard } from "./FriendCard";
import type { Friend } from "../types";

const cardSpring = {
	type: "spring" as const,
	stiffness: 380,
	damping: 30,
	mass: 0.8,
};

interface DraggableFriendItemProps {
	friend: Friend;
	currentTime: Date;
	formatTime: (
		date: Date,
		timezone: string,
		is24Hour?: boolean
	) => Array<string>;
	getTimeOfDay: (date: Date, timezone: string) => Array<string>;
	skyGradient: boolean;
	showDayStrip: boolean;
	longPressActive: boolean;
	longPressProps: Record<string, unknown>;
	mountDelay: number;
}

function DraggableFriendItem({
	friend,
	currentTime,
	formatTime,
	getTimeOfDay,
	skyGradient,
	showDayStrip,
	longPressActive,
	longPressProps,
	mountDelay,
}: DraggableFriendItemProps) {
	const dragControls = useDragControls();
	return (
		<Reorder.Item
			value={friend}
			dragListener={false}
			dragControls={dragControls}
			initial={{ opacity: 0, scale: 0.92, y: -8 }}
			animate={{ opacity: 1, scale: 1, y: 0 }}
			exit={{
				opacity: 0,
				scale: 0.85,
				transition: { duration: 0.18, ease: "easeIn" },
			}}
			transition={{ ...cardSpring, delay: mountDelay }}
			whileDrag={{ scale: 1.03, zIndex: 10 }}
		>
			<FriendCard
				friend={friend}
				currentTime={currentTime}
				formatTime={formatTime}
				getTimeOfDay={getTimeOfDay}
				skyGradient={skyGradient}
				showDayStrip={showDayStrip}
				longPressActive={longPressActive}
				longPressProps={longPressProps}
				dragHandleProps={{
					onPointerDown: (e: React.PointerEvent) => {
						e.stopPropagation();
						dragControls.start(e);
					},
				}}
			/>
		</Reorder.Item>
	);
}

interface FriendsListProps {
	friends: Friend[];
	currentTime: Date;
	formatTime: (
		date: Date,
		timezone: string,
		is24Hour?: boolean
	) => Array<string>;
	getTimeOfDay: (date: Date, timezone: string) => Array<string>;
	skyGradient: boolean;
	showDayStrip: boolean;
	onEditFriend: (friend: Friend) => void;
	onDeleteFriend: (id: string) => void;
	onAddFriend: () => void;
	onReorderFriends: (next: Friend[]) => void;
}

export function FriendsList({
	friends,
	currentTime,
	formatTime,
	getTimeOfDay,
	skyGradient,
	showDayStrip,
	onEditFriend,
	onDeleteFriend,
	onAddFriend,
	onReorderFriends,
}: FriendsListProps) {
	const sortedFriends = [...friends].sort((a, b) => a.order - b.order);

	const [contextMenu, setContextMenu] = useState<{
		friend: Friend;
		x: number;
		y: number;
	} | null>(null);

	const [longPressActive, setLongPressActive] = useState<string | null>(null);

	// Stagger cards on the *first* mount only; subsequent adds animate normally
	// without inherited delay.
	const [initialMount, setInitialMount] = useState(true);
	useEffect(() => {
		const t = window.setTimeout(() => setInitialMount(false), 800);
		return () => window.clearTimeout(t);
	}, []);

	const handleLongPress = (
		friend: Friend,
		event: React.TouchEvent | React.MouseEvent
	) => {
		const x =
			"touches" in event
				? event.touches[0].clientX
				: (event as React.MouseEvent).clientX;
		const y =
			"touches" in event
				? event.touches[0].clientY
				: (event as React.MouseEvent).clientY;

		setContextMenu({ friend, x, y });
	};

	const closeContextMenu = () => setContextMenu(null);

	type LongPressEl = HTMLElement & { longPressTimeout?: number | null };
	const createLongPressHandlers = (friend: Friend) => {
		const start = (event: React.TouchEvent | React.MouseEvent) => {
			event.preventDefault();
			setLongPressActive(friend.id);

			const timeout = window.setTimeout(() => {
				handleLongPress(friend, event);
				setLongPressActive(null);
			}, 600);

			const element = event.currentTarget as LongPressEl;
			element.longPressTimeout = timeout;
		};

		const clear = () => {
			setLongPressActive(null);
			const element = document.querySelector(
				`[data-friend-id="${friend.id}"]`
			) as LongPressEl | null;
			if (element && element.longPressTimeout) {
				window.clearTimeout(element.longPressTimeout);
				element.longPressTimeout = null;
			}
		};

		const end = (event: React.TouchEvent | React.MouseEvent) => {
			const element = event.currentTarget as LongPressEl;
			if (element.longPressTimeout) {
				window.clearTimeout(element.longPressTimeout);
				element.longPressTimeout = null;
			}
			setLongPressActive(null);
		};

		return {
			onMouseDown: start,
			onTouchStart: start,
			onMouseUp: end,
			onTouchEnd: end,
			onMouseLeave: clear,
			onTouchCancel: clear,
			onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
		};
	};

	return (
		<motion.main
			className='relative flex-1 bg-white flex flex-col overflow-hidden'
			initial={{ opacity: 0, y: 18 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.55, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
		>
			<div className='flex-1 overflow-y-auto px-4 native-scroll'>
				<div className='pt-2 pb-24'>
					{sortedFriends.length === 0 ? (
						<div className='flex-1 flex flex-col items-center justify-center h-full min-h-[300px] text-center px-6'>
							<EmptySky size={140} className='text-sky-700 mb-4' />
							<h3 className='font-display text-2xl font-medium tracking-tight text-gray-800 mb-2'>
								Nobody on the clock yet
							</h3>
							<p className='text-gray-500 mb-8 max-w-sm'>
								Add a friend, partner, or coworker — their local time will live
								here.
							</p>
							<button
								onClick={onAddFriend}
								className='bg-sky-600 text-white px-8 py-3 rounded-2xl text-base font-medium native-button shadow-lg shadow-sky-600/25'
							>
								Add your first timezone
							</button>
						</div>
					) : (
						<Reorder.Group
							axis='y'
							values={sortedFriends}
							onReorder={onReorderFriends}
							className='flex flex-col gap-2'
						>
							<AnimatePresence initial={initialMount}>
								{sortedFriends.map((friend, index) => (
									<DraggableFriendItem
										key={friend.id}
										friend={friend}
										currentTime={currentTime}
										formatTime={formatTime}
										getTimeOfDay={getTimeOfDay}
										skyGradient={skyGradient}
										showDayStrip={showDayStrip}
										longPressActive={longPressActive === friend.id}
										longPressProps={createLongPressHandlers(friend)}
										mountDelay={initialMount ? 0.45 + index * 0.07 : 0}
									/>
								))}
							</AnimatePresence>
						</Reorder.Group>
					)}
				</div>
			</div>

			{sortedFriends.length > 0 && (
				<button
					type='button'
					onClick={onAddFriend}
					aria-label='Add timezone'
					className='absolute bottom-5 right-5 z-20 w-14 h-14 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-lg shadow-sky-600/40 native-button touch-manipulation'
				>
					<Plus size={24} strokeWidth={2.25} />
				</button>
			)}

			{contextMenu && (
				<ContextMenu
					x={contextMenu.x}
					y={contextMenu.y}
					onEdit={() => onEditFriend(contextMenu.friend)}
					onDelete={() => onDeleteFriend(contextMenu.friend.id)}
					onClose={closeContextMenu}
				/>
			)}
		</motion.main>
	);
}
