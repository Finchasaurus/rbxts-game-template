type Messages = Warnings | Errors;

type ExtractKeys<T extends string> = T extends `${string}{${infer K}}${infer Rest}` ? K | ExtractKeys<Rest> : never;

type MessageValues<T extends Messages> = Record<ExtractKeys<T>, string>;

/**
 * Formats a Warning/Error message defined in `messages.d.ts`.
 * Messages are formatted as: `blah blah {var0} {var1}`
 *
 * @param message The message to format
 * @param values The values the message can format. Automatically populated
 * @returns Formatted message
 */
export function formatMessage<T extends Messages>(message: T, values: MessageValues<T>) {
	return string.gsub(message, "{(%w+)}", (key: string) => {
		return values[key as keyof typeof values] ?? `{${key}}`;
	})[0];
}
