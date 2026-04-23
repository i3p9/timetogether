import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
	children: ReactNode;
}

interface State {
	error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
	state: State = { error: null };

	static getDerivedStateFromError(error: Error): State {
		return { error };
	}

	componentDidCatch(error: Error, info: ErrorInfo) {
		console.error("ErrorBoundary caught:", error, info);
	}

	handleReset = () => {
		this.setState({ error: null });
	};

	render() {
		if (this.state.error) {
			return (
				<div className='h-[100svh] flex flex-col items-center justify-center p-8 text-center bg-gray-50'>
					<div className='w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4 text-2xl'>
						⚠️
					</div>
					<h1 className='text-xl font-semibold text-black mb-2'>
						Something went wrong
					</h1>
					<p className='text-sm text-gray-600 mb-6 max-w-sm'>
						{this.state.error.message || "An unexpected error occurred."}
					</p>
					<button
						onClick={this.handleReset}
						className='bg-sky-600 text-white px-6 py-3 rounded-2xl text-base font-medium native-button'
					>
						Try again
					</button>
				</div>
			);
		}
		return this.props.children;
	}
}
